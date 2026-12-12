from django.contrib.auth import get_user_model
from django.contrib.auth.tokens import PasswordResetTokenGenerator
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode

# Signed, time-limited (PASSWORD_RESET_TIMEOUT) and single-use: the hash includes
# the user's password hash and last_login. Used for password reset and invites.
account_token_generator = PasswordResetTokenGenerator()


def build_uid(user):
    """Return the urlsafe base64 encoding of the user's primary key."""
    return urlsafe_base64_encode(force_bytes(user.pk))


def decode_uid(uid):
    """Return the User for an encoded uid, or None if it is malformed or unknown."""
    User = get_user_model()
    try:
        pk = force_str(urlsafe_base64_decode(uid))
        return User._default_manager.get(pk=pk)
    except (TypeError, ValueError, OverflowError, UnicodeDecodeError, User.DoesNotExist):
        return None
