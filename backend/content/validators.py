"""Validators and field helpers for the content app."""
import unicodedata
from urllib.parse import urlparse

from django.conf import settings
from django.core.exceptions import ValidationError
from django.utils.html import strip_tags
from rest_framework import serializers

from profiles.validators import validate_profile_photo


def validate_logo(upload):
    """Logo upload check: size limited by LOGO_MAX_BYTES, real JPEG/PNG/WebP only (no SVG)."""
    max_bytes = settings.LOGO_MAX_BYTES
    if upload.size > max_bytes:
        raise ValidationError(
            f"Image is too large. The maximum size is {max_bytes // (1024 * 1024) or 1} MB.",
            code="file_too_large",
        )
    validate_profile_photo(upload)


def validate_http_url(value):
    """Allow only absolute http/https URLs with a host (rejects javascript:, data:, etc.)."""
    if not value:
        return
    parsed = urlparse(value)
    if parsed.scheme not in ("http", "https") or not parsed.netloc:
        raise serializers.ValidationError("Only http and https URLs are allowed.")


def _has_control_chars(text, allow_newlines):
    for ch in text:
        if ch == "\x00":
            return True
        if allow_newlines and ch in "\n\r\t":
            continue
        if unicodedata.category(ch) == "Cc":
            return True
    return False


def has_hidden_control_chars(data, allow_newlines):
    """True if raw input has a control character, checked before CharField trimming.

    DRF trims with str.strip(), which also removes control characters such as \\x0b or \\x1f
    (and newlines/tabs), so they must be checked first. Only plain spaces are ignored at the
    edges, plus tabs and CR/LF when newlines are allowed.
    """
    if not isinstance(data, str):
        return False
    return _has_control_chars(data.strip(" \t\r\n" if allow_newlines else " "), allow_newlines)


class PlainTextField(serializers.CharField):
    """Plain text: trimmed, HTML tags stripped, NUL/control characters rejected.

    Newlines are rejected unless ``allow_newlines=True``.
    """

    def __init__(self, *, allow_newlines=False, **kwargs):
        self.allow_newlines = allow_newlines
        kwargs.setdefault("trim_whitespace", True)
        super().__init__(**kwargs)

    def run_validation(self, data=serializers.empty):
        # Runs before DRF trims/short-circuits blank values, so "\x0b" cannot vanish silently.
        if has_hidden_control_chars(data, self.allow_newlines):
            raise serializers.ValidationError("Control characters are not allowed.")
        return super().run_validation(data)

    def to_internal_value(self, data):
        value = super().to_internal_value(data)
        value = strip_tags(value).strip()
        if _has_control_chars(value, self.allow_newlines):
            raise serializers.ValidationError("Control characters are not allowed.")
        return value


class CtaUrlField(serializers.CharField):
    """http(s) URL, or a site-relative path starting with "/" or "#"."""

    def __init__(self, **kwargs):
        kwargs.setdefault("max_length", 500)
        super().__init__(**kwargs)

    def run_validation(self, data=serializers.empty):
        # Runs before DRF trims/short-circuits blank values, so "\x0b" cannot vanish silently.
        if has_hidden_control_chars(data, False):
            raise serializers.ValidationError("URL must not contain whitespace or control characters.")
        return super().run_validation(data)

    def to_internal_value(self, data):
        value = super().to_internal_value(data)
        if not value:
            return value
        if any(ch.isspace() or unicodedata.category(ch) == "Cc" for ch in value):
            raise serializers.ValidationError("URL must not contain whitespace or control characters.")
        if value.startswith("//") or value.startswith("/\\"):
            raise serializers.ValidationError("Protocol-relative URLs are not allowed.")
        if value.startswith("/") or value.startswith("#"):
            return value
        validate_http_url(value)
        return value


class TechnologyNames(serializers.ListField):
    """List of technology names: trimmed, case-insensitive de-dup (first wins), max 20, 50 chars each."""

    def __init__(self, **kwargs):
        kwargs.setdefault("max_length", 20)
        kwargs.setdefault("child", PlainTextField(max_length=50))
        super().__init__(**kwargs)

    def to_internal_value(self, data):
        names = super().to_internal_value(data)
        seen = set()
        result = []
        for name in names:
            key = name.casefold()
            if key not in seen:
                seen.add(key)
                result.append(name)
        return result
