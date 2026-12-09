import os
from django.core.asgi import get_asgi_application

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'mesam_backend.settings')

django_asgi_app = get_asgi_application()

from channels.routing import ProtocolTypeRouter, URLRouter
import store.routing

application = ProtocolTypeRouter({
    'http': django_asgi_app,
    'websocket': URLRouter(store.routing.websocket_urlpatterns),
})
