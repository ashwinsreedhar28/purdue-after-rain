import { emoteFlags } from '../src/emotes.js';
import { chatInterval, chatText, roomPayloadLimit } from '../src/chat-rules.js';
import { majorById } from '../src/majors.js';
import { campusWeather } from '../src/climate.js';

export const roomLimit = 16;

export function acceptsRoom(requestUrl, upgrade, origin) {
  return upgrade?.toLowerCase() === 'websocket' && origin === new URL(requestUrl).origin;
}

export function roomPlayer() {
  return { id: crypto.randomUUID(), position: null, profile: null, poseAt: 0, profileAt: 0, throwAt: 0, chatAt: null, windowAt: 0, requests: 0 };
}

function cleanProfileName(raw) {
  if (typeof raw !== 'string') return null;
  return raw.replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20);
}

function limited(value, min, max) {
  return Number.isFinite(value) && value >= min && value <= max;
}

export function openRoom(player, others, send, now = Date.now()) {
  send(['hello', player.id, others.filter(peer => peer.position).map(peer => [peer.id,peer.position]), now]);
  const profiles = others.filter(peer => peer.profile).map(peer => [peer.id, ...peer.profile]);
  if (profiles.length) send(['profiles', profiles]);
}

export function roomMessage(text, player, broadcast, now = Date.now(), send = ()=>{}, effects = null, sports = null) {
  if (now - player.windowAt >= 1000) {
    player.windowAt = now;
    player.requests = 0;
  }
  if (++player.requests > 18 || typeof text !== 'string' || text.length > roomPayloadLimit) return 'close';
  let message;
  try { message = JSON.parse(text); } catch { return false; }
  if (!Array.isArray(message)) return false;
  if (message[0] === 'im') return sports?.handle(message,player,now)??false;
  if (message[0] === 'pose' && (message.length === 8 || message.length === 9) && now - player.poseAt >= 142) {
    const [,x,y,z,heading,speed,mount,coat,emote=0] = message;
    if (!limited(x,-3600,1900) || !limited(z,-1400,2600) || !limited(y,-150,600) ||
        !limited(heading,-Math.PI,Math.PI) || !limited(speed,0,80) ||
        ![0,1,2].includes(mount) || ![0,1,2].includes(coat) || !emoteFlags.includes(emote)) return false;
    player.poseAt = now;
    player.position = [x,y,z,heading,speed,mount,coat,mount===0?emote:0];
    broadcast(['pose',player.id,player.position]);
    return true;
  }
  if (message[0] === 'chat' && message.length === 3) {
    const [,draft,major]=message;
    const content=chatText(draft);
    if(!content||typeof major!=='string'||!majorById(major))return false;
    if(player.chatAt!=null&&now-player.chatAt<chatInterval){
      send(['chat-wait']);
      return false;
    }
    player.chatAt=now;
    const event=['chat',player.id,content,major];
    send(event);
    broadcast(event);
    return true;
  }
  if (message[0] === 'throw' && message.length === 6 && player.position && now - player.throwAt >= 475 &&
      campusWeather(now).kind === 'snow') {
    const [,x,y,z,heading,lift] = message;
    const [px,py,pz,,,mount] = player.position;
    if (mount === 2 || ![x,y,z].every(Number.isFinite) || Math.hypot(x-px,z-pz) > 5 ||
        !limited(y-py,.4,3.5) || !limited(heading,-Math.PI,Math.PI) || !limited(lift,-.45,.86)) return false;
    player.throwAt = now;
    broadcast(['throw',player.id,[x,y,z],heading,lift,now]);
    return true;
  }
  if (message[0] === 'profile' && message.length === 3 && now - (player.profileAt || 0) >= 180) {
    const cleanName = cleanProfileName(message[1]);
    const code = message[2];
    if (cleanName === null || typeof code !== 'string' || !/^[0-9a-z]{16,20}$/.test(code)) return false;
    player.profileAt = now;
    player.profile = [cleanName, code];
    broadcast(['profile', player.id, cleanName, code]);
    return true;
  }
  return effects?.handle(message,player,send,broadcast,now)??false;
}
