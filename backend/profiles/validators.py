"""Upload validation for profile photos."""
from django.conf import settings
from django.core.exceptions import ValidationError
from PIL import Image

ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}
ALLOWED_EXTENSIONS = ["jpg", "jpeg", "png", "webp"]


def validate_profile_photo(upload):
    """Reject files that are too large or are not a real JPEG, PNG or WebP image.

    The content is inspected with Pillow; the client-supplied content type and
    file extension are not trusted.
    """
    max_bytes = settings.PROFILE_PHOTO_MAX_BYTES
    if upload.size > max_bytes:
        raise ValidationError(
            f"Image is too large. The maximum size is {max_bytes // (1024 * 1024) or 1} MB.",
            code="file_too_large",
        )
    try:
        upload.seek(0)
        with Image.open(upload) as image:
            image_format = image.format
            image.verify()
    except Exception:
        raise ValidationError("Upload a valid image.", code="invalid_image")
    finally:
        upload.seek(0)
    if image_format not in ALLOWED_FORMATS:
        raise ValidationError(
            "Unsupported image type. Use JPEG, PNG or WebP.", code="unsupported_type"
        )
