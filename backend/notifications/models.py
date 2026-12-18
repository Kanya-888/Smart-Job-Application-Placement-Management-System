from django.conf import settings
from django.db import models


class Notification(models.Model):
    """In-app notification delivered to users (e.g. application status updates)."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='notifications',
    )
    message = models.TextField()
    is_read = models.BooleanField(default=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        state = 'Read' if self.is_read else 'Unread'
        return f'[{state}] {self.user.username}: {self.message[:50]}'
