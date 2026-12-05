import { createImMatch, imCourts, imInput } from '../src/im-rules.js';

export function imMatches(send){
  const queues=new Map(), sessions=new Map();

  function leave(id){
    const session=sessions.get(id);
    if(!session)return;
    if(!session.match){
      queues.delete(session.sport);
      sessions.delete(id);
      return;
    }
    for(const member of session.members){
      sessions.delete(member);
      if(member!==id)send(member,['im-end','Your opponent left']);
    }
  }

  function sync(session){
    for(const [slot,id] of session.members.entries())send(id,['im-state',slot,session.match]);
  }

  function handle(packet,player,now){
    const [,command,sport,dx,dy,action]=packet;
    const id=player.id;
    if(command==='leave'&&packet.length===2){
      leave(id);
      return true;
    }
    if(command==='join'&&packet.length===3&&Object.hasOwn(imCourts,sport)){
      if(sessions.has(id))return true;
      const court=imCourts[sport];
      const p=player.position;
      if(!p||Math.hypot(p[0]-court.x,p[2]-court.z)>29){
        send(id,['im-end','Walk to the court first']);
        return false;
      }
      const queued=queues.get(sport);
      if(queued&&now-queued.last<11000){
        queues.delete(sport);
        const session={match:createImMatch(sport,now),members:[queued.id,id],last:[now,now]};
        for(const member of session.members)sessions.set(member,session);
        sync(session);
      }else{
        if(queued)leave(queued.id);
        const session={sport,id,last:now};
        sessions.set(id,session);
        queues.set(sport,session);
        send(id,['im-wait',sport]);
      }
      return true;
    }
    if(command!=='input'||packet.length!==6||sport!==null||
      !Number.isFinite(dx)||Math.abs(dx)>1||!Number.isFinite(dy)||Math.abs(dy)>1||typeof action!=='boolean')return false;

    const session=sessions.get(id);
    if(!session){
      send(id,['im-end','The match is no longer active']);
      return false;
    }
    if(!session.match){
      session.last=now;
      return true;
    }
    const slot=session.members.indexOf(id);
    if(now-session.last[1-slot]>10000){
      leave(session.members[1-slot]);
      return false;
    }
    session.last[slot]=now;
    imInput(session.match,slot,dx,dy,action,now);
    sync(session);
    return true;
  }

  return {handle,leave};
}
