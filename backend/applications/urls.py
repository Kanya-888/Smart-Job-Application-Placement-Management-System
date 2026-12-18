from django.urls import path

from .views import (
    AdminApplicationListView,
    AdminApplicationStatusUpdateView,
    AdminInterviewListCreateView,
    AdminStatsView,
    ApplyJobView,
    DashboardSummaryView,
    StudentApplicationListView,
    StudentInterviewListView,
)

urlpatterns = [
    path('jobs/<int:pk>/apply/', ApplyJobView.as_view(), name='job-apply'),
    path('applications/', StudentApplicationListView.as_view(), name='student-application-list'),
    path('dashboard/summary/', DashboardSummaryView.as_view(), name='dashboard-summary'),
    path('interviews/', StudentInterviewListView.as_view(), name='student-interview-list'),
    path('admin/applications/', AdminApplicationListView.as_view(), name='admin-application-list'),
    path(
        'admin/applications/<int:pk>/status/',
        AdminApplicationStatusUpdateView.as_view(),
        name='admin-application-status',
    ),
    path('admin/interviews/', AdminInterviewListCreateView.as_view(), name='admin-interview-list-create'),
    path('admin/stats/', AdminStatsView.as_view(), name='admin-stats'),
]
