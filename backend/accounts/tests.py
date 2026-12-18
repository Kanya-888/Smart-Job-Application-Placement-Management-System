import tempfile

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from .models import StudentProfile, User


class Phase2AuthAndProfileTests(APITestCase):
    def setUp(self):
        self.register_url = reverse('auth-register')
        self.login_url = reverse('auth-login')
        self.refresh_url = reverse('auth-refresh')
        self.me_url = reverse('auth-me')
        self.profile_url = reverse('student-profile')
        self.resume_url = reverse('student-resume-upload')

    def test_register_creates_student_and_profile(self):
        payload = {
            'username': 'rayden',
            'email': 'rayden@example.com',
            'password': 'StrongPassword123!',
            'full_name': 'Rayden',
            'college': 'IIT Tech',
            'department': 'Computer Science',
            'graduation_year': 2026,
            'role': 'admin',  # Should be ignored; public register always creates student
        }
        response = self.client.post(self.register_url, payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['user']['role'], User.ROLE_STUDENT)
        self.assertIn('access', response.data)
        self.assertIn('refresh', response.data)

        user = User.objects.get(username='rayden')
        self.assertEqual(user.role, User.ROLE_STUDENT)
        self.assertTrue(StudentProfile.objects.filter(user=user, full_name='Rayden').exists())

    def test_login_by_username_and_email_and_refresh(self):
        User.objects.create_user(
            username='student_login',
            email='login@example.com',
            password='StrongPassword123!',
            role=User.ROLE_STUDENT,
        )

        # Login with username
        res1 = self.client.post(
            self.login_url,
            {'username': 'student_login', 'password': 'StrongPassword123!'},
            format='json',
        )
        self.assertEqual(res1.status_code, status.HTTP_200_OK)
        self.assertIn('access', res1.data)

        # Login with email
        res2 = self.client.post(
            self.login_url,
            {'email': 'login@example.com', 'password': 'StrongPassword123!'},
            format='json',
        )
        self.assertEqual(res2.status_code, status.HTTP_200_OK)

        # Refresh token
        res3 = self.client.post(
            self.refresh_url,
            {'refresh': res2.data['refresh']},
            format='json',
        )
        self.assertEqual(res3.status_code, status.HTTP_200_OK)
        self.assertIn('access', res3.data)

    def test_me_endpoint_and_role_permissions(self):
        student = User.objects.create_user(
            username='stud1',
            email='stud1@example.com',
            password='StrongPassword123!',
            role=User.ROLE_STUDENT,
        )
        admin = User.objects.create_user(
            username='officer1',
            email='officer1@example.com',
            password='StrongPassword123!',
            role=User.ROLE_ADMIN,
        )

        # Unauthenticated blocked
        self.assertEqual(self.client.get(self.me_url).status_code, status.HTTP_401_UNAUTHORIZED)

        # Admin cannot access student profile endpoints
        self.client.force_authenticate(user=admin)
        self.assertEqual(self.client.get(self.profile_url).status_code, status.HTTP_403_FORBIDDEN)

        # Student can read & update /auth/me/ without changing role
        self.client.force_authenticate(user=student)
        me_res = self.client.put(
            self.me_url,
            {
                'username': 'stud1',
                'email': 'stud1@example.com',
                'first_name': 'Stud',
                'last_name': 'One',
                'role': 'admin',
            },
            format='json',
        )
        self.assertEqual(me_res.status_code, status.HTTP_200_OK)
        student.refresh_from_db()
        self.assertEqual(student.first_name, 'Stud')
        self.assertEqual(student.role, User.ROLE_STUDENT)

    def test_profile_update_and_resume_upload(self):
        student = User.objects.create_user(
            username='stud2',
            email='stud2@example.com',
            password='StrongPassword123!',
            role=User.ROLE_STUDENT,
        )
        self.client.force_authenticate(user=student)

        # Update profile
        update_res = self.client.put(
            self.profile_url,
            {
                'full_name': 'Rayden',
                'phone': '9876543210',
                'college': 'NIT',
                'department': 'CSE',
                'cgpa': '8.95',
                'graduation_year': 2026,
                'skills': 'Python, Django, React',
                'summary': 'Aspiring full-stack developer.',
                'experience': 'Backend intern at Acme.',
                'education': 'B.Tech CSE',
            },
            format='json',
        )
        self.assertEqual(update_res.status_code, status.HTTP_200_OK)
        self.assertEqual(update_res.data['skills'], 'Python, Django, React')

        with tempfile.TemporaryDirectory() as tmp_media:
            with override_settings(MEDIA_ROOT=tmp_media):
                # Reject non-PDF
                bad_file = SimpleUploadedFile('notes.txt', b'not a pdf', content_type='text/plain')
                bad_res = self.client.post(self.resume_url, {'resume': bad_file}, format='multipart')
                self.assertEqual(bad_res.status_code, status.HTTP_400_BAD_REQUEST)

                # Reject >2MB PDF
                large_pdf = SimpleUploadedFile(
                    'huge.pdf',
                    b'%PDF-' + b'0' * (2 * 1024 * 1024 + 50),
                    content_type='application/pdf',
                )
                large_res = self.client.post(self.resume_url, {'resume': large_pdf}, format='multipart')
                self.assertEqual(large_res.status_code, status.HTTP_400_BAD_REQUEST)

                # Accept valid PDF
                valid_pdf = SimpleUploadedFile(
                    'rayden_resume.pdf',
                    b'%PDF-1.4 sample content',
                    content_type='application/pdf',
                )
                ok_res = self.client.post(self.resume_url, {'resume': valid_pdf}, format='multipart')
                self.assertEqual(ok_res.status_code, status.HTTP_200_OK)
                self.assertIsNotNone(ok_res.data['profile']['resume_url'])
                self.assertTrue(ok_res.data['profile']['resume_name'].endswith('.pdf'))
