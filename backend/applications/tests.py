from django.core.exceptions import ValidationError
from django.core.files.uploadedfile import SimpleUploadedFile
from django.db import IntegrityError, transaction
from django.test import TestCase
from django.utils import timezone

from accounts.models import StudentProfile, User
from applications.models import Application, InterviewSchedule
from jobs.models import Job
from notifications.models import Notification


class Phase1ModelsTest(TestCase):
    def test_user_roles_and_profile(self):
        student = User.objects.create_user(
            username='student1',
            email='student1@example.com',
            password='Password123!',
            role=User.ROLE_STUDENT,
        )
        admin_user = User.objects.create_superuser(
            username='admin1',
            email='admin1@example.com',
            password='Password123!',
        )
        self.assertTrue(student.is_student)
        self.assertFalse(student.is_admin_role)
        self.assertTrue(admin_user.is_admin_role)

        profile = StudentProfile.objects.create(
            user=student,
            full_name='Rayden',
            skills='Python, Django, React',
        )
        self.assertEqual(profile.get_skills_list(), ['python', 'django', 'react'])

    def test_resume_validator_rejects_non_pdf_and_oversize(self):
        student = User.objects.create_user(
            username='student2',
            email='student2@example.com',
            password='Password123!',
        )
        bad_file = SimpleUploadedFile('resume.txt', b'hello', content_type='text/plain')
        profile = StudentProfile(user=student, resume=bad_file)
        with self.assertRaises(ValidationError):
            profile.full_clean()

        big_pdf = SimpleUploadedFile(
            'resume.pdf',
            b'%PDF-' + b'0' * (2 * 1024 * 1024 + 10),
            content_type='application/pdf',
        )
        profile.resume = big_pdf
        with self.assertRaises(ValidationError):
            profile.full_clean()

    def test_unique_application_constraint_and_related_models(self):
        student = User.objects.create_user(
            username='student3',
            email='student3@example.com',
            password='Password123!',
        )
        job = Job.objects.create(
            title='UI/UX Designer',
            company='Gojek',
            location='Jakarta',
            description='Design user experiences.',
            required_skills='Figma, UI, UX',
        )
        application = Application.objects.create(student=student, job=job)
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                Application.objects.create(student=student, job=job)

        interview = InterviewSchedule.objects.create(
            application=application,
            title='Technical Test',
            date_time=timezone.now(),
            mode=InterviewSchedule.MODE_ONLINE,
        )
        notif = Notification.objects.create(user=student, message='Application received.')
        self.assertEqual(interview.application, application)
        self.assertFalse(notif.is_read)
