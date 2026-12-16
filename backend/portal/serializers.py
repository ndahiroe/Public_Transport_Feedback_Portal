from rest_framework import serializers
from .models import Route, Feedback
class RouteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Route
        fields = ['id','name','created_at']
        read_only_fields = ['id','created_at']
class FeedbackSerializer(serializers.ModelSerializer):
    route_name = serializers.CharField(source='route.name', read_only=True)
    class Meta:
        model = Feedback
        fields = ['id','route','route_name','user_id','rating','comment','trip_date','created_at']
        read_only_fields = ['id','user_id','created_at','route_name']
    def validate_rating(self, value):
        if value < 1 or value > 5:
            raise serializers.ValidationError('Rating must be between 1 and 5.')
        return value
    def validate(self, attrs):
        request = self.context.get('request')
        if request and request.user and request.user.is_authenticated:
            route = attrs.get('route', getattr(self.instance,'route',None))
            trip_date = attrs.get('trip_date', getattr(self.instance,'trip_date',None))
            qs = Feedback.objects.filter(route=route, user_id=request.user.id, trip_date=trip_date)
            if self.instance: qs = qs.exclude(pk=self.instance.pk)
            if qs.exists():
                raise serializers.ValidationError('You have already submitted feedback for this route on this trip date.')
        return attrs
