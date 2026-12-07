from rest_framework import status
from rest_framework.exceptions import APIException
from rest_framework.views import exception_handler as drf_exception_handler


class PaymentRequired(APIException):
    status_code = status.HTTP_402_PAYMENT_REQUIRED
    default_detail = "A paid plan is required for this action."
    default_code = "payment_required"


class Conflict(APIException):
    status_code = status.HTTP_400_BAD_REQUEST
    default_detail = "This action is not possible right now."
    default_code = "invalid"


def _first_message(data):
    """Collapse DRF's nested error shapes into one human-readable sentence."""
    if isinstance(data, str):
        return data
    if isinstance(data, list):
        return _first_message(data[0]) if data else ""
    if isinstance(data, dict):
        if "detail" in data:
            return _first_message(data["detail"])
        for field, value in data.items():
            message = _first_message(value)
            if message:
                if field == "non_field_errors":
                    return message
                return f"{field.replace('_', ' ').capitalize()}: {message}"
    return ""


def exception_handler(exc, context):
    """Every error response carries a top-level `message` the frontend can show as-is."""
    response = drf_exception_handler(exc, context)
    if response is None:
        return None
    payload = response.data if isinstance(response.data, dict) else {"errors": response.data}
    payload = dict(payload)
    payload["message"] = _first_message(response.data) or "Something went wrong."
    response.data = payload
    return response
