import tempfile

from django.core.management import call_command
from django.test import TestCase, override_settings

from accounts.models import User
from applications.models import Application, InterviewSchedule
from jobs.models import Job
from notifications.models import Notification


class SeedDemoCommandTests(TestCase):
    def test_seed_demo_populates_all_required_data_and_is_idempotent(self):
        with tempfile.TemporaryDirectory() as tmp_media:
            with override_settings(MEDIA_ROOT=tmp_media):
                call_command('seed_demo')
                # Running a second time must remain idempotent
                call_command('seed_demo')

                self.assertEqual(User.objects.filter(role=User.ROLE_ADMIN).count(), 1)
                self.assertEqual(User.objects.filter(role=User.ROLE_STUDENT).count(), 3)
                self.assertEqual(Job.objects.count(), 12)

                statuses = set(Application.objects.values_list('status', flat=True))
                self.assertEqual(
                    statuses,
                    {
                        Application.STATUS_APPLIED,
                        Application.STATUS_SHORTLISTED,
                        Application.STATUS_SELECTED,
                        Application.STATUS_REJECTED,
                    },
                )
                self.assertGreaterEqual(InterviewSchedule.objects.count(), 4)
                self.assertGreaterEqual(Notification.objects.count(), 4)
