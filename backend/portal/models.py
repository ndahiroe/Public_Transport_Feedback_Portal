from django.db import models
from django.db.models import Q
class Profile(models.Model):
    user_id = models.UUIDField(primary_key=True)
    display_name = models.CharField(max_length=150, blank=True)
    role = models.CharField(max_length=20, choices=[('passenger','Passenger'),('admin','Admin')], default='passenger')
    class Meta:
        db_table = 'profiles'
        managed = False
class Route(models.Model):
    name = models.CharField(max_length=200, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)
    class Meta:
        db_table = 'routes'
        managed = False
    def __str__(self): return self.name
class Feedback(models.Model):
    route = models.ForeignKey(Route, on_delete=models.CASCADE, db_column='route_id', related_name='feedback')
    user_id = models.UUIDField()
    rating = models.PositiveSmallIntegerField()
    comment = models.TextField(blank=True, default='')
    trip_date = models.DateField()
    created_at = models.DateTimeField(auto_now_add=True)
    class Meta:
        db_table = 'feedback'
        managed = False
        constraints = [
            models.UniqueConstraint(fields=['route','user_id','trip_date'], name='one_feedback_per_user_route_day'),
            models.CheckConstraint(condition=Q(rating__gte=1) & Q(rating__lte=5), name='feedback_rating_1_to_5'),
        ]
