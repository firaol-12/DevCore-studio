"""Mailer and member operations for the accounts app."""
import logging

from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.mail import send_mail
from django.db import transaction
from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken, OutstandingToken

from .models import Role
from .tokens import account_token_generator, build_uid, decode_uid

logger = logging.getLogger(__name__)

INVITE = "invite"
RESET = "reset"

_EMAIL_TEXT = {
    INVITE: (
        "You have been invited to the platform",
        "You have been invited to join the platform. Set your password using this link:\n\n{link}\n",
    ),
    RESET: (
        "Reset your password",
        "A password reset was requested for your account. Set a new password using this link:\n\n{link}\n"
        "\nIf you did not request this, you can ignore this email.\n",
    ),
}


class MailerError(Exception):
    """Raised when an email could not be sent."""


class InvalidResetTokenError(Exception):
    """Raised when a uid/token pair is malformed, expired, used, or for another user."""


class SelfDeactivationError(Exception):
    """Raised when an admin tries to deactivate their own account."""


def send_set_password_email(user, kind):
    """Email the user a set-password link. `kind` is "invite" or "reset".

    Any failure is raised as the underlying exception from the mail backend.
    """
    if kind not in _EMAIL_TEXT:
        raise ValueError(f"Unknown email kind: {kind!r}")
    base = settings.FRONTEND_BASE_URL.rstrip("/")
    link = f"{base}/reset-password?uid={build_uid(user)}&token={account_token_generator.make_token(user)}"
    subject, body = _EMAIL_TEXT[kind]
    send_mail(
        subject,
        body.format(link=link),
        settings.DEFAULT_FROM_EMAIL,
        [user.email],
        fail_silently=False,
    )


def invite_member(email, full_name, role=Role.MEMBER):
    """Create an inactive user and email an invite link.

    Raises MailerError (and rolls back the user) if the email cannot be sent.
    """
    User = get_user_model()
    with transaction.atomic():
        user = User.objects.create_user(
            email,
            password=None,
            full_name=full_name,
            role=role or Role.MEMBER,
            is_active=False,
        )
        try:
            send_set_password_email(user, INVITE)
        except Exception as exc:  # raising here rolls back the user creation
            logger.exception("Failed to send invite email")
            raise MailerError("Could not send the invite email.") from exc
    return user


def request_password_reset(email):
    """Send a reset email if an active user has this email (case-insensitive).

    Always returns None; mail errors are logged, never raised.
    """
    User = get_user_model()
    user = User.objects.filter(email__iexact=(email or "").strip(), is_active=True).first()
    if user is None:
        return
    try:
        send_set_password_email(user, RESET)
    except Exception:
        logger.exception("Failed to send password reset email to user id=%s", user.pk)


def blacklist_user_tokens(user):
    """Blacklist every outstanding refresh token of the user."""
    for token in OutstandingToken.objects.filter(user=user):
        BlacklistedToken.objects.get_or_create(token=token)


def confirm_password_reset(uid, token, new_password):
    """Validate uid and token, set the password, activate the user, revoke refresh tokens.

    Raises InvalidResetTokenError for a bad uid/token, or
    django.core.exceptions.ValidationError if the password fails the validators.
    """
    user = decode_uid(uid or "")
    if user is None or not account_token_generator.check_token(user, token or ""):
        raise InvalidResetTokenError("Invalid or expired token.")
    validate_password(new_password, user)
    with transaction.atomic():
        user.set_password(new_password)
        user.is_active = True
        user.save(update_fields=["password", "is_active"])
        blacklist_user_tokens(user)
    return user


def deactivate_member(actor, target):
    """Deactivate `target` and revoke its refresh tokens. Idempotent.

    Raises SelfDeactivationError if actor and target are the same user.
    """
    if actor.pk == target.pk:
        raise SelfDeactivationError("You cannot deactivate your own account.")
    with transaction.atomic():
        if target.is_active:
            target.is_active = False
            target.save(update_fields=["is_active"])
        blacklist_user_tokens(target)
    return target
