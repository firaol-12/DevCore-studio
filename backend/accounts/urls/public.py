from django.urls import path

from ..views.public import HealthView

urlpatterns = [
    path("health/", HealthView.as_view(), name="public-health"),
]
