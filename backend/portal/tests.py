from datetime import date
from unittest.mock import patch
from django.test import TestCase, override_settings
from django.test.runner import DiscoverRunner
from rest_framework.test import APIClient
from .models import Route, Feedback, Profile


class ManagedModelTestRunner(DiscoverRunner):
    """Temporarily mark unmanaged models as managed so the test DB creates their tables."""
    def setup_databases(self, **kwargs):
        from django.apps import apps
        self._unmanaged = [m for m in apps.get_models() if not m._meta.managed]
        for m in self._unmanaged:
            m._meta.managed = True
        return super().setup_databases(**kwargs)

    def teardown_databases(self, old_config, **kwargs):
        for m in self._unmanaged:
            m._meta.managed = False
        super().teardown_databases(old_config, **kwargs)

OPEN_SETTINGS = {
    'DEFAULT_AUTHENTICATION_CLASSES': [],
    'DEFAULT_PERMISSION_CLASSES': ['rest_framework.permissions.AllowAny'],
    'DEFAULT_PAGINATION_CLASS': None,
}

UID1 = 'aaaaaaaa-0000-0000-0000-000000000001'
UID2 = 'aaaaaaaa-0000-0000-0000-000000000002'
UID_ADMIN = 'aaaaaaaa-0000-0000-0000-000000000099'

class MockUser:
    def __init__(self, uid=UID1, role='passenger'):
        self.id = uid
        self.pk = uid
        self.role = role
        self.is_authenticated = True
        self.is_anonymous = False

def mock_auth(uid=UID1, role='passenger'):
    user = MockUser(uid, role)
    return patch('portal.authentication.SupabaseAuthentication.authenticate', return_value=(user, 'token'))


@override_settings(REST_FRAMEWORK=OPEN_SETTINGS)
class HealthTests(TestCase):
    def test_health_is_public(self):
        self.assertEqual(APIClient().get('/api/health/').status_code, 200)


@override_settings(REST_FRAMEWORK=OPEN_SETTINGS)
class RouteTests(TestCase):
    def setUp(self):
        self.route = Route.objects.create(name='Test Route')
        self.client = APIClient()

    def test_list_routes(self):
        self.assertEqual(self.client.get('/api/routes/').status_code, 200)

    def test_route_detail(self):
        self.assertEqual(self.client.get(f'/api/routes/{self.route.pk}/').status_code, 200)

    def test_route_detail_404(self):
        self.assertEqual(self.client.get('/api/routes/99999/').status_code, 404)


@override_settings(REST_FRAMEWORK={**OPEN_SETTINGS, 'DEFAULT_PERMISSION_CLASSES': ['rest_framework.permissions.IsAuthenticated']})
class FeedbackTests(TestCase):
    def setUp(self):
        self.route = Route.objects.create(name='Route A')
        self.client = APIClient()

    def _post(self, data, uid=UID1):
        with mock_auth(uid):
            return self.client.post('/api/feedback/', data, format='json',
                                    HTTP_AUTHORIZATION='Bearer token')

    def test_submit_valid_feedback(self):
        res = self._post({'route': self.route.pk, 'rating': 5, 'comment': 'Great', 'trip_date': '2026-12-15'})
        self.assertEqual(res.status_code, 201)

    def test_rating_below_1_returns_400(self):
        res = self._post({'route': self.route.pk, 'rating': 0, 'comment': '', 'trip_date': '2026-12-16'})
        self.assertEqual(res.status_code, 400)

    def test_rating_above_5_returns_400(self):
        res = self._post({'route': self.route.pk, 'rating': 9, 'comment': 'Bad', 'trip_date': '2026-12-17'})
        self.assertEqual(res.status_code, 400)

    def test_duplicate_feedback_returns_400(self):
        data = {'route': self.route.pk, 'rating': 4, 'comment': '', 'trip_date': '2026-12-18'}
        self._post(data)
        res = self._post(data)
        self.assertEqual(res.status_code, 400)

    def test_missing_route_returns_400(self):
        res = self._post({'route': 99999, 'rating': 3, 'comment': '', 'trip_date': '2026-12-19'})
        self.assertEqual(res.status_code, 400)

    def test_feedback_detail_404(self):
        with mock_auth(UID1):
            res = self.client.get('/api/feedback/99999/', HTTP_AUTHORIZATION='Bearer token')
        self.assertEqual(res.status_code, 404)

    def test_different_users_same_route_date_allowed(self):
        data = {'route': self.route.pk, 'rating': 3, 'comment': '', 'trip_date': '2026-12-20'}
        r1 = self._post(data, uid=UID1)
        r2 = self._post(data, uid=UID2)
        self.assertEqual(r1.status_code, 201)
        self.assertEqual(r2.status_code, 201)


@override_settings(REST_FRAMEWORK={**OPEN_SETTINGS, 'DEFAULT_PERMISSION_CLASSES': ['rest_framework.permissions.IsAuthenticated']})
class AnalyticsTests(TestCase):
    def setUp(self):
        self.route = Route.objects.create(name='Route B')
        Feedback.objects.create(route=self.route, user_id=UID1, rating=4, trip_date=date(2026, 12, 1))
        Feedback.objects.create(route=self.route, user_id=UID2, rating=2, trip_date=date(2026, 12, 1))

    def test_analytics_returns_average(self):
        admin = MockUser(UID_ADMIN, 'admin')
        with patch('portal.authentication.SupabaseAuthentication.authenticate', return_value=(admin, 'token')):
            res = APIClient().get('/api/analytics/route-ratings/', HTTP_AUTHORIZATION='Bearer token')
        self.assertEqual(res.status_code, 200)
        row = next(r for r in res.data if r['id'] == self.route.pk)
        self.assertEqual(float(row['average_rating']), 3.0)
