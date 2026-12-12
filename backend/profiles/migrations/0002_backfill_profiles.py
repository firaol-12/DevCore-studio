from django.conf import settings
from django.db import migrations
from django.utils.text import slugify


def create_missing_profiles(apps, schema_editor):
    app_label, model_name = settings.AUTH_USER_MODEL.split(".")
    User = apps.get_model(app_label, model_name)
    MemberProfile = apps.get_model("profiles", "MemberProfile")
    taken = set(MemberProfile.objects.values_list("slug", flat=True))
    for user in User.objects.filter(profile__isnull=True).order_by("id"):
        base = slugify(user.full_name)[:150] or "member"
        slug, n = base, 2
        while slug in taken:
            slug = f"{base}-{n}"
            n += 1
        taken.add(slug)
        MemberProfile.objects.create(user=user, full_name=user.full_name, slug=slug)


class Migration(migrations.Migration):
    dependencies = [("profiles", "0001_initial")]

    operations = [migrations.RunPython(create_missing_profiles, migrations.RunPython.noop)]
