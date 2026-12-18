from django.db import IntegrityError
from django.db.models import Count, Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters, generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import StudentProfile, User
from accounts.permissions import IsAdminUserRole, IsStudent
from jobs.models import Job

from .models import Application, InterviewSchedule
from .serializers import (
    AdminApplicationSerializer,
    ApplicationSerializer,
    ApplicationStatusUpdateSerializer,
    InterviewScheduleSerializer,
)


class ApplyJobView(APIView):
    """
    Allow a student to apply for an active job.
    Enforces: active job, open deadline, uploaded resume, and no duplicate applications.
    """

    permission_classes = (IsAuthenticated, IsStudent)

    def post(self, request, pk):
        job = get_object_or_404(Job, pk=pk, is_active=True)

        if job.deadline and job.deadline < timezone.localdate():
            return Response(
                {'detail': 'The application deadline for this job has passed.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        profile = StudentProfile.objects.filter(user=request.user).first()
        if not profile or not profile.resume:
            return Response(
                {'detail': 'Please upload your PDF resume in your profile before applying.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if Application.objects.filter(student=request.user, job=job).exists():
            return Response(
                {'detail': 'You have already applied to this job.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            application = Application.objects.create(student=request.user, job=job)
        except IntegrityError:
            return Response(
                {'detail': 'You have already applied to this job.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = ApplicationSerializer(application, context={'request': request})
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class StudentApplicationListView(generics.ListAPIView):
    """List the logged-in student's own job applications with search, status filter, and pagination."""

    serializer_class = ApplicationSerializer
    permission_classes = (IsAuthenticated, IsStudent)
    filter_backends = (DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter)
    filterset_fields = ('status',)
    search_fields = ('job__title', 'job__company', 'job__location')
    ordering_fields = ('applied_at', 'updated_at', 'status')
    ordering = ('-applied_at',)

    def get_queryset(self):
        return (
            Application.objects.filter(student=self.request.user)
            .select_related('job')
            .prefetch_related('interviews')
        )


class StudentInterviewListView(generics.ListAPIView):
    """List upcoming interview schedules for the logged-in student."""

    serializer_class = InterviewScheduleSerializer
    permission_classes = (IsAuthenticated, IsStudent)

    def get_queryset(self):
        qs = (
            InterviewSchedule.objects.filter(application__student=self.request.user)
            .select_related('application__job', 'application__student__student_profile')
            .order_by('date_time')
        )
        include_past = self.request.query_params.get('include_past', '').lower() in ('1', 'true', 'yes')
        if not include_past:
            qs = qs.filter(date_time__gte=timezone.now())
        return qs


class AdminApplicationListView(generics.ListAPIView):
    """Admin endpoint to list and filter all student applications."""

    serializer_class = AdminApplicationSerializer
    permission_classes = (IsAuthenticated, IsAdminUserRole)
    filter_backends = (DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter)
    filterset_fields = ('job', 'status')
    search_fields = (
        'student__username',
        'student__email',
        'student__student_profile__full_name',
        'job__title',
        'job__company',
    )
    ordering_fields = ('applied_at', 'updated_at', 'status')
    ordering = ('-applied_at',)

    def get_queryset(self):
        return (
            Application.objects.all()
            .select_related('student', 'student__student_profile', 'job')
            .prefetch_related('interviews')
        )


class AdminApplicationStatusUpdateView(generics.UpdateAPIView):
    """Admin endpoint to update an application's status (triggers Notification signal)."""

    serializer_class = ApplicationStatusUpdateSerializer
    permission_classes = (IsAuthenticated, IsAdminUserRole)
    queryset = Application.objects.select_related('job', 'student')
    http_method_names = ('patch',)

    def patch(self, request, *args, **kwargs):
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(
            AdminApplicationSerializer(instance, context={'request': request}).data,
            status=status.HTTP_200_OK,
        )


class AdminInterviewListCreateView(generics.ListCreateAPIView):
    """Admin endpoint to list or schedule interviews for student applications."""

    serializer_class = InterviewScheduleSerializer
    permission_classes = (IsAuthenticated, IsAdminUserRole)

    def get_queryset(self):
        return (
            InterviewSchedule.objects.all()
            .select_related('application__job', 'application__student__student_profile')
            .order_by('date_time')
        )


class AdminStatsView(APIView):
    """Admin overview statistics: counts of students, jobs, interviews, and applications per status."""

    permission_classes = (IsAuthenticated, IsAdminUserRole)

    def get(self, request):
        status_counts = {choice[0]: 0 for choice in Application.STATUS_CHOICES}
        aggregated = Application.objects.values('status').annotate(count=Count('id'))
        for row in aggregated:
            status_counts[row['status']] = row['count']

        students_qs = User.objects.filter(role=User.ROLE_STUDENT)
        return Response(
            {
                'total_students': students_qs.count(),
                'active_students': students_qs.filter(is_active=True).count(),
                'total_jobs': Job.objects.count(),
                'active_jobs': Job.objects.filter(is_active=True).count(),
                'total_applications': Application.objects.count(),
                'upcoming_interviews': InterviewSchedule.objects.filter(
                    date_time__gte=timezone.now()
                ).count(),
                'applications_by_status': status_counts,
            },
            status=status.HTTP_200_OK,
        )


class DashboardSummaryView(APIView):
    """Student dashboard summary metrics computed in a single aggregated query."""

    permission_classes = (IsAuthenticated, IsStudent)

    def get(self, request):
        counts = Application.objects.filter(student=request.user).aggregate(
            total_applications=Count('id'),
            active_applications=Count(
                'id',
                filter=Q(
                    status__in=[
                        Application.STATUS_APPLIED,
                        Application.STATUS_SHORTLISTED,
                    ]
                ),
            ),
            waiting_for_interview=Count(
                'id',
                filter=Q(status=Application.STATUS_SHORTLISTED),
            ),
            offers_received=Count(
                'id',
                filter=Q(status=Application.STATUS_SELECTED),
            ),
        )
        return Response(counts, status=status.HTTP_200_OK)
