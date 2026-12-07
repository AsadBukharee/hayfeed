import logging

from django.conf import settings
from django.core.mail import send_mail

from .tokens import make_reset_token

logger = logging.getLogger(__name__)


def _send(subject, body, to):
    try:
        send_mail(subject, body, settings.DEFAULT_FROM_EMAIL, [to], fail_silently=False)
        return True
    except Exception:  # an SMTP outage must not turn into a 500 for the visitor
        logger.exception("Could not send email to %s", to)
        return False


def send_password_reset(user):
    link = f"{settings.FRONTEND_URL}/reset-password?token={make_reset_token(user)}"
    return _send(
        "Reset your hayfeed.pk password",
        f"Assalam o Alaikum,\n\nUse this link to choose a new password:\n{link}\n\n"
        "If you did not ask for this, you can ignore this email.\n\n— hayfeed.pk",
        user.email,
    )


def send_invite(user, invited_by):
    link = f"{settings.FRONTEND_URL}/reset-password?token={make_reset_token(user)}"
    return _send(
        "You have been invited to hayfeed.pk",
        f"Assalam o Alaikum,\n\n{invited_by.full_name or invited_by.email} invited you to hayfeed.pk.\n"
        f"Set your password to activate your account:\n{link}\n\n— hayfeed.pk",
        user.email,
    )
