from django.db.models import Count
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters, generics, status, viewsets
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView

from .models import StudentProfile, User
from .permissions import IsAdminUserRole, IsStudent
from .serializers import (
    AdminStudentSerializer,
    CustomTokenObtainPairSerializer,
    RegisterSerializer,
    ResumeUploadSerializer,
    StudentProfileSerializer,
    UserSerializer,
)
from .services import calculate_resume_strength


class RegisterView(generics.CreateAPIView):
    """Public endpoint to register a new student account and issue JWT tokens."""

    serializer_class = RegisterSerializer
    permission_classes = (AllowAny,)

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()

        refresh = RefreshToken.for_user(user)
        return Response(
            {
                'message': 'Student account registered successfully.',
                'user': UserSerializer(user, context={'request': request}).data,
                'refresh': str(refresh),
                'access': str(refresh.access_token),
            },
            status=status.HTTP_201_CREATED,
        )


class CustomTokenObtainPairView(TokenObtainPairView):
    """JWT login view supporting username or email login."""

    permission_classes = (AllowAny,)
    serializer_class = CustomTokenObtainPairSerializer


class MeView(generics.RetrieveUpdateAPIView):
    """Retrieve or update the currently authenticated user's account details."""

    serializer_class = UserSerializer
    permission_classes = (IsAuthenticated,)

    def get_object(self):
        return self.request.user


class StudentProfileView(generics.RetrieveUpdateAPIView):
    """Retrieve or update the logged-in student's profile."""

    serializer_class = StudentProfileSerializer
    permission_classes = (IsAuthenticated, IsStudent)

    def get_object(self):
        profile, _ = StudentProfile.objects.get_or_create(
            user=self.request.user,
            defaults={'full_name': self.request.user.get_full_name() or self.request.user.username},
        )
        return profile


class ResumeUploadView(APIView):
    """Upload or replace the logged-in student's PDF resume (max 2 MB)."""

    permission_classes = (IsAuthenticated, IsStudent)
    parser_classes = (MultiPartParser, FormParser)

    def post(self, request):
        profile, _ = StudentProfile.objects.get_or_create(
            user=request.user,
            defaults={'full_name': request.user.get_full_name() or request.user.username},
        )
        serializer = ResumeUploadSerializer(profile, data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()

        profile_data = StudentProfileSerializer(profile, context={'request': request}).data
        return Response(
            {
                'message': 'Resume uploaded successfully.',
                'profile': profile_data,
            },
            status=status.HTTP_200_OK,
        )


class AdminStudentViewSet(viewsets.ModelViewSet):
    """
    Admin CRUD endpoints for listing, searching, viewing, updating,
    and deactivating student accounts.
    """

    serializer_class = AdminStudentSerializer
    permission_classes = (IsAuthenticated, IsAdminUserRole)
    filter_backends = (DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter)
    filterset_fields = ('is_active',)
    search_fields = (
        'username',
        'email',
        'student_profile__full_name',
        'student_profile__college',
        'student_profile__department',
        'student_profile__skills',
    )
    ordering_fields = ('date_joined', 'username')
    ordering = ('-date_joined',)

    def get_queryset(self):
        return (
            User.objects.filter(role=User.ROLE_STUDENT)
            .select_related('student_profile')
            .annotate(annotated_application_count=Count('applications'))
        )

    def get_serializer_class(self):
        if self.action == 'create':
            return RegisterSerializer
        return AdminStudentSerializer

    def destroy(self, request, *args, **kwargs):
        """Soft-deactivate the student account instead of deleting application history."""
        student = self.get_object()
        student.is_active = False
        student.save(update_fields=['is_active'])
        return Response(
            {
                'detail': 'Student account deactivated.',
                'id': student.id,
                'is_active': student.is_active,
            },
            status=status.HTTP_200_OK,
        )


class ResumeStrengthView(APIView):
    """Return rule-based resume strength % breakdown and improvement tips for the logged-in student."""

    permission_classes = (IsAuthenticated, IsStudent)

    def get(self, request):
        profile, _ = StudentProfile.objects.get_or_create(
            user=request.user,
            defaults={'full_name': request.user.get_full_name() or request.user.username},
        )
        return Response(calculate_resume_strength(profile), status=status.HTTP_200_OK)

