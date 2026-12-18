from django.db.models import Count
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters, generics, viewsets
from rest_framework.permissions import IsAuthenticated

from accounts.models import StudentProfile
from accounts.permissions import IsAdminUserRole, IsStudent
from applications.models import Application

from .filters import JobFilter
from .models import Job
from .serializers import JobSerializer, RecommendedJobSerializer


class StudentJobListView(generics.ListAPIView):
    """List active jobs for students with search (title/company), filters, and pagination."""

    serializer_class = JobSerializer
    permission_classes = (IsAuthenticated, IsStudent)
    filter_backends = (DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter)
    filterset_class = JobFilter
    search_fields = ('title', 'company', 'location', 'required_skills')
    ordering_fields = ('created_at', 'deadline', 'company', 'title')
    ordering = ('-created_at',)

    def get_queryset(self):
        return Job.objects.filter(is_active=True).annotate(
            annotated_application_count=Count('applications')
        )

    def get_serializer_context(self):
        context = super().get_serializer_context()
        # Prefetch student's applied job IDs in a single query to avoid N+1 lookups
        context['applied_job_ids'] = set(
            Application.objects.filter(student=self.request.user).values_list('job_id', flat=True)
        )
        return context


class StudentJobDetailView(generics.RetrieveAPIView):
    """Retrieve single active job details for a student."""

    serializer_class = JobSerializer
    permission_classes = (IsAuthenticated, IsStudent)

    def get_queryset(self):
        return Job.objects.filter(is_active=True)


class RecommendedJobListView(generics.ListAPIView):
    """
    Rank active jobs by overlap between job.required_skills and the student's skills.
    Highest skill overlap count and match percentage appear first, followed by newest jobs.
    """

    serializer_class = RecommendedJobSerializer
    permission_classes = (IsAuthenticated, IsStudent)

    def get_queryset(self):
        profile = StudentProfile.objects.filter(user=self.request.user).first()
        student_skills = set(profile.get_skills_list()) if profile else set()

        active_jobs = list(
            Job.objects.filter(is_active=True).annotate(
                annotated_application_count=Count('applications')
            )
        )

        # Compute overlap metrics in Python for clear, DB-agnostic skill matching
        for job in active_jobs:
            job_skills = set(job.get_required_skills_list())
            overlap = sorted(student_skills & job_skills)
            job.matched_skills = overlap
            job.match_percentage = round((len(overlap) / len(job_skills)) * 100) if job_skills else 0
            job._overlap_count = len(overlap)

        active_jobs.sort(
            key=lambda j: (j._overlap_count, j.match_percentage, j.created_at),
            reverse=True,
        )
        return active_jobs

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context['applied_job_ids'] = set(
            Application.objects.filter(student=self.request.user).values_list('job_id', flat=True)
        )
        return context


class AdminJobViewSet(viewsets.ModelViewSet):
    """Admin CRUD ViewSet for managing job postings."""

    serializer_class = JobSerializer
    permission_classes = (IsAuthenticated, IsAdminUserRole)
    filter_backends = (DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter)
    filterset_class = JobFilter
    search_fields = ('title', 'company', 'location', 'required_skills')
    ordering_fields = ('created_at', 'deadline', 'company', 'title')
    ordering = ('-created_at',)

    def get_queryset(self):
        return Job.objects.all().annotate(
            annotated_application_count=Count('applications')
        )
