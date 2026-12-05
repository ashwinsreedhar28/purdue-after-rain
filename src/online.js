import { crouchFlag, emoteDuration } from './emotes.js';
import { chatText } from './chat-rules.js';
import * as T from 'three';
import { jacketColors } from './people.js';
import { customPerson, decodeProfile, encodeProfile, normalizeProfile, sanitizeName } from './character-customizer.js';
import { scooterModel } from './street-life.js';

const interval = .18;
const beaconGeometry = new T.OctahedronGeometry(.095);
const beaconMaterial = new T.MeshBasicMaterial({color:'#a9ead3'});
const wrap = angle => Math.atan2(Math.sin(angle), Math.cos(angle));

export function onlineCampus(scene, events) {
  const peers = new Map();
  const peerProfiles = new Map();
  let localProfile = normalizeProfile({});
  let socket = null, localId = null, enabled = false, clockCorrection = 0;
  let lastPose = [], sincePose = 0, reconnect = 0, retryDelay = .75;
  let statusText = '';
  const whoseTime = () => Date.now() + clockCorrection;
  function status(text) {
    if (text === statusText) return;
    statusText = text;
    events.status(text);
  }

  function remove(id) {
    peerProfiles.delete(id);
    const peer = peers.get(id);
    if (!peer) return;
    scene.remove(peer.avatar.model,peer.scooter);
    peer.avatar.dispose();
    peer.scooter.geometry.dispose();
    peers.delete(id);
  }

  function applyPeerProfile(id, name, code) {
    const cleanName = sanitizeName(name);
    if (typeof code !== 'string' || !/^[0-9a-z]{16,20}$/.test(code)) return;
    peerProfiles.set(id, { name: cleanName, code });
    const peer = peers.get(id);
    if (peer) peer.avatar.applyProfile(decodeProfile(code, cleanName));
  }

  function sendLocalProfile() {
    if (localId && socket?.readyState === WebSocket.OPEN && socket.bufferedAmount < 4096) {
      socket.send(JSON.stringify(['profile', localProfile.name, encodeProfile(localProfile)]));
    }
  }

  function setPose(id, pose) {
    let peer = peers.get(id);
    const known = peerProfiles.get(id);
    if (!peer) {
      if (peers.size >= 15) return;
      const initial = known ? decodeProfile(known.code, known.name) : { topColor: jacketColors[pose[6]] || '#d4b782' };
      const avatar = customPerson(initial), scooter = scooterModel();
      const beacon = new T.Mesh(beaconGeometry,beaconMaterial);
      beacon.position.set(0,2.14,0);
      avatar.model.add(beacon);
      scene.add(avatar.model,scooter);
      avatar.model.position.set(...pose.slice(0,3));
      avatar.model.rotation.y = pose[3];
      peer = { avatar, scooter, target: new T.Vector3(), heading: 0, mount: -1, distance: 0, speed: 0, impact: 0, crouch:0, emote:0, emoteTime:0 };
      peers.set(id,peer);
    }
    const [x,y,z,heading,speed,mount,coat,emote=0] = pose;
    if((emote&~crouchFlag)!==(peer.emote&~crouchFlag))peer.emoteTime=0;
    peer.emote=emote;
    peer.target.set(x,y,z);
    if (peer.target.distanceToSquared(peer.avatar.model.position) > 35**2) peer.avatar.model.position.copy(peer.target);
    peer.heading = heading;
    peer.speed = speed;
    if (!known) peer.avatar.coat.color.set(jacketColors[coat]);
    if (peer.mount === 1 && mount !== 1) peer.avatar.relaxed();
    peer.mount = mount;
  }

  function presence(){
    const others = peers.size;
    status(others ? 'Online · ' + (others + 1) + ' players' : 'Online · waiting for players');
  }

  function connect() {
    const endpoint = new URL('/room',location.href);
    endpoint.protocol = endpoint.protocol === 'https:' ? 'wss:' : 'ws:';
    const link = new WebSocket(endpoint);
    socket = link;
    status('Joining online…');

    link.onmessage = event => {
      if (socket !== link) return;
      let message;
      try { message = JSON.parse(event.data); } catch { return; }
      if (!Array.isArray(message)) return;
      const [type,id,value,angle,lift,at] = message;
      if (type === 'hello') {
        localId = id;
        clockCorrection = Math.max(-120000,Math.min(120000,angle-Date.now()));
        retryDelay = .75;
        sincePose = 6;
        for (const [peer,pose] of value) setPose(peer,pose);
        sendLocalProfile();
        presence();
      } else if (type === 'profiles' && Array.isArray(id)) {
        for (const entry of id) {
          if (Array.isArray(entry) && entry.length >= 3) applyPeerProfile(entry[0], entry[1], entry[2]);
        }
      } else if (type === 'profile') {
        applyPeerProfile(id, value, angle);
      } else if (type === 'pose') {
        setPose(id,value);
        presence();
      } else if (type === 'leave') {
        remove(id);
        presence();
      } else if (type === 'chat') {
        events.chat(id,value,angle,id===localId);
      } else if (type === 'chat-wait') {
        events.chatWait();
      } else if (['effects','paint-add','paint-remove','paint-own','fire-add'].includes(type)) {
        events.effects(message);
      } else if (type === 'throw') {
        events.toss(value,angle,lift,id,(whoseTime()-at)/1000);
      } else if (type === 'im-state' || type === 'im-wait' || type === 'im-end') {
        events.im(message);
      }
    };

    link.onclose = event => {
      if (socket !== link) return;
      localId = null;
      socket = null;
      events.im(['im-end','Online connection lost']);
      for (const id of peers.keys()) remove(id);
      if (!enabled) return;
      if (event.code === 1013) {
        status('Online room is full · retrying');
        reconnect = 12;
      } else {
        status('Online unavailable · playing solo');
        reconnect = retryDelay;
        retryDelay = Math.min(25,retryDelay * 2);
      }
    };
  }

  function setEnabled(next) {
    if (enabled === next) return;
    enabled = next;
    if (next) {
      retryDelay = .75;
      lastPose = [];
      connect();
    } else {
      const previous = socket;
      socket = null;
      localId = null;
      previous?.close();
      for (const id of peers.keys()) remove(id);
      clockCorrection = 0;
      status('');
    }
  }

  function update(dt, position, rotation, speed, mount, coat, emote) {
    if (!enabled) return;
    if (!socket) {
      reconnect -= dt;
      if (reconnect <= 0) connect();
      return;
    }
    if (!localId) return;
    sincePose += dt;
    const round = value => Math.round(value * 100) / 100;
    if (sincePose >= interval && socket.readyState === WebSocket.OPEN && socket.bufferedAmount < 4096) {
      const pose = [round(position.x),round(position.y),round(position.z),wrap(rotation),round(speed),mount,coat,emote];
      if (sincePose >= 5 || pose.some((n,i) => i === 3 ? Math.abs(wrap(n-lastPose[i])) > .045 : n !== lastPose[i])) {
        const moved = pose.slice(0,3).some((n,i) => n !== lastPose[i]) || pose[5] !== lastPose[5];
        if (moved || sincePose >= .25 || pose[6] !== lastPose[6] || emote !== lastPose[7]) {
          socket.send(JSON.stringify(['pose',...pose]));
          sincePose = 0;
          lastPose = pose;
        }
      }
    }
    for (const peer of peers.values()) {
      const { model } = peer.avatar;
      const visible = model.position.distanceToSquared(position) < 140**2 && peer.mount !== 2;
      const t = Math.min(1,dt * 12);
      model.position.lerp(peer.target,t);
      model.rotation.y += wrap(peer.heading-model.rotation.y) * t;
      peer.impact = Math.max(0,peer.impact-dt);
      model.rotation.z = Math.sin(peer.impact*12)*peer.impact*.4;
      model.visible = visible;
      peer.scooter.visible = visible && peer.mount === 1;
      peer.emoteTime+=dt;
      peer.crouch=T.MathUtils.lerp(peer.crouch,Number(!!(peer.emote&crouchFlag)),Math.min(1,dt*14));
      if (!visible) continue;
      peer.distance += peer.speed * dt;
      if (peer.mount === 1) {
        peer.scooter.position.copy(model.position);
        peer.scooter.rotation.y = model.rotation.y;
        peer.avatar.ride(peer.distance);
        peer.scooter.position.y -= .24;
      } else {
        const action=peer.emote&~crouchFlag;
        peer.avatar.pose(peer.distance,peer.speed>.34,peer.impact>.37,
          peer.crouch,peer.emoteTime<emoteDuration(action)?action:0,peer.emoteTime);
      }
    }
  }

  function toss(origin, heading, lift) {
    if (localId && socket?.readyState === WebSocket.OPEN && socket.bufferedAmount < 4096) {
      socket.send(JSON.stringify(['throw',...origin,heading,lift]));
    }
  }
  function hit(find,sender) {
    for (const [id,peer] of peers) {
      if (id !== sender && peer.avatar.model.visible && find(peer.avatar.model.position)) {
        peer.impact = .68;
        return true;
      }
    }
    return false;
  }
  function chat(draft,major){
    if(!chatText(draft)||!localId||socket?.readyState!==WebSocket.OPEN||socket.bufferedAmount>=4096)return false;
    socket.send(JSON.stringify(['chat',draft,major]));
    return true;
  }
  function sendEffect(packet){
    if(!localId||socket?.readyState!==WebSocket.OPEN||socket.bufferedAmount>=4096)return false;
    socket.send(JSON.stringify(packet));
    return true;
  }
  function sendIm(packet){
    return sendEffect(['im',...packet]);
  }
  function setProfile(next) {
    localProfile = normalizeProfile(next);
    sendLocalProfile();
  }
  const peerName = (id, mine = false) => mine ? localProfile.name : (peerProfiles.get(id)?.name || '');
  const peerEmotes=()=>[...peers.values()].map(peer=>peer.emote);
  function mapPositions(){
    return localId ? Array.from(peers.values(),({target})=>[target.x,target.z]) : [];
  }
  return { setEnabled, setProfile, peerName, update, toss, hit, chat, sendEffect, sendIm, whoseTime, peerEmotes, mapPositions, get connected(){return localId!==null; }, get enabled(){return enabled;}, get count(){return localId ? 1 + peers.size : 0;} };
}
