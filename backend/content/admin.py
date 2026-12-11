from django.contrib import admin

from .models import (
    AboutSection,
    ContactMessage,
    HeroSection,
    Service,
    SiteSettings,
    TeamSectionIntro,
)


class SingletonAdmin(admin.ModelAdmin):
    list_display = ("__str__", "revision", "updated_at", "published_at")
    readonly_fields = ("revision", "updated_at", "published_at")

    def has_add_permission(self, request):
        return not self.model.objects.exists()

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(SiteSettings)
class SiteSettingsAdmin(SingletonAdmin):
    pass


@admin.register(HeroSection)
class HeroSectionAdmin(SingletonAdmin):
    pass


@admin.register(AboutSection)
class AboutSectionAdmin(SingletonAdmin):
    pass


@admin.register(TeamSectionIntro)
class TeamSectionIntroAdmin(SingletonAdmin):
    pass


@admin.register(Service)
class ServiceAdmin(admin.ModelAdmin):
    list_display = ("id", "revision", "updated_at", "published_at")
    readonly_fields = ("revision", "updated_at", "published_at", "created_at")


@admin.register(ContactMessage)
class ContactMessageAdmin(admin.ModelAdmin):
    list_display = ("name", "email", "subject", "is_read", "notification_status", "created_at")
    list_filter = ("is_read", "notification_status")
    search_fields = ("name", "email", "subject")
    readonly_fields = ("ip_address",)

    def has_add_permission(self, request):
        return False
