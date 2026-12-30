import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import test from 'node:test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { createAddonServer } from '../server.mjs';

test('OAuth discovery and Home Assistant access control over the MCP endpoint', async t => {
  const backend = createServer((req, res) => {
    assert.equal(req.headers.authorization, 'Bearer tandoor-api-token');
    res.setHeader('Content-Type', 'application/json');
    res.end(req.url === '/api/server-settings/current/' ? '{"version":"2.6.15"}' :
      '{"count":0,"next":null,"previous":null,"results":[]}');
  }).listen(0, '127.0.0.1');
  await once(backend, 'listening');
  t.after(() => { backend.closeAllConnections(); backend.close(); });
  const issuer = 'https://mcp.example.net/api/ha_mcp_tools/oauth';
  const resource = 'https://mcp.example.net/tandoor/mcp';
  const priorToken = 'a'.repeat(64);
  const subject = 'b'.repeat(32);
  const options = {
    tandoor_url: 'http://127.0.0.1:' + backend.address().port, tandoor_token: 'tandoor-api-token',
    access_mode: 'read_only', allowed_origins: [], mcp_token: priorToken, auth_mode: 'oauth',
    oauth_resource_url: resource, home_assistant_url: 'https://ha.example.net',
    oauth_allowed_subjects: [subject],
  };
  const oauthCheck = async (url, token) => {
    assert.equal(url.href, 'wss://ha.example.net/api/websocket');
    if (token === 'ha.unavailable.token') throw new Error();
    if (token === 'ha.invalid.token') return null;
    return { id: token === 'ha.other.token' ? 'c'.repeat(32) : subject, is_admin: token !== 'ha.user.token' };
  };
  const addon = await createAddonServer(options, { oauthCheck });
  addon.http.listen(0, '127.0.0.1');
  await once(addon.http, 'listening');
  t.after(() => addon.stop());
  const base = `http://127.0.0.1:${addon.http.address().port}`;
  const metadataPath = '/.well-known/oauth-protected-resource/tandoor/mcp';
  const missing = await fetch(base + '/mcp');
  assert.equal(missing.status, 401);
  assert.equal(missing.headers.get('www-authenticate'), `Bearer resource_metadata="https://mcp.example.net${metadataPath}"`);
  const discovery = await (await fetch(base + metadataPath)).json();
  assert.equal(discovery.resource, resource);
  assert.deepEqual(discovery.authorization_servers, [issuer]);
  for (const token of ['ha.invalid.token', 'ha.other.token', 'ha.user.token', priorToken]) {
    const response = await fetch(base + '/mcp', { headers: { Authorization: 'Bearer ' + token } });
    assert.equal(response.status, 401, token);
  }
  assert.equal((await fetch(base + '/mcp', { headers: { Authorization: 'Bearer ha.unavailable.token' } })).status, 503);

  const client = new Client({ name: 'oauth-test', version: '1' });
  t.after(() => client.close());
  await client.connect(new StreamableHTTPClientTransport(new URL(base + '/mcp'), {
    requestInit: { headers: { Authorization: 'Bearer ha.valid.token' } },
  }));
  const list = await client.listTools();
  assert(list.tools.some(tool => tool.name === 'list_recipes'));
  assert(!list.tools.some(tool => tool.name === 'create_recipe'));
  assert.equal(Boolean((await client.callTool({ name: 'list_recipes', arguments: {} })).isError), false);
});
