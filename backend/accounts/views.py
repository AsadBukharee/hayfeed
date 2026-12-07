from django.contrib.auth import get_user_model, password_validation
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import permissions, serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenRefreshView

from .emails import send_password_reset
from .serializers import LoginSerializer, PasswordResetSerializer, RegisterSerializer, UserSerializer
from .tokens import user_from_reset_token

User = get_user_model()


def session_payload(user):
    refresh = RefreshToken.for_user(user)
    return {"access": str(refresh.access_token), "refresh": str(refresh), "user": UserSerializer(user).data}


class PublicAuthView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    throttle_scope = "auth"


class RegisterView(PublicAuthView):
    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return Response(session_payload(serializer.save()), status=status.HTTP_201_CREATED)


class LoginView(PublicAuthView):
    def post(self, request):
        serializer = LoginSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        return Response(session_payload(serializer.validated_data["user"]))


class RefreshView(TokenRefreshView):
    throttle_scope = "auth"


class ForgotPasswordView(PublicAuthView):
    def post(self, request):
        email = str(request.data.get("email", "")).strip().lower()
        user = User.objects.filter(email=email, is_active=True).first()
        if user:
            send_password_reset(user)
        # Same answer either way, so the form cannot be used to discover who has an account.
        return Response({"ok": True})


class ResetPasswordView(PublicAuthView):
    def post(self, request):
        serializer = PasswordResetSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = user_from_reset_token(serializer.validated_data["token"])
        if not user:
            raise serializers.ValidationError("This reset link is invalid or has expired. Request a new one.")
        try:
            password_validation.validate_password(serializer.validated_data["password"], user)
        except DjangoValidationError as error:
            raise serializers.ValidationError({"password": list(error.messages)})
        user.set_password(serializer.validated_data["password"])
        user.save(update_fields=["password"])
        return Response(session_payload(user))


class MeView(APIView):
    def get(self, request):
        return Response(UserSerializer(request.user).data)

    def patch(self, request):
        serializer = UserSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)
