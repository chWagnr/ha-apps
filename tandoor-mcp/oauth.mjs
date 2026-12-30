import { getOAuthProtectedResourceMetadataUrl } from '@modelcontextprotocol/sdk/server/auth/router.js';

async function currentUser(url, token) {
  const socket = new WebSocket(url);
  let timer;
  try {
    return await new Promise((resolve, reject) => {
      const fail = () => reject(new Error('Home Assistant authentication unavailable'));
      timer = setTimeout(fail, 5000);
      socket.onclose = socket.onerror = fail;
      socket.onmessage = ({ data }) => {
        try {
          const message = JSON.parse(data);
          if (message.type === 'auth_required') {
            socket.send(JSON.stringify({ type: 'auth', access_token: token }));
          } else if (message.type === 'auth_invalid') {
            resolve(null);
          } else if (message.type === 'auth_ok') {
            socket.send(JSON.stringify({ id: 1, type: 'auth/current_user' }));
          } else if (message.type === 'result' && message.id === 1 && message.success) {
            resolve(message.result);
          } else fail();
        } catch { fail(); }
      };
    });
  } finally {
    clearTimeout(timer);
    socket.close();
  }
}

export function createOAuth(options, check = currentUser) {
  if (options.auth_mode === 'bearer') return null;
  if (options.auth_mode !== 'oauth') throw new Error('Invalid auth_mode.');
  const resource = new URL(options.oauth_resource_url);
  const ha = new URL(options.home_assistant_url || 'http://homeassistant:8123');
  if (resource.protocol !== 'https:' || resource.href !== options.oauth_resource_url ||
      !/^(?:\/[A-Za-z0-9_-]+)*\/mcp$/.test(resource.pathname) || resource.username ||
      resource.password || resource.search || resource.hash || ha.protocol !== 'https:' && ha.origin !== 'http://homeassistant:8123' ||
      ha.href !== ha.origin + '/' || ha.username || ha.password) {
    throw new Error('Use an HTTPS MCP URL and a trusted Home Assistant origin.');
  }
  const subjects = options.oauth_allowed_subjects;
  if (!Array.isArray(subjects) || !subjects.length || subjects.some(id => !/^[a-f0-9]{32}$/.test(id))) {
    throw new Error('Set oauth_allowed_subjects to Home Assistant user IDs.');
  }
  const socketUrl = new URL('/api/websocket', ha);
  socketUrl.protocol = ha.protocol === 'https:' ? 'wss:' : 'ws:';
  const metadataUrl = new URL(getOAuthProtectedResourceMetadataUrl(resource));
  return {
    resource: resource.href,
    metadataPath: metadataUrl.pathname,
    metadata: { resource: resource.href, authorization_servers: [resource.origin + '/api/ha_mcp_tools/oauth'], bearer_methods_supported: ['header'] },
    challenge: 'Bearer resource_metadata="' + metadataUrl.href + '"',
    async accepts(header) {
      const token = /^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/i.exec(header)?.[1];
      if (!token || token.length > 8192) return false;
      const user = await check(socketUrl, token);
      return user?.is_admin === true && subjects.includes(user.id);
    },
  };
}
