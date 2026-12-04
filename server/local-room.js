import { roomEffects } from './world-effects.js';
import { roomPayloadLimit } from '../src/chat-rules.js';
import { WebSocketServer } from 'ws';
import { acceptsRoom, openRoom, roomLimit, roomMessage, roomPlayer } from './room.js';

export function attachRoom(server, now = Date.now) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: roomPayloadLimit });
  const peers = new Map();
  const effects=roomEffects();
  server.on('upgrade', (request,socket,head) => {
    const url = 'http://' + request.headers.host + request.url;
    if (request.url !== '/room' || !acceptsRoom(url,request.headers.upgrade,request.headers.origin)) {
      socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
      return;
    }
    wss.handleUpgrade(request,socket,head,ws => wss.emit('connection',ws));
  });

  function broadcast(sender, message) {
    const text = JSON.stringify(message);
    for (const socket of peers.keys()) {
      if (socket !== sender && socket.readyState === 1 && socket.bufferedAmount < 16384) socket.send(text);
    }
  }

  wss.on('connection', socket => {
    socket.on('error', () => socket.terminate());
    if (peers.size >= roomLimit) {
      socket.close(1013,'Campus room is full');
      return;
    }
    const player = roomPlayer();
    const send=message=>socket.send(JSON.stringify(message));
    openRoom(player,[...peers.values()],send,now());
    effects.snapshot(send,now());
    peers.set(socket,player);
    socket.on('message',(data,binary) => {
      if (roomMessage(binary ? null : data.toString(),player,message => broadcast(socket,message),now(),send,effects) === 'close') {
        socket.close(1008,'Invalid traffic');
      }
    });
    socket.on('close',()=>{
      peers.delete(socket);
      broadcast(socket,['leave',player.id]);
    });
  });
}
