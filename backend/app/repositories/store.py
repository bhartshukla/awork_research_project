import json
import threading
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional
from app.core.exceptions import ForbiddenException, NotFoundException
from app.core.logging import get_logger
from app.integrations.firebase.client import get_firestore_client

logger = get_logger(__name__)

_DEV_STORE_PATH = Path(__file__).resolve().parents[2] / "tmp" / "dev_store.json"
_LOCK = threading.RLock()


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class UserScopedRepository:
    """
    Repository that reads/writes user-scoped documents to Firestore when configured,
    or to a local development JSON store when Firebase Admin is unconfigured.
    Every operation strictly enforces userId ownership.
    """

    def __init__(self, collection_name: str) -> None:
        self.collection_name = collection_name

    def _load_dev_store(self) -> Dict[str, Dict[str, Dict[str, Any]]]:
        if not _DEV_STORE_PATH.exists():
            return {}
        try:
            with _DEV_STORE_PATH.open("r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            return {}

    def _save_dev_store(self, data: Dict[str, Dict[str, Dict[str, Any]]]) -> None:
        _DEV_STORE_PATH.parent.mkdir(parents=True, exist_ok=True)
        with _DEV_STORE_PATH.open("w", encoding="utf-8") as f:
            json.dump(data, f, indent=2, ensure_ascii=False)

    def list_for_user(self, user_id: str) -> List[Dict[str, Any]]:
        db = get_firestore_client()
        if db is not None:
            docs = (
                db.collection(self.collection_name)
                .where("userId", "==", user_id)
                .stream()
            )
            items = [doc.to_dict() for doc in docs if doc.exists]
            items.sort(key=lambda x: x.get("updatedAt", x.get("createdAt", "")), reverse=True)
            return items

        with _LOCK:
            store = self._load_dev_store()
            coll = store.get(self.collection_name, {})
            items = [doc for doc in coll.values() if doc.get("userId") == user_id]
            items.sort(key=lambda x: x.get("updatedAt", x.get("createdAt", "")), reverse=True)
            return items

    def get_for_user(self, doc_id: str, user_id: str) -> Dict[str, Any]:
        db = get_firestore_client()
        if db is not None:
            snap = db.collection(self.collection_name).document(doc_id).get()
            if not snap.exists:
                raise NotFoundException(self.collection_name)
            data = snap.to_dict() or {}
            if data.get("userId") != user_id:
                raise ForbiddenException()
            return data

        with _LOCK:
            store = self._load_dev_store()
            coll = store.get(self.collection_name, {})
            if doc_id not in coll:
                raise NotFoundException(self.collection_name)
            data = coll[doc_id]
            if data.get("userId") != user_id:
                raise ForbiddenException()
            return data

    def create_for_user(
        self, user_id: str, payload: Dict[str, Any], doc_id: Optional[str] = None
    ) -> Dict[str, Any]:
        now = utc_now_iso()
        new_id = doc_id or str(uuid.uuid4())
        record = {
            **payload,
            "id": new_id,
            "userId": user_id,
            "createdAt": now,
            "updatedAt": now,
        }

        db = get_firestore_client()
        if db is not None:
            db.collection(self.collection_name).document(new_id).set(record)
            return record

        with _LOCK:
            store = self._load_dev_store()
            store.setdefault(self.collection_name, {})[new_id] = record
            self._save_dev_store(store)
            return record

    def update_for_user(
        self, doc_id: str, user_id: str, updates: Dict[str, Any]
    ) -> Dict[str, Any]:
        existing = self.get_for_user(doc_id, user_id)
        clean_updates = {k: v for k, v in updates.items() if k not in {"id", "userId", "createdAt"}}
        clean_updates["updatedAt"] = utc_now_iso()
        updated = {**existing, **clean_updates}

        db = get_firestore_client()
        if db is not None:
            db.collection(self.collection_name).document(doc_id).set(updated)
            return updated

        with _LOCK:
            store = self._load_dev_store()
            store.setdefault(self.collection_name, {})[doc_id] = updated
            self._save_dev_store(store)
            return updated

    def delete_all_for_user(self, user_id: str) -> int:
        """Delete every document in this collection owned by user_id."""
        db = get_firestore_client()
        if db is not None:
            docs = list(
                db.collection(self.collection_name)
                .where("userId", "==", user_id)
                .stream()
            )
            deleted = 0
            for doc in docs:
                if doc.exists and (doc.to_dict() or {}).get("userId") == user_id:
                    doc.reference.delete()
                    deleted += 1
            return deleted

        with _LOCK:
            store = self._load_dev_store()
            coll = store.get(self.collection_name, {})
            owned_ids = [
                doc_id
                for doc_id, doc in coll.items()
                if isinstance(doc, dict) and doc.get("userId") == user_id
            ]
            for doc_id in owned_ids:
                coll.pop(doc_id, None)
            if owned_ids:
                self._save_dev_store(store)
            return len(owned_ids)

    def delete_for_user(self, doc_id: str, user_id: str) -> None:
        self.get_for_user(doc_id, user_id)
        db = get_firestore_client()
        if db is not None:
            db.collection(self.collection_name).document(doc_id).delete()
            return

        with _LOCK:
            store = self._load_dev_store()
            coll = store.get(self.collection_name, {})
            coll.pop(doc_id, None)
            self._save_dev_store(store)

