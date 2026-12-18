from rest_framework import serializers

from jobs.serializers import JobSerializer

from .models import Application, InterviewSchedule


class InterviewScheduleSerializer(serializers.ModelSerializer):
    """Serializer for interview/test schedule events with job and student context."""

    job_title = serializers.CharField(source='application.job.title', read_only=True)
    company = serializers.CharField(source='application.job.company', read_only=True)
    location = serializers.CharField(source='application.job.location', read_only=True)
    application_status = serializers.CharField(source='application.status', read_only=True)
    student_name = serializers.SerializerMethodField()

    class Meta:
        model = InterviewSchedule
        fields = (
            'id',
            'application',
            'title',
            'date_time',
            'mode',
            'job_title',
            'company',
            'location',
            'application_status',
            'student_name',
        )
        read_only_fields = ('id', 'job_title', 'company', 'location', 'application_status', 'student_name')

    def get_student_name(self, obj):
        student = obj.application.student
        if hasattr(student, 'student_profile') and student.student_profile.full_name:
            return student.student_profile.full_name
        return student.get_full_name() or student.username


class ApplicationSerializer(serializers.ModelSerializer):
    """Student-facing serializer for applications, embedding job and interview info."""

    job = JobSerializer(read_only=True)
    interviews = InterviewScheduleSerializer(many=True, read_only=True)

    class Meta:
        model = Application
        fields = (
            'id',
            'job',
            'status',
            'applied_at',
            'updated_at',
            'interviews',
        )
        read_only_fields = fields


class AdminApplicationSerializer(serializers.ModelSerializer):
    """Admin-facing serializer exposing student profile, resume URL, and job details."""

    student_id = serializers.IntegerField(source='student.id', read_only=True)
    student_username = serializers.CharField(source='student.username', read_only=True)
    student_email = serializers.EmailField(source='student.email', read_only=True)
    student_name = serializers.SerializerMethodField()
    student_college = serializers.SerializerMethodField()
    student_department = serializers.SerializerMethodField()
    student_cgpa = serializers.SerializerMethodField()
    student_skills = serializers.SerializerMethodField()
    resume_url = serializers.SerializerMethodField()
    job_id = serializers.IntegerField(source='job.id', read_only=True)
    job_title = serializers.CharField(source='job.title', read_only=True)
    company = serializers.CharField(source='job.company', read_only=True)
    location = serializers.CharField(source='job.location', read_only=True)
    interviews = InterviewScheduleSerializer(many=True, read_only=True)

    class Meta:
        model = Application
        fields = (
            'id',
            'student_id',
            'student_username',
            'student_email',
            'student_name',
            'student_college',
            'student_department',
            'student_cgpa',
            'student_skills',
            'resume_url',
            'job_id',
            'job_title',
            'company',
            'location',
            'status',
            'applied_at',
            'updated_at',
            'interviews',
        )

    def _get_profile(self, obj):
        return getattr(obj.student, 'student_profile', None)

    def get_student_name(self, obj):
        profile = self._get_profile(obj)
        if profile and profile.full_name:
            return profile.full_name
        return obj.student.get_full_name() or obj.student.username

    def get_student_college(self, obj):
        profile = self._get_profile(obj)
        return profile.college if profile else ''

    def get_student_department(self, obj):
        profile = self._get_profile(obj)
        return profile.department if profile else ''

    def get_student_cgpa(self, obj):
        profile = self._get_profile(obj)
        return profile.cgpa if profile else None

    def get_student_skills(self, obj):
        profile = self._get_profile(obj)
        return profile.skills if profile else ''

    def get_resume_url(self, obj):
        profile = self._get_profile(obj)
        if not profile or not profile.resume:
            return None
        request = self.context.get('request')
        url = profile.resume.url
        return request.build_absolute_uri(url) if request else url


class ApplicationStatusUpdateSerializer(serializers.ModelSerializer):
    """Validates status transitions performed by Placement Admin."""

    class Meta:
        model = Application
        fields = ('status',)
