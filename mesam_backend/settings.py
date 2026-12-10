"""
Django settings for Mesam Enterprises backend.

Supports:
- Local development with SQLite (db.sqlite3)
- Vercel serverless deployment with Supabase PostgreSQL (DATABASE_URL) or /tmp SQLite fallback
"""

import os
import re
import secrets
from collections.abc import Mapping
from pathlib import Path
import dj_database_url

BASE_DIR = Path(__file__).resolve().parent.parent

# Ephemeral runtime fallback keeps dev/serverless usable when DJANGO_SECRET_KEY isn't explicitly set
_DEFAULT_EPHEMERAL_KEY = secrets.token_urlsafe(50)
SECRET_KEY = os.environ.get('DJANGO_SECRET_KEY') or _DEFAULT_EPHEMERAL_KEY

IS_VERCEL = bool(os.environ.get('VERCEL'))
DEBUG = os.environ.get('DJANGO_DEBUG', 'True' if not IS_VERCEL else 'False').lower() == 'true'

_extra_hosts = [
    h.strip()
    for h in os.environ.get('DJANGO_ALLOWED_HOSTS', '').split(',')
    if h.strip()
]

ALLOWED_HOSTS = [
    '127.0.0.1',
    'localhost',
    '.vercel.app',
    '.run.app',
    *_extra_hosts,
]

CSRF_TRUSTED_ORIGINS = [
    'http://127.0.0.1:3000',
    'http://localhost:3000',
    'https://*.vercel.app',
    'https://*.run.app',
]

_extra_cors = [
    origin.strip()
    for origin in os.environ.get('CORS_ALLOWED_ORIGINS', '').split(',')
    if origin.strip()
]

CORS_ALLOWED_ORIGINS = [
    'http://127.0.0.1:3000',
    'http://localhost:3000',
    'https://mesam-ali.vercel.app',
    *_extra_cors,
]

CORS_ALLOWED_ORIGIN_REGEXES = [
    r'^https://.*\.vercel\.app$',
    r'^https://.*\.run\.app$',
]

CORS_ALLOW_HEADERS = [
    'accept',
    'authorization',
    'content-type',
    'origin',
    'x-requested-with',
    'x-courier-signature',
    'x-tcs-signature',
    'x-leopards-signature',
    'x-trax-signature',
    'x-postex-signature',
]

INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'corsheaders',
    'rest_framework',
    'channels',
    'store',
]

MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'corsheaders.middleware.CorsMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'mesam_backend.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.debug',
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'mesam_backend.wsgi.application'
ASGI_APPLICATION = 'mesam_backend.asgi.application'

REDIS_URL = os.environ.get('REDIS_URL', '').strip()
if REDIS_URL:
    CHANNEL_LAYERS = {
        'default': {
            'BACKEND': 'channels_redis.core.RedisChannelLayer',
            'CONFIG': {
                'hosts': [REDIS_URL],
            },
        },
    }
else:
    CHANNEL_LAYERS = {
        'default': {
            'BACKEND': 'channels.layers.InMemoryChannelLayer',
        },
    }

REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'store.drf_auth.BearerSessionAuthentication',
    ],
    'DEFAULT_PERMISSION_CLASSES': [
        'rest_framework.permissions.AllowAny',
    ],
    'UNAUTHENTICATED_USER': None,
}

def _env_bool(env: Mapping[str, str], key: str, default: bool) -> bool:
    raw = str(env.get(key, '')).strip().lower()
    if raw in {'1', 'true', 'yes', 'on'}:
        return True
    if raw in {'0', 'false', 'no', 'off'}:
        return False
    return default


def build_database_config(
    database_url: str,
    is_vercel: bool = False,
    env: Mapping[str, str] | None = None,
) -> dict:
    env_map = os.environ if env is None else env
    clean_url = (database_url or '').strip()

    if not clean_url:
        sqlite_path = Path('/tmp/mesam_db.sqlite3') if is_vercel else (BASE_DIR / 'db.sqlite3')
        return {
            'ENGINE': 'django.db.backends.sqlite3',
            'NAME': str(sqlite_path),
        }

    is_sqlite_url = clean_url.startswith('sqlite')
    is_transaction_pooler = ':6543' in clean_url or 'pgbouncer=true' in clean_url.lower()
    is_pooler_host = 'pooler.supabase.com' in clean_url or is_transaction_pooler

    default_conn_max_age = 0 if (is_vercel or is_transaction_pooler) else 60
    raw_conn_max_age = str(env_map.get('DB_CONN_MAX_AGE', '')).strip()
    if raw_conn_max_age:
        try:
            conn_max_age = max(0, int(raw_conn_max_age))
        except ValueError:
            conn_max_age = default_conn_max_age
    else:
        conn_max_age = default_conn_max_age

    config = dj_database_url.parse(
        clean_url,
        conn_max_age=conn_max_age,
        conn_health_checks=(conn_max_age > 0),
        ssl_require=not is_sqlite_url,
    )

    if not is_sqlite_url:
        config['DISABLE_SERVER_SIDE_CURSORS'] = _env_bool(
            env_map,
            'DB_DISABLE_SERVER_SIDE_CURSORS',
            default=(is_pooler_host or is_vercel or True),
        )
        options = dict(config.get('OPTIONS') or {})
        options.setdefault('sslmode', 'require')
        options.setdefault('connect_timeout', 10)
        db_schema = str(env_map.get('DB_SCHEMA', '')).strip()
        if db_schema:
            safe_schema = re.sub(r'[^a-zA-Z0-9_]', '', db_schema)
            if safe_schema:
                existing_opts = str(options.get('options', '')).strip()
                search_opt = f'-c search_path={safe_schema},public'
                options['options'] = f'{existing_opts} {search_opt}'.strip() if existing_opts else search_opt
        config['OPTIONS'] = options

    return config


# Database: Prefer Supabase/PostgreSQL DATABASE_URL when provided; fallback to SQLite
DATABASE_URL = os.environ.get('DATABASE_URL', '').strip()
DATABASES = {
    'default': build_database_config(DATABASE_URL, is_vercel=IS_VERCEL, env=os.environ)
}

AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator', 'OPTIONS': {'min_length': 6}},
]

LANGUAGE_CODE = 'en-us'
TIME_ZONE = 'Asia/Karachi'
USE_I18N = True
USE_TZ = True

STATIC_URL = '/django-static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

X_FRAME_OPTIONS = 'SAMEORIGIN'
