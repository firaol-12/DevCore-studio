"""Error handling: DRF exception handler and JSON 404/500 handlers."""
from django.http import JsonResponse
from rest_framework.views import exception_handler


def api_exception_handler(exc, context):
    """Delegate to DRF's default handler."""
    return exception_handler(exc, context)


def handler404(request, exception=None):
    return JsonResponse({"detail": "Not found."}, status=404)


def handler500(request):
    return JsonResponse({"detail": "Internal server error."}, status=500)
