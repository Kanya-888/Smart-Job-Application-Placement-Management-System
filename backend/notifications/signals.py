from django.db.models.signals import post_save, pre_save
from django.dispatch import receiver

from applications.models import Application, InterviewSchedule

from .models import Notification


@receiver(pre_save, sender=Application)
def capture_previous_application_status(sender, instance, **kwargs):
    """
    Store the prior database status on the instance before saving so post_save
    can detect whether the application status actually changed.
    """
    if instance.pk:
        instance._previous_status = (
            Application.objects.filter(pk=instance.pk)
            .values_list('status', flat=True)
            .first()
        )
    else:
        instance._previous_status = None


@receiver(post_save, sender=Application)
def notify_on_application_status_change(sender, instance, created, **kwargs):
    """Auto-create an in-app notification whenever an application's status changes."""
    if created:
        return

    previous_status = getattr(instance, '_previous_status', None)
    if previous_status is not None and previous_status != instance.status:
        Notification.objects.create(
            user=instance.student,
            message=(
                f"Your application for {instance.job.title} at {instance.job.company} "
                f"changed from {previous_status} to {instance.status}."
            ),
        )


@receiver(post_save, sender=InterviewSchedule)
def notify_on_interview_scheduled(sender, instance, created, **kwargs):
    """Auto-create an in-app notification when a placement interview is scheduled."""
    if created:
        app = instance.application
        Notification.objects.create(
            user=app.student,
            message=(
                f"Interview scheduled: {instance.title} for {app.job.title} "
                f"at {app.job.company} on {instance.date_time:%d %b %Y, %I:%M %p} ({instance.mode})."
            ),
        )
