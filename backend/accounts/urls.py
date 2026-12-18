from django.urls import include, path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView

from .views import (
    AdminStudentViewSet,
    CustomTokenObtainPairView,
    MeView,
    RegisterView,
    ResumeStrengthView,
    ResumeUploadView,
    StudentProfileView,
)

admin_router = DefaultRouter()
admin_router.register('admin/students', AdminStudentViewSet, basename='admin-students')

urlpatterns = [
    path('auth/register/', RegisterView.as_view(), name='auth-register'),
    path('auth/login/', CustomTokenObtainPairView.as_view(), name='auth-login'),
    path('auth/refresh/', TokenRefreshView.as_view(), name='auth-refresh'),
    path('auth/me/', MeView.as_view(), name='auth-me'),
    path('profile/', StudentProfileView.as_view(), name='student-profile'),
    path('profile/resume/', ResumeUploadView.as_view(), name='student-resume-upload'),
    path('dashboard/resume-strength/', ResumeStrengthView.as_view(), name='dashboard-resume-strength'),
    path('', include(admin_router.urls)),
]
