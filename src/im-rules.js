export const imCourts={
  tennis:{name:'IM Tennis',x:-928.6,z:-7.9,arrival:[-928.6,6.0,.05]},
  basketball:{name:'IM Basketball',x:-890.1,z:-53.8,arrival:[-890.1,-42.8,.05]},
};

const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const hoop={x:.5,y:.14};

export function imCourtNearby(x,z){
  return Object.keys(imCourts).find(key=>Math.hypot(x-imCourts[key].x,z-imCourts[key].z)<23);
}

export function createImMatch(sport,now){
  const tennis=sport==='tennis';
  return {
    sport, score:[0,0], turn:0, winner:null, flight:null, last:now, ready:now+600,
    players:[
      {x:tennis ? .5 : .46,y:tennis ? .79 : .65,dx:0,dy:0,inputAt:now,actionAt:-1000},
      {x:tennis ? .5 : .57,y:tennis ? .21 : .39,dx:0,dy:0,inputAt:now,actionAt:-1000},
    ],
    rally:0, shots:0, event:'Match started',
  };
}

export function imBall(match,now){
  const shot=match.flight;
  if(!shot)return match.players[match.turn];
  const t=clamp((now-shot.start)/(shot.end-shot.start),0,1);
  return {x:shot.x+(shot.tx-shot.x)*t,y:shot.y+(shot.ty-shot.y)*t,lift:Math.sin(t*Math.PI)};
}

export function imShotTiming(now){
  return ((now%1250)+1250)%1250/1250;
}

function resetPoint(match,who,now,event){
  match.turn=who;
  match.ready=now+650;
  match.flight=null;
  match.rally=0;
  match.event=event;
}

function point(match,who,amount,now){
  match.score[who]+=amount;
  if(match.score[who]>=7)match.winner=who;
  resetPoint(match,1-who,now,match.winner===null?'Point scored':'Match complete');
}

export function advanceIm(match,now){
  const dt=clamp(now-match.last,0,220)/1000;
  match.last=Math.max(now,match.last);
  if(match.winner!==null)return;
  const tennis=match.sport==='tennis';
  for(const [i,p] of match.players.entries()){
    if(now-p.inputAt>420)continue;
    const speed=(tennis ? .62 : i===match.turn ? .47 : .56)*dt;
    const scale=Math.max(1,Math.hypot(p.dx,p.dy));
    p.x=clamp(p.x+p.dx/scale*speed,.07,.93);
    p.y=clamp(p.y+p.dy/scale*speed,tennis ? (i===0 ? .54 : .07) : .22,tennis&&i===1 ? .46 : .93);
  }
  const shot=match.flight;
  if(!shot)return;
  if(tennis&&now>shot.end+175)point(match,shot.hitter,1,now);
  if(!tennis&&now>=shot.end){
    if(shot.made)point(match,shot.hitter,shot.points,now);
    else resetPoint(match,1-shot.hitter,now,'Missed shot');
  }
}

export function imInput(match,slot,dx,dy,action,now){
  advanceIm(match,now);
  if(match.winner!==null)return;
  const p=match.players[slot],other=match.players[1-slot];
  p.dx=dx;p.dy=dy;p.inputAt=now;
  if(!action||now<match.ready||now-p.actionAt<325)return;
  p.actionAt=now;
  if(match.sport==='tennis'){
    const flight=match.flight;
    if(flight){
      if(flight.hitter===slot||flight.end-now>340||distance(p,imBall(match,now))>.20)return;
    }else if(slot!==match.turn)return;

    const aim=clamp(Math.abs(dx)>.2 ? .5+dx*.30 : .51+(other.x<.5 ? .14 : -.14),.16,.84);
    match.flight={x:p.x,y:p.y,tx:aim,ty:slot===0 ? .22 : .78,start:now,end:now+Math.max(690,1110-match.rally*39),hitter:slot};
    match.rally++;
    match.turn=1-slot;
    match.event=flight?'Return':'Serve';
  }else if(!match.flight){
    if(slot!==match.turn){
      if(distance(p,other)<.13)resetPoint(match,slot,now,'Steal');
      return;
    }
    const range=distance(p,hoop);
    const timing=Math.abs(imShotTiming(now)-.53);
    const contested=distance(p,other)<.15;
    const window=(range<.29 ? .30 : range<.49 ? .23 : .14)-(contested ? .075 : 0);
    match.flight={x:p.x,y:p.y,tx:hoop.x,ty:hoop.y,start:now,end:now+620,hitter:slot,
      made:timing<window,points:range>.47?2:1};
    match.shots++;
    match.event=contested?'Contested shot':'Shot';
  }
}

export function soloImOpponent(match,now){
  const opponent=match.players[1],player=match.players[0];
  let x,y,act=false;
  if(match.sport==='tennis'){
    const shot=match.flight;
    x=shot?.hitter===0?shot.tx:.5;
    y=shot?.hitter===0?shot.ty:.22;
    act=shot?shot.hitter===0&&shot.end-now<190&&match.rally%5!==4:match.turn===1;
  }else if(match.turn===1){
    x=.58;y=.32;
    act=distance(opponent,{x,y})<.10&&Math.abs(imShotTiming(now)-.59)<.11;
  }else{
    x=player.x;y=player.y-.085;
    act=(Math.floor(now/1100)%4===0)&&distance(opponent,player)<.11;
  }
  imInput(match,1,clamp((x-opponent.x)*5,-.78,.78),clamp((y-opponent.y)*5,-.78,.78),act,now);
}
