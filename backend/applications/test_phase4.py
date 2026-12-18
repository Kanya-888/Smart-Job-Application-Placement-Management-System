import tempfile

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import StudentProfile, User
from applications.models import Application
from jobs.models import Job


class Phase4DashboardAndRecommendationsTests(APITestCase):
    def setUp(self):
        self.student = User.objects.create_user(
            username='rayden_p4',
            email='rayden_p4@example.com',
            password='StrongPassword123!',
            role=User.ROLE_STUDENT,
        )
        self.admin = User.objects.create_user(
            username='admin_p4',
            email='admin_p4@example.com',
            password='StrongPassword123!',
            role=User.ROLE_ADMIN,
        )
        self.profile = StudentProfile.objects.create(
            user=self.student,
            full_name='Rayden',
            skills='Python, Django, React, SQL',
        )

    def test_dashboard_summary_counts(self):
        jobs = [
            Job.objects.create(title=f'Role {i}', company='Co', location='NYC', description='Desc')
            for i in range(5)
        ]
        Application.objects.create(student=self.student, job=jobs[0], status=Application.STATUS_APPLIED)
        Application.objects.create(student=self.student, job=jobs[1], status=Application.STATUS_SHORTLISTED)
        Application.objects.create(student=self.student, job=jobs[2], status=Application.STATUS_SHORTLISTED)
        Application.objects.create(student=self.student, job=jobs[3], status=Application.STATUS_SELECTED)
        Application.objects.create(student=self.student, job=jobs[4], status=Application.STATUS_REJECTED)

        # Admin blocked
        self.client.force_authenticate(user=self.admin)
        self.assertEqual(self.client.get(reverse('dashboard-summary')).status_code, status.HTTP_403_FORBIDDEN)

        # Student receives exact summary counts
        self.client.force_authenticate(user=self.student)
        res = self.client.get(reverse('dashboard-summary'))
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['total_applications'], 5)
        self.assertEqual(res.data['active_applications'], 3)  # 1 Applied + 2 Shortlisted
        self.assertEqual(res.data['waiting_for_interview'], 2)  # 2 Shortlisted
        self.assertEqual(res.data['offers_received'], 1)  # 1 Selected

    def test_resume_strength_scoring_and_tips(self):
        self.client.force_authenticate(user=self.student)
        url = reverse('dashboard-resume-strength')

        initial_res = self.client.get(url)
        self.assertEqual(initial_res.status_code, status.HTTP_200_OK)
        initial_score = initial_res.data['overall_score']
        self.assertEqual(len(initial_res.data['breakdown']), 4)
        self.assertTrue(len(initial_res.data['tips']) > 0)

        # Complete profile and upload resume -> score should increase substantially
        with tempfile.TemporaryDirectory() as tmp_media:
            with override_settings(MEDIA_ROOT=tmp_media):
                self.profile.phone = '9876543210'
                self.profile.college = 'NIT'
                self.profile.department = 'CSE'
                self.profile.cgpa = 8.9
                self.profile.graduation_year = 2026
                self.profile.skills = 'Python, Django, React, SQL, Docker, TypeScript'
                self.profile.summary = 'Full-stack engineer experienced with Python, Django REST Framework, and React.'
                self.profile.experience = (
                    'Software Intern at Acme Corp for 6 months building scalable REST APIs, '
                    'writing automated tests, and collaborating on React dashboards.'
                )
                self.profile.education = 'B.Tech in Computer Science and Engineering'
                self.profile.resume = SimpleUploadedFile(
                    'resume.pdf', b'%PDF-1.4 content', content_type='application/pdf'
                )
                self.profile.save()

                full_res = self.client.get(url)
                self.assertEqual(full_res.status_code, status.HTTP_200_OK)
                self.assertGreater(full_res.data['overall_score'], initial_score)
                self.assertEqual(full_res.data['overall_score'], 100)
                self.assertEqual(full_res.data['tips'], [])

    def test_recommended_jobs_ranked_by_skill_overlap(self):
        low_match = Job.objects.create(
            title='Java Developer',
            company='BankCo',
            location='Mumbai',
            description='Java backend.',
            required_skills='Java, Spring, Oracle',
            is_active=True,
        )
        mid_match = Job.objects.create(
            title='Frontend Dev',
            company='Shopee',
            location='Jakarta',
            description='React frontend.',
            required_skills='React, CSS, Figma',
            is_active=True,
        )
        high_match = Job.objects.create(
            title='Full-Stack Engineer',
            company='Gojek',
            location='Jakarta',
            description='Django + React.',
            required_skills='Python, Django, React, SQL',
            is_active=True,
        )
        Job.objects.create(
            title='Inactive Match',
            company='Ghost',
            location='Remote',
            description='Inactive.',
            required_skills='Python, Django, React, SQL',
            is_active=False,
        )

        self.client.force_authenticate(user=self.student)
        res = self.client.get(reverse('student-job-recommended'))
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        results = res.data['results']
        self.assertEqual(len(results), 3)
        self.assertEqual(results[0]['id'], high_match.id)
        self.assertEqual(results[0]['match_percentage'], 100)
        self.assertEqual(results[1]['id'], mid_match.id)
        self.assertEqual(results[2]['id'], low_match.id)
