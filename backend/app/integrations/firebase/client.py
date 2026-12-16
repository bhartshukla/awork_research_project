from pathlib import Path
from typing import Any, Dict, Optional
from app.core.config import get_settings
from app.core.logging import get_logger

logger = get_logger(__name__)

_firebase_app: Any = None
_firestore_client: Any = None
_initialized: bool = False


def init_firebase() -> bool:
    """Initialize Firebase Admin SDK if credentials are available."""
    global _firebase_app, _firestore_client, _initialized
    if _initialized:
        return _firebase_app is not None

    _initialized = True
    settings = get_settings()

    if not settings.is_firebase_configured:
        logger.info("Firebase Admin SDK not configured; running with local development fallback.")
        return False

    try:
        import firebase_admin
        from firebase_admin import credentials, firestore

        if firebase_admin._apps:
            _firebase_app = firebase_admin.get_app()
        elif settings.FIREBASE_SERVICE_ACCOUNT_PATH:
            sa_path = Path(settings.FIREBASE_SERVICE_ACCOUNT_PATH)
            if not sa_path.exists():
                logger.warning("FIREBASE_SERVICE_ACCOUNT_PATH does not exist: %s", sa_path)
                return False
            cred = credentials.Certificate(str(sa_path))
            _firebase_app = firebase_admin.initialize_app(
                cred,
                {"projectId": settings.FIREBASE_PROJECT_ID} if settings.FIREBASE_PROJECT_ID else None,
            )
        else:
            _firebase_app = firebase_admin.initialize_app(
                options={"projectId": settings.FIREBASE_PROJECT_ID}
            )

        _firestore_client = firestore.client(app=_firebase_app)
        logger.info("Firebase Admin SDK initialized successfully.")
        return True
    except Exception as exc:
        logger.error("Failed to initialize Firebase Admin SDK: %s", exc)
        _firebase_app = None
        _firestore_client = None
        return False


def get_firestore_client() -> Optional[Any]:
    if not _initialized:
        init_firebase()
    return _firestore_client


def verify_firebase_token(id_token: str) -> Optional[Dict[str, Any]]:
    """Verify a Firebase ID token using Firebase Admin SDK."""
    if not _initialized:
        init_firebase()
    if _firebase_app is None:
        return None
    from firebase_admin import auth

    return auth.verify_id_token(id_token)

