import os
from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from rest_framework import serializers
from rest_framework.exceptions import AuthenticationFailed
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from .models import StudentProfile, User
from .validators import validate_resume_pdf


class UserSerializer(serializers.ModelSerializer):
    """Serializer for the authenticated user's account information."""

    full_name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
            'id',
            'username',
            'email',
            'first_name',
            'last_name',
            'full_name',
            'role',
            'is_active',
            'date_joined',
        )
        read_only_fields = ('id', 'role', 'is_active', 'date_joined')

    def get_full_name(self, obj):
        if obj.is_student and hasattr(obj, 'student_profile') and obj.student_profile.full_name:
            return obj.student_profile.full_name
        full = obj.get_full_name().strip()
        return full or obj.username


class RegisterSerializer(serializers.ModelSerializer):
    """Public student registration serializer. Always creates role='student'."""

    password = serializers.CharField(write_only=True, min_length=8, style={'input_type': 'password'})
    full_name = serializers.CharField(max_length=150, required=False, allow_blank=True, write_only=True)
    college = serializers.CharField(max_length=200, required=False, allow_blank=True, write_only=True)
    department = serializers.CharField(max_length=150, required=False, allow_blank=True, write_only=True)
    graduation_year = serializers.IntegerField(required=False, allow_null=True, write_only=True)

    class Meta:
        model = User
        fields = (
            'id',
            'username',
            'email',
            'password',
            'first_name',
            'last_name',
            'full_name',
            'college',
            'department',
            'graduation_year',
        )

    def validate_email(self, value):
        normalized = value.strip().lower()
        if User.objects.filter(email__iexact=normalized).exists():
            raise serializers.ValidationError('A user with this email already exists.')
        return normalized

    def validate_password(self, value):
        validate_password(value)
        return value

    @transaction.atomic
    def create(self, validated_data):
        full_name = validated_data.pop('full_name', '').strip()
        college = validated_data.pop('college', '').strip()
        department = validated_data.pop('department', '').strip()
        graduation_year = validated_data.pop('graduation_year', None)

        password = validated_data.pop('password')
        # Force student role on public registration regardless of payload
        user = User.objects.create_user(
            password=password,
            role=User.ROLE_STUDENT,
            **validated_data,
        )

        if not full_name:
            full_name = user.get_full_name().strip() or user.username

        StudentProfile.objects.create(
            user=user,
            full_name=full_name,
            college=college,
            department=department,
            graduation_year=graduation_year,
        )
        return user


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    """
    JWT login serializer supporting login via either username or email,
    returning access/refresh tokens along with the user's profile summary.
    """

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        # Allow clients to pass either 'username' or 'email'
        self.fields['username'].required = False
        self.fields['email'] = serializers.EmailField(required=False, write_only=True)

    def validate(self, attrs):
        identifier = (attrs.get('username') or attrs.get('email') or '').strip()
        password = attrs.get('password')

        if not identifier or not password:
            raise AuthenticationFailed('Username/email and password are required.')

        # Resolve email login to username for Django's authenticate()
        if '@' in identifier:
            matched_user = User.objects.filter(email__iexact=identifier).first()
            if matched_user:
                identifier = matched_user.username

        user = authenticate(
            request=self.context.get('request'),
            username=identifier,
            password=password,
        )
        if user is None:
            # Distinguish deactivated accounts from wrong credentials if user exists
            existing = User.objects.filter(username=identifier).first()
            if existing and not existing.is_active and existing.check_password(password):
                raise AuthenticationFailed('This account has been deactivated. Contact placement admin.')
            raise AuthenticationFailed('Invalid credentials. Please check your username/email and password.')

        if not user.is_active:
            raise AuthenticationFailed('This account has been deactivated. Contact placement admin.')

        refresh = self.get_token(user)
        return {
            'refresh': str(refresh),
            'access': str(refresh.access_token),
            'user': UserSerializer(user, context=self.context).data,
        }


class StudentProfileSerializer(serializers.ModelSerializer):
    """Serializer for reading and updating a student's profile details."""

    username = serializers.CharField(source='user.username', read_only=True)
    email = serializers.EmailField(source='user.email', read_only=True)
    resume_url = serializers.SerializerMethodField()
    resume_name = serializers.SerializerMethodField()

    class Meta:
        model = StudentProfile
        fields = (
            'id',
            'username',
            'email',
            'full_name',
            'phone',
            'college',
            'department',
            'cgpa',
            'graduation_year',
            'skills',
            'summary',
            'experience',
            'education',
            'resume',
            'resume_url',
            'resume_name',
            'updated_at',
        )
        read_only_fields = ('id', 'username', 'email', 'resume', 'resume_url', 'resume_name', 'updated_at')

    def get_resume_url(self, obj):
        if not obj.resume:
            return None
        request = self.context.get('request')
        url = obj.resume.url
        return request.build_absolute_uri(url) if request else url

    def get_resume_name(self, obj):
        if not obj.resume:
            return None
        return os.path.basename(obj.resume.name)


class ResumeUploadSerializer(serializers.ModelSerializer):
    """Dedicated serializer for uploading or replacing a student's PDF resume."""

    resume = serializers.FileField(required=True, validators=[validate_resume_pdf])

    class Meta:
        model = StudentProfile
        fields = ('resume',)

    def update(self, instance, validated_data):
        new_resume = validated_data['resume']
        # Remove the previous resume file from storage when replacing
        if instance.resume and instance.resume.name != new_resume.name:
            instance.resume.delete(save=False)
        instance.resume = new_resume
        instance.save(update_fields=['resume', 'updated_at'])
        return instance


class AdminStudentSerializer(serializers.ModelSerializer):
    """Admin serializer for viewing, updating, or deactivating student accounts."""

    profile = StudentProfileSerializer(source='student_profile', read_only=True)
    full_name = serializers.SerializerMethodField()
    application_count = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
            'id',
            'username',
            'email',
            'full_name',
            'is_active',
            'date_joined',
            'application_count',
            'profile',
        )
        read_only_fields = ('id', 'username', 'date_joined', 'application_count', 'profile')

    def get_full_name(self, obj):
        profile = getattr(obj, 'student_profile', None)
        if profile and profile.full_name:
            return profile.full_name
        return obj.get_full_name() or obj.username

    def get_application_count(self, obj):
        if hasattr(obj, 'annotated_application_count'):
            return obj.annotated_application_count
        return obj.applications.count()

