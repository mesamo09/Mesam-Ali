from django.contrib import admin
from django.urls import include, path

admin.site.site_header = 'Mesam Enterprises — Django Administration'
admin.site.site_title = 'Mesam Enterprises Admin'
admin.site.index_title = 'Car Accessories Marketplace Management'

urlpatterns = [
    path('django-admin/', admin.site.urls),
    path('api/', include('store.urls')),
]
