import { acceptsRoom } from './room.js';

export default {
  fetch(request, env) {
    if (new URL(request.url).pathname !== '/room') return env.ASSETS.fetch(request);
    if (!acceptsRoom(request.url,request.headers.get('Upgrade'),request.headers.get('Origin'))) {
      return new Response('The campus room requires a same-origin WebSocket.', { status: 403 });
    }
    return env.ROOM.get(env.ROOM.idFromName('campus')).fetch(request);
  },
};
