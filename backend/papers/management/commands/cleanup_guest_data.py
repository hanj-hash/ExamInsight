from django.core.management.base import BaseCommand
from django.utils import timezone
from datetime import timedelta
from papers.models import Paper

class Command(BaseCommand):
    help = 'Deletes guest-uploaded papers older than 24 hours'

    def handle(self, *args, **options):
        cutoff = timezone.now() - timedelta(hours=24)
        old_guest_papers = Paper.objects.filter(user=None, uploaded_at__lt=cutoff)
        count = old_guest_papers.count()
        old_guest_papers.delete()
        self.stdout.write(f'Deleted {count} old guest papers.')