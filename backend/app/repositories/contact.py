"""Persistence for public contact messages.

Uses Firestore when configured, otherwise the same local development JSON store
used by the rest of the repository layer.
"""

from __future__ import annotations

import uuid
from typing import Any, Dict

from app.core.logging import get_logger
from app.integrations.firebase.client import get_firestore_client
from app.repositories import store as store_module

logger = get_logger(__name__)


class ContactRepository:
    collection_name = "contact_messages"

    def _load_dev_store(self) -> Dict[str, Dict[str, Any]]:
        path = store_module._DEV_STORE_PATH
        if not path.exists():
            return {}
        try:
            import json

            with path.open("r", encoding="utf-8") as handle:
                data = json.load(handle)
            return data if isinstance(data, dict) else {}
        except Exception:
            return {}

    def _save_dev_store(self, data: Dict[str, Dict[str, Any]]) -> None:
        import json

        path = store_module._DEV_STORE_PATH
        path.parent.mkdir(parents=True, exist_ok=True)
        with path.open("w", encoding="utf-8") as handle:
            json.dump(data, handle, indent=2, ensure_ascii=False)

    def create(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        record = {
            **payload,
            "id": str(uuid.uuid4()),
            "status": "received",
            "createdAt": store_module.utc_now_iso(),
        }
        db = get_firestore_client()
        if db is not None:
            db.collection(self.collection_name).document(record["id"]).set(record)
            return record
        with store_module._LOCK:
            store = self._load_dev_store()
            store.setdefault(self.collection_name, {})[record["id"]] = record
            self._save_dev_store(store)
        return record
