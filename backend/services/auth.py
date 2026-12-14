"""Protects the endpoints that change data (uploads, reverts, settings).

* If RENEWEDGE_ADMIN_TOKEN is set, those requests must send it in the `X-Admin-Token` header.
* If it is not set, changes are only accepted from the same machine (localhost), so a fresh
  local install keeps working without setup while a server reachable by others stays read-only.

Behind a reverse proxy every request looks like it comes from localhost, so always set the token
when the app is deployed.
"""
import hmac
import logging
import os

from fastapi import Header, HTTPException, Request

log = logging.getLogger("renewedge")
LOCAL_HOSTS = {"127.0.0.1", "::1", "localhost"}


def admin_token() -> str:
    return os.getenv("RENEWEDGE_ADMIN_TOKEN", "").strip()


def token_required() -> bool:
    return bool(admin_token())


def require_admin(request: Request, x_admin_token: str | None = Header(None)) -> None:
    token = admin_token()
    if token:
        if x_admin_token and hmac.compare_digest(x_admin_token.encode(), token.encode()):
            return
        raise HTTPException(401, "Admin token required to change data. Enter it in the Data Center.")
    host = request.client.host if request.client else ""
    if host in LOCAL_HOSTS:
        return
    raise HTTPException(403, "Changing data is disabled on this server. Set RENEWEDGE_ADMIN_TOKEN on the server to enable it.")
