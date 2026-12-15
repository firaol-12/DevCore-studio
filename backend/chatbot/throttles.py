"""Per-IP throttles for the public chat endpoint (each answer spends free-model quota)."""
from rest_framework.throttling import SimpleRateThrottle


class _ChatIPThrottle(SimpleRateThrottle):
    def get_cache_key(self, request, view):
        return self.cache_format % {"scope": self.scope, "ident": self.get_ident(request)}


class ChatBurstThrottle(_ChatIPThrottle):
    scope = "chat_burst"


class ChatThrottle(_ChatIPThrottle):
    scope = "chat"
