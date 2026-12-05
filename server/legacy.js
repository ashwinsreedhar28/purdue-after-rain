import { roomEffects } from './world-effects.js';
import { imMatches } from './im-matches.js';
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
  constructor(ctx,env){
    super(ctx,env);
    this.sports=imMatches((id,packet)=>{
      for(const socket of this.sockets()){
        if(socket.deserializeAttachment()?.id!==id)continue;
        try{socket.send(JSON.stringify(packet));}catch{socket.close(1011,'Connection lost');}
      }
    });
    ctx.blockConcurrencyWhile(async()=>{
      this.effects=roomEffects(await ctx.storage.get('world-effects'),value=>{
        const expires=Math.min(...[...value.paint,...value.fires].map(record=>record.until));
        ctx.waitUntil(Promise.all([
          ctx.storage.put('world-effects',value),
          Number.isFinite(expires)?ctx.storage.setAlarm(expires):ctx.storage.deleteAlarm(),
        ]));
      });
    });
  }

  alarm(){
    this.effects.expire(Date.now());
  }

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
    const send=message=>socket.send(JSON.stringify(message));
    openRoom(player, others.map(peer => peer.deserializeAttachment()).filter(Boolean),send);
    this.effects.snapshot(send,Date.now());
    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(socket, text) {
    const player = socket.deserializeAttachment();
    if (!player) return;
    if (roomMessage(text, player, message => this.broadcast(socket,message),Date.now(),message => socket.send(JSON.stringify(message)),this.effects,this.sports) === 'close') {
      socket.close(1008,'Invalid traffic');
    } else socket.serializeAttachment(player);
  }

  webSocketClose(socket) {
    const player = socket.deserializeAttachment();
    if (player){
      this.sports.leave(player.id);
      this.broadcast(socket,['leave',player.id]);
    }
    if(socket.readyState===WebSocket.CLOSING)socket.close(1000);
  }
}
