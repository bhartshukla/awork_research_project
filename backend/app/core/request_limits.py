from __future__ import annotations

import time
from collections import OrderedDict

from starlette.responses import JSONResponse
from starlette.types import ASGIApp, Receive, Scope, Send

_PAID_PATHS = ("/api/v1/literature/search", "/api/v1/datasets/search", "/api/v1/papers/", "/api/v1/assistant/", "/api/v1/contact")


class RequestLimits:
    """Bound upstream work and request memory per service process."""

    def __init__(self, app: ASGIApp, *, per_minute: int = 20, parallel: int = 16) -> None:
        self.app = app
        self.per_minute = per_minute
        self.parallel = parallel
        self.requests: OrderedDict[str, tuple[float, int]] = OrderedDict()
        self.in_flight = 0

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        path = scope.get("path", "").rstrip("/")
        protected = scope["type"] == "http" and scope.get("method") in ("GET", "POST") and any(
            path.startswith(target) if target.endswith("/") else path == target for target in _PAID_PATHS
        )
        if not protected:
            await self.app(scope, receive, send)
            return

        request_id = scope.get("state", {}).get("request_id")

        async def reject(status: int, code: str, message: str, retry: str | None = None) -> None:
            response = JSONResponse(
                {"error": {"code": code, "message": message, "requestId": request_id}},
                status_code=status, headers={"Retry-After": retry} if retry else None,
            )
            await response(scope, receive, send)

        if self.in_flight >= self.parallel:
            await reject(503, "search_busy", "The search service is busy. Try again shortly.", "5")
            return
        now = time.monotonic()
        while self.requests and next(iter(self.requests.values()))[0] <= now:
            self.requests.popitem(last=False)
        address = str((scope.get("client") or ("unknown", 0))[0])
        expiry, count = self.requests.get(address, (now + 60, 0))
        if count >= self.per_minute or (address not in self.requests and len(self.requests) >= 8192):
            await reject(429, "search_rate_limited", "Too many search requests. Try again in a minute.", "60")
            return
        self.requests[address] = (expiry, count + 1)
        self.in_flight += 1
        try:
            if scope["method"] == "POST":
                body = bytearray()
                more_body = True
                while more_body:
                    message = await receive()
                    if message.get("type") == "http.disconnect":
                        return
                    chunk = message.get("body", b"")
                    if len(body) + len(chunk) > 32768:
                        await reject(413, "request_too_large", "The request exceeds the 32 KiB limit.")
                        return
                    body.extend(chunk)
                    more_body = message.get("more_body", False)

                original_receive = receive
                replay_pending = True

                async def replay():
                    nonlocal replay_pending
                    if replay_pending:
                        replay_pending = False
                        return {"type": "http.request", "body": bytes(body)}
                    return await original_receive()

                await self.app(scope, replay, send)
            else:
                await self.app(scope, receive, send)
        finally:
            self.in_flight -= 1
