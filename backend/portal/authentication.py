import requests
from django.conf import settings
from rest_framework.authentication import BaseAuthentication
from rest_framework.exceptions import AuthenticationFailed
class SupabaseUser:
    def __init__(self, user_id, email='', role='passenger'):
        self.id = user_id
        self.pk = user_id
        self.email = email
        self.role = role
        self.is_authenticated = True
        self.is_anonymous = False
class SupabaseAuthentication(BaseAuthentication):
    def authenticate(self, request):
        header = request.headers.get('Authorization','')
        if not header:
            return None
        if not header.startswith('Bearer '):
            raise AuthenticationFailed('Authorization header must use Bearer token.')
        if not settings.SUPABASE_URL or not settings.SUPABASE_ANON_KEY:
            raise AuthenticationFailed('Supabase is not configured on the server.')
        token = header[7:].strip()
        try:
            response = requests.get(
                settings.SUPABASE_URL + '/auth/v1/user',
                headers={'apikey': settings.SUPABASE_ANON_KEY, 'Authorization': 'Bearer ' + token},
                timeout=8
            )
            if response.status_code != 200:
                raise AuthenticationFailed('Invalid or expired Supabase access token.')
            data = response.json()
            user_id = data.get('id')
            if not user_id:
                raise AuthenticationFailed('Supabase did not return a user ID.')
            from .models import Profile
            try:
                profile = Profile.objects.get(user_id=user_id)
                role = profile.role
            except Profile.DoesNotExist:
                role = 'passenger'
            return (SupabaseUser(user_id, data.get('email',''), role), token)
        except requests.RequestException:
            raise AuthenticationFailed('Could not verify token with Supabase Auth.')
