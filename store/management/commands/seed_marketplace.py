from django.core.management.base import BaseCommand
from store.seed_data import ensure_seeded


class Command(BaseCommand):
    help = 'Seed Mesam Enterprises categories, sellers, products, and sample marketplace records.'

    def add_arguments(self, parser):
        parser.add_argument('--reset', action='store_true', help='Reset seeded marketplace tables cleanly')

    def handle(self, *args, **options):
        ensure_seeded(force_reset=options.get('reset', False))
        self.stdout.write(self.style.SUCCESS('Mesam Enterprises marketplace database seeded successfully.'))
