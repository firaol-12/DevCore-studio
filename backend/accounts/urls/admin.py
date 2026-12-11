from django.urls import path

from ..views.admin import DeactivateMemberView, InviteMemberView

urlpatterns = [
    path("members/invite/", InviteMemberView.as_view(), name="admin-member-invite"),
    path("members/<int:pk>/deactivate/", DeactivateMemberView.as_view(), name="admin-member-deactivate"),
]
