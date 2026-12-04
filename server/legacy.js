import { DurableObject } from 'cloudflare:workers';
import campus from './worker.js';
import { openRoom, roomLimit, roomMessage, roomPlayer } from './room.js';

export default {
  fetch(request,env) {
    const url=new URL(request.url);
    if (url.hostname === env.LEGACY_HOST && url.pathname !== '/room' && ['GET','HEAD'].includes(request.method)) {
      const destination=new URL(env.CANONICAL_ORIGIN);
      destination.pathname=url.pathname;
      destination.search=url.search;
      return new Response(null,{
        status:302,
        headers:{Location:destination.href,'Cache-Control':'no-store'},
      });
    }
    return campus.fetch(request,env);
  },
};

export class CampusRoom extends DurableObject {
  sockets() {
    return this.ctx.getWebSockets().filter(socket => socket.readyState === 1);
  }

  broadcast(sender, message) {
    const text = JSON.stringify(message);
    for (const socket of this.sockets()) {
      if (socket !== sender) {
        try { socket.send(text); } catch { socket.close(1011, 'Connection lost'); }
      }
    }
  }

  fetch() {
    const others = this.sockets();
    const [client, socket] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(socket);
    if (others.length >= roomLimit) {
      socket.close(1013, 'Campus room is full');
      return new Response(null, { status: 101, webSocket: client });
    }
    const player = roomPlayer();
    socket.serializeAttachment(player);
    openRoom(player, others.map(peer => peer.deserializeAttachment()).filter(Boolean),
      message => socket.send(JSON.stringify(message)));
    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(socket, text) {
    const player = socket.deserializeAttachment();
    if (!player) return;
    if (roomMessage(text, player, message => this.broadcast(socket,message),Date.now(),message => socket.send(JSON.stringify(message))) === 'close') {
      socket.close(1008,'Invalid traffic');
    } else socket.serializeAttachment(player);
  }

  webSocketClose(socket, code, reason) {
    const player = socket.deserializeAttachment();
    if (player) this.broadcast(socket,['leave',player.id]);
    socket.close(code === 1006 ? 1000 : code, reason);
  }
}
