"""Per-IP throttles for the public contact endpoint."""
from rest_framework.throttling import SimpleRateThrottle


class _ContactIPThrottle(SimpleRateThrottle):
    def get_cache_key(self, request, view):
        return self.cache_format % {"scope": self.scope, "ident": self.get_ident(request)}


class ContactBurstThrottle(_ContactIPThrottle):
    scope = "contact_burst"


class ContactThrottle(_ContactIPThrottle):
    scope = "contact"
