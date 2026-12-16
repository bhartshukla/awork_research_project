from dataclasses import dataclass
from typing import Optional
from fastapi import Depends, Header
from app.core.config import Settings, get_settings
from app.core.exceptions import UnauthorizedException
from app.integrations.firebase.client import verify_firebase_token


@dataclass(frozen=True)
class AuthenticatedUser:
    uid: str
    email: Optional[str] = None
    name: Optional[str] = None
    picture: Optional[str] = None
    is_dev_user: bool = False


async def get_current_user(
    authorization: Optional[str] = Header(default=None),
    settings: Settings = Depends(get_settings),
) -> AuthenticatedUser:
    """
    Authenticate the request using Firebase ID Token in production,
    or a clearly separated local development token when Firebase is unconfigured.
    """
    if not authorization or not authorization.startswith("Bearer "):
        raise UnauthorizedException("Missing or invalid Authorization header")

    token = authorization.split(" ", 1)[1].strip()
    if not token:
        raise UnauthorizedException("Empty authentication token")

    # Local development fallback ONLY when not in production and Firebase is unconfigured
    if token.startswith("dev-local:"):
        if settings.is_production:
            raise UnauthorizedException("Development tokens are forbidden in production")
        if settings.is_firebase_configured:
            raise UnauthorizedException("Firebase is configured; use a valid Firebase ID token")
        parts = token.split(":", 3)
        uid = parts[1].strip() if len(parts) > 1 and parts[1].strip() else "dev-researcher-001"
        email = parts[2].strip() if len(parts) > 2 and parts[2].strip() else "researcher@awork.local"
        name = parts[3].strip() if len(parts) > 3 and parts[3].strip() else "Local Researcher"
        return AuthenticatedUser(
            uid=uid,
            email=email,
            name=name,
            picture=None,
            is_dev_user=True,
        )

    if not settings.is_firebase_configured:
        if settings.is_production:
            raise UnauthorizedException("Authentication service is not configured")
        raise UnauthorizedException("Invalid development token. Sign in with local development mode.")

    try:
        decoded = verify_firebase_token(token)
        if not decoded or not decoded.get("uid"):
            raise UnauthorizedException("Invalid authentication token")
        return AuthenticatedUser(
            uid=decoded["uid"],
            email=decoded.get("email"),
            name=decoded.get("name"),
            picture=decoded.get("picture"),
            is_dev_user=False,
        )
    except UnauthorizedException:
        raise
    except Exception:
        raise UnauthorizedException("Token verification failed or token expired")

