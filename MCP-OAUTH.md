# Home Assistant OAuth for MCP

Both apps support browser sign-in through the HA-MCP integration in
`ha_auth` mode. Each app checks the Home Assistant access token on every
MCP request using the WebSocket API and `auth/current_user`. The user must
be an administrator and appear in that app's allowlist.

**The client receives a Home Assistant token.** It also grants access to the
Home Assistant API and any other MCP endpoint that allows the same account.
Only use this mode with trusted clients. Each app uses its configured backend
account and enforces its own permissions.

## App settings

| Option | Value |
| --- | --- |
| `auth_mode` | `oauth` |
| `oauth_resource_url` | Exact HTTPS MCP URL, e.g. `https://mcp.example.com/tandoor/mcp` |
| `home_assistant_url` | Optional HTTPS origin of Home Assistant Core. Defaults to `http://homeassistant:8123` on the private app network. |
| `oauth_allowed_subjects` | List of allowed 32-character Home Assistant user IDs |

Restart the app after changing its configuration. The default `bearer` mode
uses a separate static MCP credential.

## Reverse proxy

Use the same HTTPS origin for the MCP endpoint and HA-MCP OAuth issuer.
Forward `/api/ha_mcp_tools/oauth/*` and
`/.well-known/oauth-authorization-server/api/ha_mcp_tools/oauth` to Home
Assistant Core, preserving the public host and scheme. Make the HA login
page accessible to the browser. The app connects directly to the configured
Home Assistant origin at `/api/websocket`. Use HTTPS for connections outside the private app network.

For example, the following Caddy routes can sit in one HTTPS site block.

```caddyfile
handle /tandoor/mcp {
    rewrite * /mcp
    reverse_proxy ha-host:3737
}
handle /.well-known/oauth-protected-resource/tandoor/mcp {
    reverse_proxy ha-host:3737
}
handle /nextcloud/mcp {
    rewrite * /mcp
    reverse_proxy ha-host:3738
}
handle /.well-known/oauth-protected-resource/nextcloud/mcp {
    reverse_proxy ha-host:3738
}
```

Keep the app ports reachable only on the trusted network. Preserve
`Authorization`, `WWW-Authenticate`, MCP headers and streaming responses.
The advertised resource and discovery URL come from app configuration.

## Verify access

An unauthenticated request should return HTTP 401 with a
`WWW-Authenticate` header pointing to protected-resource metadata.
Check the resource URL and issuer, then sign in and call a read-only tool.
A user outside the app's allowlist should receive HTTP 401.
