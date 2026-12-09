from django.urls import re_path
from . import consumers

websocket_urlpatterns = [
    re_path(r'^ws/tracking/order/(?P<order_id>[^/]+)/?$', consumers.OrderTrackingConsumer.as_asgi()),
    re_path(r'^ws/rider/delivery/(?P<assignment_id>[^/]+)/?$', consumers.RiderGPSConsumer.as_asgi()),
]
