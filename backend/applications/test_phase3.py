import tempfile
from datetime import timedelta

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import StudentProfile, User
from applications.models import Application, InterviewSchedule
from jobs.models import Job
from notifications.models import Notification


class Phase3WorkflowAPITests(APITestCase):
    def setUp(self):
        self.student = User.objects.create_user(
            username='rayden',
            email='rayden@example.com',
            password='StrongPassword123!',
            role=User.ROLE_STUDENT,
        )
        self.other_student = User.objects.create_user(
            username='alex',
            email='alex@example.com',
            password='StrongPassword123!',
            role=User.ROLE_STUDENT,
        )
        self.admin = User.objects.create_user(
            username='officer',
            email='officer@example.com',
            password='StrongPassword123!',
            role=User.ROLE_ADMIN,
        )
        self.student_profile = StudentProfile.objects.create(
            user=self.student,
            full_name='Rayden',
            skills='Python, React, Figma',
        )
        self.job_active = Job.objects.create(
            title='UI/UX Designer',
            company='Gojek',
            location='Jakarta',
            job_type=Job.JOB_TYPE_FULL_TIME,
            salary_range='$80k - $100k',
            description='Design intuitive product flows.',
            required_skills='Figma, UI, UX',
            deadline=timezone.localdate() + timedelta(days=10),
            is_active=True,
        )
        self.job_expired = Job.objects.create(
            title='Expired Role',
            company='OldCorp',
            location='Remote',
            job_type=Job.JOB_TYPE_INTERNSHIP,
            description='Expired job.',
            deadline=timezone.localdate() - timedelta(days=1),
            is_active=True,
        )
        self.job_inactive = Job.objects.create(
            title='Hidden Role',
            company='SecretCorp',
            location='Remote',
            description='Inactive job.',
            is_active=False,
        )

    def test_student_jobs_search_and_filter(self):
        self.client.force_authenticate(user=self.student)
        url = reverse('student-job-list')

        res = self.client.get(url, {'search': 'Gojek', 'location': 'jak'})
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['count'], 1)
        self.assertEqual(res.data['results'][0]['title'], 'UI/UX Designer')

        # Inactive jobs must not appear for students
        all_res = self.client.get(url)
        titles = [item['title'] for item in all_res.data['results']]
        self.assertNotIn('Hidden Role', titles)

    def test_apply_requires_resume_blocks_duplicates_and_expired(self):
        self.client.force_authenticate(user=self.student)

        # Cannot apply without resume
        apply_url = reverse('job-apply', kwargs={'pk': self.job_active.id})
        no_resume_res = self.client.post(apply_url)
        self.assertEqual(no_resume_res.status_code, status.HTTP_400_BAD_REQUEST)

        with tempfile.TemporaryDirectory() as tmp_media:
            with override_settings(MEDIA_ROOT=tmp_media):
                self.student_profile.resume = SimpleUploadedFile(
                    'resume.pdf', b'%PDF-1.4 test', content_type='application/pdf'
                )
                self.student_profile.save()

                # Expired job rejected
                expired_url = reverse('job-apply', kwargs={'pk': self.job_expired.id})
                exp_res = self.client.post(expired_url)
                self.assertEqual(exp_res.status_code, status.HTTP_400_BAD_REQUEST)

                # Valid application succeeds
                ok_res = self.client.post(apply_url)
                self.assertEqual(ok_res.status_code, status.HTTP_201_CREATED)
                self.assertEqual(ok_res.data['status'], Application.STATUS_APPLIED)

                # Duplicate application rejected
                dup_res = self.client.post(apply_url)
                self.assertEqual(dup_res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_admin_status_update_triggers_notification_signal_and_interviews(self):
        application = Application.objects.create(student=self.student, job=self.job_active)
        Application.objects.create(student=self.other_student, job=self.job_active)

        # Student sees only own applications
        self.client.force_authenticate(user=self.student)
        apps_res = self.client.get(reverse('student-application-list'))
        self.assertEqual(apps_res.status_code, status.HTTP_200_OK)
        self.assertEqual(apps_res.data['count'], 1)

        # Student cannot hit admin endpoints
        status_url = reverse('admin-application-status', kwargs={'pk': application.id})
        self.assertEqual(
            self.client.patch(status_url, {'status': 'Shortlisted'}, format='json').status_code,
            status.HTTP_403_FORBIDDEN,
        )

        # Admin updates status -> signal creates Notification
        self.client.force_authenticate(user=self.admin)
        patch_res = self.client.patch(
            status_url,
            {'status': Application.STATUS_SHORTLISTED},
            format='json',
        )
        self.assertEqual(patch_res.status_code, status.HTTP_200_OK)
        self.assertEqual(patch_res.data['status'], Application.STATUS_SHORTLISTED)

        notifs = Notification.objects.filter(user=self.student)
        self.assertEqual(notifs.count(), 1)
        self.assertIn('Shortlisted', notifs.first().message)

        # Admin schedules interview -> creates InterviewSchedule + Notification
        interview_dt = (timezone.now() + timedelta(days=2)).isoformat()
        sched_res = self.client.post(
            reverse('admin-interview-list-create'),
            {
                'application': application.id,
                'title': 'Technical Test',
                'date_time': interview_dt,
                'mode': InterviewSchedule.MODE_ONLINE,
            },
            format='json',
        )
        self.assertEqual(sched_res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Notification.objects.filter(user=self.student).count(), 2)

        # Student reads interviews and marks notification read
        self.client.force_authenticate(user=self.student)
        iv_res = self.client.get(reverse('student-interview-list'))
        self.assertEqual(iv_res.status_code, status.HTTP_200_OK)
        self.assertEqual(iv_res.data['count'], 1)

        notif_res = self.client.get(reverse('notification-list'))
        self.assertEqual(notif_res.data['unread_count'], 2)

        first_notif_id = notif_res.data['results'][0]['id']
        mark_res = self.client.patch(
            reverse('notification-mark-read', kwargs={'pk': first_notif_id})
        )
        self.assertEqual(mark_res.status_code, status.HTTP_200_OK)
        self.assertTrue(mark_res.data['is_read'])

    def test_admin_jobs_students_and_stats(self):
        Application.objects.create(student=self.student, job=self.job_active, status=Application.STATUS_SELECTED)

        self.client.force_authenticate(user=self.admin)
        # Create job via admin CRUD
        create_job = self.client.post(
            reverse('admin-jobs-list'),
            {
                'title': 'Backend Engineer',
                'company': 'Traveloka',
                'location': 'Bandung',
                'job_type': Job.JOB_TYPE_FULL_TIME,
                'description': 'Build APIs.',
                'required_skills': 'Python, Django',
            },
            format='json',
        )
        self.assertEqual(create_job.status_code, status.HTTP_201_CREATED)

        # Deactivate student
        deactivate_res = self.client.delete(
            reverse('admin-students-detail', kwargs={'pk': self.other_student.id})
        )
        self.assertEqual(deactivate_res.status_code, status.HTTP_200_OK)
        self.other_student.refresh_from_db()
        self.assertFalse(self.other_student.is_active)

        # Stats
        stats_res = self.client.get(reverse('admin-stats'))
        self.assertEqual(stats_res.status_code, status.HTTP_200_OK)
        self.assertEqual(stats_res.data['total_students'], 2)
        self.assertEqual(stats_res.data['active_students'], 1)
        self.assertEqual(stats_res.data['applications_by_status']['Selected'], 1)
