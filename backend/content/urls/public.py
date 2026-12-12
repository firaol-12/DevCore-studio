from django.urls import path

from ..views.public import ContactView, PublicHomeView

urlpatterns = [
    path("home/", PublicHomeView.as_view(), name="public-home"),
    path("contact/", ContactView.as_view(), name="public-contact"),
]
