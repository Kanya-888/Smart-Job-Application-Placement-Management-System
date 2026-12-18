from django.contrib import admin

from .models import Notification


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'short_message', 'is_read', 'created_at')
    list_filter = ('is_read', 'created_at')
    search_fields = ('user__username', 'message')
    list_editable = ('is_read',)

    @admin.display(description='Message')
    def short_message(self, obj):
        return obj.message[:70] + ('...' if len(obj.message) > 70 else '')
