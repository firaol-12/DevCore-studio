from django.contrib import admin

from .models import Project, ProjectImage, Technology


class ProjectImageInline(admin.TabularInline):
    model = ProjectImage
    extra = 0


@admin.register(Project)
class ProjectAdmin(admin.ModelAdmin):
    list_display = ("title", "type", "status", "is_public", "is_featured", "is_archived")
    list_filter = ("type", "status", "is_public", "is_featured", "is_archived")
    search_fields = ("title", "short_description")
    readonly_fields = ("slug", "created_at", "updated_at")
    inlines = [ProjectImageInline]


admin.site.register(Technology)
