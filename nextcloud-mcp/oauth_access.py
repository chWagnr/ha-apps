"""Validate MCP bearer tokens with Home Assistant's WebSocket API."""
import asyncio
import json
import re
from urllib.parse import urlsplit

from websockets.asyncio.client import connect
from websockets.exceptions import WebSocketException


async def current_user(url, token):
    async with asyncio.timeout(5), connect(url, proxy=None, close_timeout=1) as socket:
        if json.loads(await socket.recv()).get("type") != "auth_required":
            raise ValueError("Missing Home Assistant authentication challenge")
        await socket.send(json.dumps({"type": "auth", "access_token": token}))
        status = json.loads(await socket.recv()).get("type")
        if status == "auth_invalid":
            return None
        if status != "auth_ok":
            raise ValueError("Unexpected Home Assistant authentication response")
        await socket.send(json.dumps({"id": 1, "type": "auth/current_user"}))
        reply = json.loads(await socket.recv())
        if reply.get("id") != 1 or reply.get("success") is not True:
            raise ValueError("Home Assistant user lookup failed")
        return reply["result"]


class OAuthAccess:
    def __init__(self, options):
        self.resource = options.get("oauth_resource_url", "")
        resource = urlsplit(self.resource)
        ha = urlsplit(options.get("home_assistant_url") or "http://homeassistant:8123")
        for url in (resource, ha):
            if (not url.hostname or url.username or url.password or
                    url.query or url.fragment or url.port == 0 or re.search(r"[\s\\]", url.netloc)):
                raise ValueError("Set HTTPS MCP and Home Assistant URLs.")
        if resource.scheme != "https" or (ha.scheme != "https" and ha.geturl().rstrip("/") != "http://homeassistant:8123"):
            raise ValueError("Use an HTTPS MCP URL and a trusted Home Assistant origin.")
        if ha.path not in ("", "/") or not re.fullmatch(r"(?:/[a-zA-Z0-9_-]+)*/mcp", resource.path):
            raise ValueError("Invalid MCP or Home Assistant path.")
        subjects = options.get("oauth_allowed_subjects")
        if not isinstance(subjects, list) or not subjects or any(
                not isinstance(id_, str) or not re.fullmatch("[a-f0-9]{32}", id_) for id_ in subjects):
            raise ValueError("Set oauth_allowed_subjects to Home Assistant user IDs.")
        self.subjects = set(subjects)
        scheme = "wss" if ha.scheme == "https" else "ws"
        self.socket_url = f"{scheme}://{ha.netloc}/api/websocket"
        origin = f"https://{resource.netloc}"
        self.metadata_path = "/.well-known/oauth-protected-resource" + resource.path
        self.metadata = {"resource": self.resource, "authorization_servers": [origin + "/api/ha_mcp_tools/oauth"], "bearer_methods_supported": ["header"]}
        self.challenge = f'Bearer resource_metadata="{origin}{self.metadata_path}"'

    async def accepts(self, header):
        match = re.fullmatch(r"Bearer ([a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+)", header, re.ASCII | re.IGNORECASE)
        if not match or len(header) > 8192:
            return False
        try:
            user = await current_user(self.socket_url, match[1])
        except (WebSocketException, OSError, KeyError, AttributeError, TypeError) as error:
            raise ValueError("Home Assistant authentication unavailable") from error
        return isinstance(user, dict) and user.get("is_admin") is True and user.get("id") in self.subjects
