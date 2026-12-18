from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin

from .models import StudentProfile, User


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ('username', 'email', 'role', 'is_active', 'is_staff', 'date_joined')
    list_filter = ('role', 'is_active', 'is_staff')
    search_fields = ('username', 'email', 'first_name', 'last_name')
    fieldsets = BaseUserAdmin.fieldsets + (
        ('Placement Role', {'fields': ('role',)}),
    )
    add_fieldsets = BaseUserAdmin.add_fieldsets + (
        ('Placement Role', {'fields': ('email', 'role')}),
    )


@admin.register(StudentProfile)
class StudentProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'full_name', 'college', 'department', 'cgpa', 'graduation_year', 'has_resume')
    list_filter = ('department', 'graduation_year')
    search_fields = ('full_name', 'user__username', 'user__email', 'college', 'skills')

    @admin.display(boolean=True, description='Resume')
    def has_resume(self, obj):
        return bool(obj.resume)
