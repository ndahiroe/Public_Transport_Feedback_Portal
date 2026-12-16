from django.urls import path
from .views import HealthView, RouteListCreateView, RouteDetailView, FeedbackListCreateView, FeedbackDetailView, RouteRatingAnalyticsView, MeView
urlpatterns = [
 path('health/', HealthView.as_view()),
 path('me/', MeView.as_view()),
 path('routes/', RouteListCreateView.as_view()),
 path('routes/<int:pk>/', RouteDetailView.as_view()),
 path('feedback/', FeedbackListCreateView.as_view()),
 path('feedback/<int:pk>/', FeedbackDetailView.as_view()),
 path('analytics/route-ratings/', RouteRatingAnalyticsView.as_view()),
]
