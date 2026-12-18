import django_filters

from .models import Job


class JobFilter(django_filters.FilterSet):
    """Filter jobs by location (case-insensitive partial match), job_type, and active flag."""

    location = django_filters.CharFilter(field_name='location', lookup_expr='icontains')
    job_type = django_filters.CharFilter(field_name='job_type', lookup_expr='iexact')
    is_active = django_filters.BooleanFilter(field_name='is_active')

    class Meta:
        model = Job
        fields = ('location', 'job_type', 'is_active')
