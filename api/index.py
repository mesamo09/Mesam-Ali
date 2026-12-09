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
