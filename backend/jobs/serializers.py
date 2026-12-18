from rest_framework import serializers

from .models import Job


class JobSerializer(serializers.ModelSerializer):
    """Serializer for Job postings, exposing whether the current student has applied."""

    has_applied = serializers.SerializerMethodField()
    application_count = serializers.SerializerMethodField()

    class Meta:
        model = Job
        fields = (
            'id',
            'title',
            'company',
            'location',
            'job_type',
            'salary_range',
            'description',
            'required_skills',
            'deadline',
            'is_active',
            'created_at',
            'has_applied',
            'application_count',
        )
        read_only_fields = ('id', 'created_at', 'has_applied', 'application_count')

    def get_has_applied(self, obj):
        applied_job_ids = self.context.get('applied_job_ids')
        if applied_job_ids is not None:
            return obj.id in applied_job_ids
        request = self.context.get('request')
        if request and request.user.is_authenticated and getattr(request.user, 'is_student', False):
            return obj.applications.filter(student=request.user).exists()
        return False

    def get_application_count(self, obj):
        if hasattr(obj, 'annotated_application_count'):
            return obj.annotated_application_count
        return obj.applications.count()


class RecommendedJobSerializer(JobSerializer):
    """Extends JobSerializer with skill-overlap metrics for job recommendations."""

    matched_skills = serializers.ListField(child=serializers.CharField(), read_only=True)
    match_percentage = serializers.IntegerField(read_only=True)

    class Meta(JobSerializer.Meta):
        fields = JobSerializer.Meta.fields + ('matched_skills', 'match_percentage')

