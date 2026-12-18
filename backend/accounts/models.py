from django.conf import settings
from django.contrib.auth.models import AbstractUser, UserManager as DjangoUserManager
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models

from .validators import validate_resume_pdf


class CustomUserManager(DjangoUserManager):
    """Custom manager ensuring superusers always receive the admin role."""

    def create_superuser(self, username, email=None, password=None, **extra_fields):
        extra_fields.setdefault('role', User.ROLE_ADMIN)
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        return super().create_superuser(username, email=email, password=password, **extra_fields)


class User(AbstractUser):
    """Custom User model supporting Student and Admin (Placement Officer) roles."""

    ROLE_STUDENT = 'student'
    ROLE_ADMIN = 'admin'
    ROLE_CHOICES = (
        (ROLE_STUDENT, 'Student'),
        (ROLE_ADMIN, 'Admin'),
    )

    email = models.EmailField(unique=True)
    role = models.CharField(
        max_length=20,
        choices=ROLE_CHOICES,
        default=ROLE_STUDENT,
        db_index=True,
    )

    objects = CustomUserManager()

    @property
    def is_student(self):
        return self.role == self.ROLE_STUDENT

    @property
    def is_admin_role(self):
        return self.role == self.ROLE_ADMIN

    def __str__(self):
        return f'{self.username} ({self.get_role_display()})'


class StudentProfile(models.Model):
    """Extended academic, skill, and resume profile for student users."""

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='student_profile',
    )
    full_name = models.CharField(max_length=150, blank=True)
    phone = models.CharField(max_length=20, blank=True)
    college = models.CharField(max_length=200, blank=True)
    department = models.CharField(max_length=150, blank=True)
    cgpa = models.DecimalField(
        max_digits=4,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(0), MaxValueValidator(10)],
    )
    graduation_year = models.PositiveIntegerField(
        null=True,
        blank=True,
        validators=[MinValueValidator(1990), MaxValueValidator(2100)],
    )
    skills = models.TextField(
        blank=True,
        help_text='Comma-separated list of skills (e.g. Python, Django, React, SQL).',
    )
    summary = models.TextField(blank=True)
    experience = models.TextField(blank=True)
    education = models.TextField(blank=True)
    resume = models.FileField(
        upload_to='resumes/',
        null=True,
        blank=True,
        validators=[validate_resume_pdf],
    )
    updated_at = models.DateTimeField(auto_now=True)

    def get_skills_list(self):
        """Return normalized lowercase list of non-empty skills."""
        return [s.strip().lower() for s in self.skills.split(',') if s.strip()]

    def __str__(self):
        return self.full_name or self.user.username
