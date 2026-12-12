from django.urls import path

from ..views.admin import MemberListView, MemberProfileDetailView, MyProfileView

urlpatterns = [
    path("me/profile/", MyProfileView.as_view(), name="admin-my-profile"),
    path("members/", MemberListView.as_view(), name="admin-member-list"),
    path("members/<int:pk>/profile/", MemberProfileDetailView.as_view(), name="admin-member-profile"),
]
