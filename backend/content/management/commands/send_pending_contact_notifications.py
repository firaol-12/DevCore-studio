from django.core.management.base import BaseCommand, CommandError

from content.models import ContactMessage
from content.services import send_contact_notification


class Command(BaseCommand):
    help = "Retry email notifications for contact messages that are pending or failed."

    def add_arguments(self, parser):
        parser.add_argument(
            "--limit",
            type=int,
            default=100,
            help="Maximum number of messages to process (default: 100).",
        )

    def handle(self, *args, **options):
        limit = options["limit"]
        if limit < 1:
            raise CommandError("--limit must be a positive integer.")

        status = ContactMessage.Notification
        messages = ContactMessage.objects.filter(
            notification_status__in=[status.PENDING, status.FAILED]
        ).order_by("created_at", "pk")[:limit]

        sent = failed = 0
        for message in messages:
            if send_contact_notification(message):
                sent += 1
            else:
                failed += 1

        self.stdout.write(
            f"Processed {sent + failed} message(s): {sent} sent, {failed} not sent."
        )
