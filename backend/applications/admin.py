from django.contrib import admin

from .models import Application, InterviewSchedule


@admin.register(Application)
class ApplicationAdmin(admin.ModelAdmin):
    list_display = ('id', 'student', 'job', 'status', 'applied_at', 'updated_at')
    list_filter = ('status', 'applied_at')
    search_fields = ('student__username', 'student__email', 'job__title', 'job__company')
    list_editable = ('status',)


@admin.register(InterviewSchedule)
class InterviewScheduleAdmin(admin.ModelAdmin):
    list_display = ('id', 'title', 'application', 'date_time', 'mode')
    list_filter = ('mode', 'date_time')
    search_fields = ('title', 'application__student__username', 'application__job__company', 'application__job__title')
