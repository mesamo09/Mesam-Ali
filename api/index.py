import os
import sys
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'mesam_backend.settings')

import django  # noqa: E402
from django.core.management import call_command  # noqa: E402
from django.core.wsgi import get_wsgi_application  # noqa: E402
from django.db import OperationalError, ProgrammingError  # noqa: E402

django.setup()

_INITIALIZED = False


def _ensure_ready() -> None:
    global _INITIALIZED
    if _INITIALIZED:
        return

    database_url = os.environ.get('DATABASE_URL', '').strip()
    is_postgres = bool(database_url and not database_url.startswith('sqlite'))
    auto_migrate_pg = os.environ.get('AUTO_MIGRATE_ON_COLD_START', '').strip().lower() in {'1', 'true', 'yes'}

    if is_postgres and not auto_migrate_pg:
        _INITIALIZED = True
        return

    if is_postgres and auto_migrate_pg:
        from django.db import connection
        from django.db.migrations.recorder import MigrationRecorder
        from store.models import Category
        from store.seed_data import ensure_seeded

        tables = set(connection.introspection.table_names())
        if 'django_migrations' not in tables or not MigrationRecorder.Migration.objects.filter(app='store').exists():
            call_command('migrate', interactive=False, verbosity=0)
            call_command('secure_supabase_rls', verbosity=0)
        if not Category.objects.exists():
            ensure_seeded()
        _INITIALIZED = True
        return

    try:
        from store.models import Category
        from store.seed_data import ensure_seeded

        if not Category.objects.exists():
            ensure_seeded()
        _INITIALIZED = True
    except (OperationalError, ProgrammingError):
        call_command('migrate', interactive=False, verbosity=0)
        from store.seed_data import ensure_seeded

        ensure_seeded()
        _INITIALIZED = True


_wsgi_app = get_wsgi_application()


def app(environ, start_response):
    _ensure_ready()
    return _wsgi_app(environ, start_response)
