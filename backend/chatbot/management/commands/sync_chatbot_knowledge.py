from django.core.management.base import BaseCommand, CommandError

from chatbot import ingest


class Command(BaseCommand):
    help = "Index the published website content for the chatbot (only changed parts are re-embedded)."

    def handle(self, *args, **options):
        result = ingest.sync_site_content()
        if result.get("skipped"):
            raise CommandError("Another sync is running. Try again in a moment.")
        self.stdout.write(self.style.SUCCESS(
            "Website knowledge synced: {created} created, {updated} updated, "
            "{removed} removed, {total} documents in total.".format(**result)
        ))
