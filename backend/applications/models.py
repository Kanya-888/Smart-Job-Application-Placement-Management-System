from django.conf import settings
from django.db import models

from jobs.models import Job


class Application(models.Model):
    """Tracks a student's application to a job and its placement status."""

    STATUS_APPLIED = 'Applied'
    STATUS_SHORTLISTED = 'Shortlisted'
    STATUS_REJECTED = 'Rejected'
    STATUS_SELECTED = 'Selected'

    STATUS_CHOICES = (
        (STATUS_APPLIED, 'Applied'),
        (STATUS_SHORTLISTED, 'Shortlisted'),
        (STATUS_REJECTED, 'Rejected'),
        (STATUS_SELECTED, 'Selected'),
    )

    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='applications',
    )
    job = models.ForeignKey(
        Job,
        on_delete=models.CASCADE,
        related_name='applications',
    )
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default=STATUS_APPLIED,
        db_index=True,
    )
    applied_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-applied_at']
        # Prevent a student from applying twice to the same job
        constraints = [
            models.UniqueConstraint(
                fields=['student', 'job'],
                name='unique_student_job_application',
            ),
        ]

    def __str__(self):
        return f'{self.student.username} -> {self.job.title} ({self.status})'


class InterviewSchedule(models.Model):
    """Interview or placement test event linked to a student application."""

    MODE_ONLINE = 'Online'
    MODE_OFFLINE = 'Offline'
    MODE_CHOICES = (
        (MODE_ONLINE, 'Online'),
        (MODE_OFFLINE, 'Offline'),
    )

    application = models.ForeignKey(
        Application,
        on_delete=models.CASCADE,
        related_name='interviews',
    )
    title = models.CharField(max_length=200)
    date_time = models.DateTimeField()
    mode = models.CharField(
        max_length=20,
        choices=MODE_CHOICES,
        default=MODE_ONLINE,
    )

    class Meta:
        ordering = ['date_time']

    def __str__(self):
        return f'{self.title} ({self.application.student.username} @ {self.date_time:%Y-%m-%d %H:%M})'
