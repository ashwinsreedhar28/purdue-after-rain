import {
  fireBowls, fireLifetime, isOwnerKey, paintLifetime, paintLimit, paintOwnerLimit, validMark,
} from '../src/world-effects-rules.js';

export function roomEffects(initial={},save=()=>{}){
  let paint=initial.paint??[];
  let fires=initial.fires??[];
  const envelope=({id,point,normal,ink,until})=>({id,point,normal,ink,until});
  function prune(now){
    paint=paint.filter(mark=>mark.until>now);
    fires=fires.filter(fire=>fire.until>now);
  }
  function snapshot(send,now){
    prune(now);
    send(['effects',paint.map(envelope),fires]);
  }
  function handle(message,player,send,broadcast,now){
    const [type,key,...contents]=message;
    if(!['paint','clear-paint','ignite'].includes(type))return false;
    prune(now);
    const emit=packet=>{send(packet);broadcast(packet);};
    if(type==='clear-paint'){
      if(message.length!==2||!isOwnerKey(key))return false;
      const ids=paint.filter(mark=>mark.owner===key).map(mark=>mark.id);
      if(!ids.length)return true;
      paint=paint.filter(mark=>mark.owner!==key);
      save({paint,fires});
      emit(['paint-remove',ids]);
      return true;
    }
    if(!player.position||player.position[5]!==0)return false;
    const [px,py,pz]=player.position;
    if(type==='paint'){
      const [point,normal,ink]=contents;
      if(message.length!==5||!isOwnerKey(key)||!validMark(point,normal,ink))return false;
      if(Math.hypot(point[0]-px,point[1]-py,point[2]-pz)>8)return false;
      if(player.paintAt!=null&&now-player.paintAt<1500)return false;
      player.paintAt=now;
      const record={id:crypto.randomUUID(),owner:key,point,normal,ink,until:now+paintLifetime};
      const mine=paint.filter(mark=>mark.owner===key);
      const obsolete=mine.length>=paintOwnerLimit?mine[0]:paint.length>=paintLimit?paint[0]:null;
      if(obsolete){
        paint=paint.filter(mark=>mark.id!==obsolete.id);
        emit(['paint-remove',[obsolete.id]]);
      }
      paint.push(record);
      save({paint,fires});
      emit(['paint-add',envelope(record)]);
      send(['paint-own',record.id]);
      return true;
    }
    const bowl=fireBowls.find(item=>item.id===key);
    if(message.length!==2||!bowl||py<-16||Math.hypot(px-bowl.x,pz-bowl.z)>4.5||fires.some(fire=>fire.id===key))return false;
    const record={id:key,until:now+fireLifetime};
    fires.push(record);
    save({paint,fires});
    emit(['fire-add',record]);
    return true;
  }
  function expire(now){
    prune(now);
    save({paint,fires});
  }
  return {snapshot,handle,expire};
}
