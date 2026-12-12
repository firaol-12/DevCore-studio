"""Throttles for the accounts app."""
from rest_framework.throttling import ScopedRateThrottle


class PasswordResetThrottle(ScopedRateThrottle):
    """Limits password reset requests per client IP using the `password_reset` rate."""

    scope = "password_reset"

    def allow_request(self, request, view):
        # ScopedRateThrottle reads the scope from the view; pin it to this class.
        self.scope = "password_reset"
        self.rate = self.get_rate()
        self.num_requests, self.duration = self.parse_rate(self.rate)
        return super(ScopedRateThrottle, self).allow_request(request, view)

    def get_cache_key(self, request, view):
        ident = self.get_ident(request)
        return self.cache_format % {"scope": self.scope, "ident": ident}
