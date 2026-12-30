# Configuration

1. Install Tandoor MCP from this repository in the Home Assistant app store.
2. Leave `tandoor_token` empty for one-time login. Leave `tandoor_url` at
   `auto` to discover an installed Tandoor app, or enter a manual address.
   Alternatively enter an existing Tandoor API token in `tandoor_token`.
3. In bearer mode, leave `mcp_token` empty to generate a separate MCP token at
   first start, or provide your own random token. For OAuth, follow the
   [OAuth setup guide](https://github.com/chWagnr/ha-apps/blob/main/MCP-OAUTH.md).
4. Save the options, start the app and enable its watchdog if desired.
5. Open the app web UI and sign in with your Tandoor username and password
   once (not needed when `tandoor_token` is set).
6. In bearer mode, reveal the MCP token from the Configuration tab or use
   **Show MCP token** in the web UI. In OAuth mode, sign in from your client.
7. Connect your MCP client to `http://<HA-host>:3737/mcp` on a trusted network,
   or use your HTTPS reverse proxy endpoint. The host port can be changed in
   the app's Network settings.

| Option | Purpose |
| --- | --- |
| `tandoor_url` | `auto` (default) discovers an installed Tandoor app. Alternatively a reachable HTTP(S) origin, for example `http://tandoor-host:8080`. No `/api` suffix, subpath or embedded credentials. Tandoor 2.x required. An empty value also means automatic discovery. |
| `tandoor_addon` | Optional full installed app slug to select a specific Tandoor installation. Used only with automatic discovery. Filled after successful discovery. |
| `tandoor_token` | Optional existing Tandoor API token. When empty, use one-time login in the web UI. A configured token takes precedence over a saved login token. |
| `auth_mode` | `bearer` (default) or `oauth`. See [OAuth setup](https://github.com/chWagnr/ha-apps/blob/main/MCP-OAUTH.md) for Home Assistant and proxy settings. |
| `mcp_token` | In bearer mode, an empty value generates a random 256-bit token on first start. A custom token must use 32–256 letters, digits, `_` or `-`. |
| `access_mode` | `read_only`, `import` (default), or `edit`. Restart after changes. |
| `allowed_origins` | Exact HTTP(S) browser origins, without trailing slash. Empty by default: requests with an Origin header are rejected. Native MCP clients usually omit Origin. |

## Automatic Tandoor connection

At startup, the app reads Supervisor's store inventory, selects the installed
Tandoor app, then reads its internal hostname and container ports. The selected
slug is saved in `tandoor_addon`; future starts skip the store inventory.
Clear that field to select again after replacing Tandoor. It connects
directly over the app network, independent of published host ports, your
external reverse proxy or ingress. Port 80 is preferred, then 8080, then HTTPS
443; an otherwise unambiguous single TCP port is also supported. Unknown port
layouts and host-network installations require a manual `tandoor_url`.

If multiple Tandoor apps are installed, choose one with `tandoor_addon` rather
than guessing. This also supports a detached/local app not listed in the store.
Discovery waits up to 60 seconds for the selected app to enter the started
state; it never starts or modifies Tandoor itself. Restart MCP after installing
or replacing a Tandoor app. The startup API probe is best effort; Tandoor
may take longer to become ready, and subsequent tool requests can retry later.

If Tandoor restricts `ALLOWED_HOSTS`, include its internal hostname in that
list, for example `12345678-tandoor-recipes`. Find the actual name in Supervisor
app details; it normally corresponds to the full slug with underscores replaced
by hyphens. Keep the existing allowed hosts. A rejected hostname can cause HTTP
400 even when the API token is correct. Alternatively use the manual address
that already works for your installation.

Only the address is discovered: authenticate through the web UI or provide a
Tandoor API token. The MCP token is separate. The app uses the Supervisor **default** role
for GET `/store/info` and `/addons/<slug>/info`, with other app options
redacted. It also reads `/addons/self/info` and writes `/addons/self/options`
to populate its own configuration, then verifies persistence.
It needs no manager/admin permissions and reads no Tandoor passwords,
database files or other app secrets. See the
[Supervisor access checks](https://github.com/home-assistant/supervisor/blob/main/supervisor/api/middleware/security.py)
and [app info API](https://developers.home-assistant.io/docs/api/supervisor/endpoints/).

## One-time login

The web UI is available only through Home Assistant Ingress. Its separate port
8099 is not published; requests are accepted only from the Supervisor ingress
proxy. Login is not an MCP tool and is not exposed on port 3737. The form uses
CSRF protection, clears the password field after submission and returns no
credentials. Username and password are sent to the configured Tandoor instance
via POST `/api-token-auth/`; neither is written to options, files or logs.
Use HTTPS for manual connections over untrusted networks; automatic discovery
uses HTTP on the internal app network. Redirects are rejected.

[Tandoor 2.6.15](https://github.com/TandoorRecipes/recipes/blob/2.6.15/cookbook/views/api.py#L2297)
may return an existing valid read/write token or create one. This does not
guarantee a dedicated MCP token or narrower permissions. The endpoint limits
login attempts to 10 per day; the app never automatically retries login.
Once saved, the token is used immediately and after restarts without a password.
The form displays login progress and a success or error message directly below
the button. On success, the connection status confirms a saved Tandoor token.
Login outcomes are logged without usernames, passwords or token values.
App log messages include ISO 8601 UTC timestamps (`Z`) and severity.
After reloading the web UI, a saved-token status confirms persistence; it does
not independently prove that Tandoor still accepts that token.
Before login, the app stays healthy but MCP requests return 503.

The saved token is bound to the resolved Tandoor origin. After changing that
origin, sign in again. For an expired or revoked token, reopen the web UI and
sign in again to replace it. A manually configured token overrides login;
clear `tandoor_token` and restart to switch to the web UI. Replacement is
atomic; failed login or storage leaves the previous working token in place.
Revocation happens in Tandoor and can affect other clients sharing that token.

## Available actions

All modes expose these 15 read tools: `get_version`, `list_recipes`,
`list_recipes_flat`, `search_recipes`, `get_recipe`, `related_recipes`,
`list_meal_plans`, `get_meal_plan`, `list_meal_types`, `list_foods`, `list_units`,
`list_shopping_entries`, `get_shopping_entry`, `list_shopping_list_recipes`,
`get_shopping_list_recipe`. Read resources also expose the week's meal plan,
on-hand foods, active shopping list and meal types.

`import` adds `create_recipe` and `import_recipe_from_url`. The client can
transcribe text or photos into structured recipe steps and ingredients; this
does not require a Tandoor AI provider. URL import uses Tandoor's scraper with
an upstream JSON-LD fallback. Check for duplicates before importing. Recipe
creation can create missing foods, units and keywords as dependencies.

`edit` also enables `update_recipe`, including changes to steps and ingredients.
There are no deletion, administration, token, filesystem-upload, bulk-update,
dynamic tool-enabling or other write tools. The allowlist restricts MCP tools;
it does not change the underlying Tandoor token's permissions. A failed import
may leave partially created dependencies; inspect Tandoor before retrying.

## Client connection

In bearer mode, use Streamable HTTP with an `Authorization: Bearer <mcp_token>` header.
For Codex, a configuration example is:

```toml
[mcp_servers.tandoor]
url = "https://mcp.example.com/mcp"
bearer_token_env_var = "TANDOOR_MCP_BEARER_TOKEN"
```

Set that environment variable in the process running your MCP client. It holds
the MCP token, not the Tandoor API token. Replace an existing stdio connection
with this connection. Reload the client connection after changing it.

The endpoint is stateless: POST JSON-RPC requests to `/mcp`, accepting both
`application/json` and `text/event-stream`. It uses JSON responses and requires
no persistent session. GET and DELETE on `/mcp` return 405; legacy SSE at
`/sse` is not supported. Bodies are limited to 1 MiB and concurrent requests
to 32. `/healthz` is an unauthenticated liveness check, not a Tandoor readiness
or authentication check. Use `get_version` and `list_recipes` to verify access.

## Network and recovery

Port 3737 serves HTTP. For access across untrusted networks, terminate TLS at
your reverse proxy or use a VPN. Forward `/mcp`, preserve the Authorization,
Accept and MCP protocol headers, and allow at least 120 seconds for requests.
Never put either token in a URL. HTTPS to Tandoor uses normal certificate
verification; private CAs and disabling TLS verification are not supported.

Supervisor API access with the default role is enabled for discovery. No Home
Assistant Core API, Docker access, host networking or directory mounts are
required. Manually configured MCP and Tandoor tokens live in app options.
Generated MCP tokens are saved in the `mcp_token` option and survive restarts
and updates. No separate MCP token file is used. The unused pre-release
`/data/mcp-token.json` file is deleted at startup without importing its token.
If saving options fails, startup stops. Clearing `mcp_token` generates a new
key at the next start; update clients accordingly.
Reveal the key in Configuration or with **Show MCP token** in the Ingress UI.
It is never logged or returned via the public MCP endpoint.
A login token lives in `/data/tandoor-token.json` with owner-only permissions
(`0600`) and in process memory. These are not encrypted at rest; Home Assistant
backups containing options or app data must be treated as sensitive. Recipe data stays
in Tandoor and is not duplicated in this app. Requested recipe data reaches
your MCP client's context. Payload/debug logging is disabled.

Use Home Assistant backups for recovery. Rotate the API token in Tandoor and
the bearer token by setting a new `mcp_token` in app options and updating
client settings, then restart the app.
Stopping the app allows up to ten seconds for requests to drain; do not
blindly retry interrupted write requests without checking the resulting recipe.
