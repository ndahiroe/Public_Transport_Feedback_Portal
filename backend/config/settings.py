import os
from pathlib import Path
import dj_database_url
from dotenv import load_dotenv
load_dotenv()
BASE_DIR = Path(__file__).resolve().parent.parent
SECRET_KEY = os.getenv('SECRET_KEY', 'development-only-change-me')
DEBUG = os.getenv('DEBUG', 'False').lower() == 'true'
ALLOWED_HOSTS = [x for x in os.getenv('ALLOWED_HOSTS','localhost,127.0.0.1').split(',') if x]
INSTALLED_APPS = [
 'django.contrib.contenttypes','django.contrib.auth','django.contrib.sessions',
 'rest_framework','corsheaders','portal',
]
MIDDLEWARE = [
 'django.middleware.security.SecurityMiddleware','corsheaders.middleware.CorsMiddleware',
 'django.contrib.sessions.middleware.SessionMiddleware','django.middleware.common.CommonMiddleware',
 'django.middleware.csrf.CsrfViewMiddleware','django.contrib.auth.middleware.AuthenticationMiddleware',
 'django.middleware.clickjacking.XFrameOptionsMiddleware',
]
ROOT_URLCONF = 'config.urls'
TEMPLATES = []
WSGI_APPLICATION = 'config.wsgi.application'
DATABASES = {'default': dj_database_url.config(default=os.getenv('DATABASE_URL','sqlite:///db.sqlite3'), conn_max_age=600, ssl_require=not DEBUG and os.getenv('DATABASE_URL','').startswith('postgres'))}
if DATABASES['default'].get('ENGINE') == 'django.db.backends.postgresql':
    DATABASES['default']['ENGINE'] = 'django.db.backends.postgresql_psycopg2'
LANGUAGE_CODE = 'en-us'
TIME_ZONE = 'Africa/Kigali'
USE_I18N = True
USE_TZ = True
DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'
CORS_ALLOWED_ORIGINS = [o.strip() for o in os.getenv('FRONTEND_ORIGIN','http://localhost:3000').split(',') if o.strip()]
REST_FRAMEWORK = {
 'DEFAULT_AUTHENTICATION_CLASSES': ['portal.authentication.SupabaseAuthentication'],
 'DEFAULT_PERMISSION_CLASSES': ['rest_framework.permissions.IsAuthenticated'],
 'DEFAULT_PAGINATION_CLASS': 'rest_framework.pagination.PageNumberPagination',
 'PAGE_SIZE': 10,
}
SUPABASE_URL = os.getenv('SUPABASE_URL','').rstrip('/')
SUPABASE_ANON_KEY = os.getenv('SUPABASE_ANON_KEY','')
TEST_RUNNER = 'portal.tests.ManagedModelTestRunner'
