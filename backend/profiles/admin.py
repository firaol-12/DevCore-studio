from django.contrib import admin

from .models import MemberProfile, Skill, SocialLink


class SocialLinkInline(admin.TabularInline):
    model = SocialLink
    extra = 0


@admin.register(MemberProfile)
class MemberProfileAdmin(admin.ModelAdmin):
    list_display = ("full_name", "slug", "title", "is_public", "display_order")
    list_filter = ("is_public",)
    search_fields = ("full_name", "title", "user__email")
    readonly_fields = ("slug", "updated_at")
    inlines = [SocialLinkInline]


admin.site.register(Skill)
