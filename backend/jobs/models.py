from django.db import models


class Job(models.Model):
    """Job or internship posting managed by Placement Officers (Admin)."""

    JOB_TYPE_FULL_TIME = 'Full-Time'
    JOB_TYPE_INTERNSHIP = 'Internship'
    JOB_TYPE_PART_TIME = 'Part-Time'
    JOB_TYPE_CONTRACT = 'Contract'
    JOB_TYPE_CHOICES = (
        (JOB_TYPE_FULL_TIME, 'Full-Time'),
        (JOB_TYPE_INTERNSHIP, 'Internship'),
        (JOB_TYPE_PART_TIME, 'Part-Time'),
        (JOB_TYPE_CONTRACT, 'Contract'),
    )

    title = models.CharField(max_length=200)
    company = models.CharField(max_length=200)
    location = models.CharField(max_length=200)
    job_type = models.CharField(
        max_length=50,
        choices=JOB_TYPE_CHOICES,
        default=JOB_TYPE_FULL_TIME,
    )
    salary_range = models.CharField(max_length=100, blank=True)
    description = models.TextField()
    required_skills = models.TextField(
        blank=True,
        help_text='Comma-separated required skills (e.g. Python, React, SQL).',
    )
    deadline = models.DateField(null=True, blank=True)
    is_active = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def get_required_skills_list(self):
        """Return normalized lowercase list of non-empty required skills."""
        return [s.strip().lower() for s in self.required_skills.split(',') if s.strip()]

    def __str__(self):
        return f'{self.title} - {self.company}'
