from django.db.models import Avg, Count
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.exceptions import ValidationError
from .models import Route, Feedback
from .serializers import RouteSerializer, FeedbackSerializer
from .permissions import IsAdminRole

class HealthView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    def get(self, request): return Response({'status':'ok','service':'Public Transport Feedback API'})

class RouteListCreateView(generics.ListCreateAPIView):
    queryset = Route.objects.all().order_by('name')
    serializer_class = RouteSerializer
    def get_permissions(self):
        return [IsAdminRole()] if self.request.method == 'POST' else [permissions.AllowAny()]
    def get_queryset(self):
        qs = super().get_queryset()
        search = self.request.query_params.get('search')
        if search: qs = qs.filter(name__icontains=search)
        ordering = self.request.query_params.get('ordering','name')
        if ordering.lstrip('-') in {'name','id'}: qs = qs.order_by(ordering)
        return qs

class RouteDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Route.objects.all()
    serializer_class = RouteSerializer
    def get_permissions(self):
        return [permissions.AllowAny()] if self.request.method == 'GET' else [IsAdminRole()]

class FeedbackListCreateView(generics.ListCreateAPIView):
    serializer_class = FeedbackSerializer
    def get_queryset(self):
        qs = Feedback.objects.select_related('route').all()
        if self.request.user.role != 'admin':
            qs = qs.filter(user_id=self.request.user.id)
        route_id = self.request.query_params.get('route')
        if route_id: qs = qs.filter(route_id=route_id)
        ordering = self.request.query_params.get('ordering','-trip_date')
        if ordering.lstrip('-') in {'trip_date','rating','created_at'}: qs = qs.order_by(ordering)
        return qs
    def perform_create(self, serializer):
        serializer.save(user_id=self.request.user.id)

class FeedbackDetailView(generics.RetrieveDestroyAPIView):
    serializer_class = FeedbackSerializer
    def get_queryset(self):
        qs = Feedback.objects.select_related('route').all()
        if self.request.user.role != 'admin': qs = qs.filter(user_id=self.request.user.id)
        return qs
    def get_permissions(self):
        return [permissions.IsAuthenticated()]

class MeView(APIView):
    def get(self, request):
        return Response({'role': request.user.role})

class RouteRatingAnalyticsView(APIView):
    permission_classes = [IsAdminRole]
    def get(self, request):
        rows = Route.objects.annotate(average_rating=Avg('feedback__rating'), total_feedback=Count('feedback')).values('id','name','average_rating','total_feedback').order_by('-average_rating')
        return Response(list(rows))
