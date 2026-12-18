from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    AdminJobViewSet,
    RecommendedJobListView,
    StudentJobDetailView,
    StudentJobListView,
)

admin_router = DefaultRouter()
admin_router.register('admin/jobs', AdminJobViewSet, basename='admin-jobs')

urlpatterns = [
    path('jobs/', StudentJobListView.as_view(), name='student-job-list'),
    path('jobs/recommended/', RecommendedJobListView.as_view(), name='student-job-recommended'),
    path('jobs/<int:pk>/', StudentJobDetailView.as_view(), name='student-job-detail'),
    path('', include(admin_router.urls)),
]
