import { advanceIm, createImMatch, imBall, imCourts, imShotTiming, imInput, soloImOpponent } from './im-rules.js';

const keys={
  KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0],
  KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1],
};
const gold='#dfb978', mint='#abdfd4', white='#f4efe4';

export function imCourtUi(dialog,online){
  const get=id=>dialog.querySelector('#'+id);
  const canvas=get('im-court');
  const ctx=canvas.getContext('2d');
  const dims={x:50,y:28,w:560,h:328};
  const X=x=>dims.x+x*dims.w,Y=y=>dims.y+y*dims.h;
  const score=get('im-score'), status=get('im-status'), guide=get('im-guide'), replay=get('im-replay');
  const held=new Set(), touches=new Map();
  let sport,mode,state,slot=0,action=false,nextInput=0,joining=false;
  let poses=[];

  function say(element,text){
    if(element.textContent!==text)element.textContent=text;
  }

  function resetControls(){
    held.clear();touches.clear();action=false;
  }

  function updateScore(){
    say(score,state?state.score[slot]+' – '+state.score[1-slot]:'0 – 0');
    replay.hidden=mode!=='solo'||state?.winner==null;
  }

  function beginSolo(){
    slot=0;poses=[];state=createImMatch(sport,Date.now());
    say(status,'You vs. campus NPC');
    updateScore();
  }

  function start(key){
    if(dialog.open)return;
    sport=key;
    mode=online.connected?'online':'solo';
    joining=mode==='online';
    state=null;poses=[];nextInput=0;
    resetControls();
    say(get('im-title'),imCourts[sport].name);
    const tennis=sport==='tennis';
    say(guide,tennis?'Move to the ball. Serve or return when it reaches your side. First to 7 wins.':
      'On offense, time your shot in the gold zone. On defense, get close and press Steal. First to 7 wins.');
    say(get('im-action'),tennis?'Swing':'Shoot');
    dialog.showModal();
    canvas.focus();
    if(mode==='solo')beginSolo();
    else{
      say(status,'Waiting for a player at this court…');
      nextInput=online.now()+300;
    }
    updateScore();
  }

  function receive(packet){
    if(!dialog.open||mode!=='online')return;
    if(packet[0]==='im-state'){
      [,slot,state]=packet;
      updateScore();
    }else if(packet[0]==='im-end'){
      if(state?.winner==null){
        state=null;poses=[];
        say(status,packet[1]);
      }
      mode='ended';
      updateScore();
    }
  }

  function line(x,y,tx,ty,color=white,width=2){
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();
    ctx.moveTo(X(x),Y(y));ctx.lineTo(X(tx),Y(ty));ctx.stroke();
  }
  function dot(x,y,r,color){
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
  }
  function ring(x,y,r,color,width=2){
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();
    ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke();
  }

  function draw(now){
    const tennis=sport==='tennis';
    ctx.fillStyle='#151b25';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle=tennis?'#356b70':'#78543c';
    ctx.fillRect(dims.x,dims.y,dims.w,dims.h);
    ctx.save();
    ctx.beginPath();ctx.rect(dims.x,dims.y,dims.w,dims.h);ctx.clip();
    if(tennis){
      ctx.fillStyle='#2b575d';ctx.fillRect(X(.10),Y(0),dims.w*.8,dims.h);
      ctx.strokeStyle=white;ctx.lineWidth=2;ctx.strokeRect(X(.1),Y(.075),dims.w*.8,dims.h*.85);
      for(const y of [.27,.73])line(.1,y,.9,y);
      line(.5,.27,.5,.73);
      line(.0,.5,1,.5,'#132932',7);line(.0,.49,1,.49,'#e6eadf',2);
      dot(X(0),Y(.5),5,gold);dot(X(1),Y(.5),5,gold);
    }else{
      for(let i=0;i<16;i++){
        ctx.fillStyle=i%2?'#735139':'#7e593f';
        ctx.fillRect(X(i/16),Y(0),dims.w/16,dims.h);
      }
      ctx.strokeStyle=white;ctx.lineWidth=2;
      ctx.strokeRect(X(.04),Y(.085),dims.w*.92,dims.h*.84);
      ctx.strokeRect(X(.37),Y(.085),dims.w*.26,dims.h*.35);
      ring(X(.5),Y(.435),36,white);
      ctx.beginPath();ctx.ellipse(X(.5),Y(.14),dims.w*.33,dims.h*.50,0,0,Math.PI);ctx.stroke();
      line(.44,.11,.56,.11,white,4);
      ring(X(.5),Y(.14),10,'#f69972',3);
    }
    if(state){
      for(const [i,p] of state.players.entries()){
        const pose=poses[i]??={...p};
        pose.x+=(p.x-pose.x)*.28;pose.y+=(p.y-pose.y)*.28;
        const color=i===slot?gold:mint;
        dot(X(pose.x),Y(pose.y)+4,16,'#252830');
        dot(X(pose.x),Y(pose.y),13,color);
        dot(X(pose.x),Y(pose.y)-3,4,'#fff1d7');
        if(tennis){
          line(pose.x+.012,pose.y,pose.x+.035,pose.y+.032,'#e9dece',2.5);
          ring(X(pose.x+.039),Y(pose.y+.039),5,white);
        }
      }
      const ball=imBall(state,now);
      dot(X(ball.x)+9,Y(ball.y)+4,5,'rgba(19,25,26,.50)');
      dot(X(ball.x)+9,Y(ball.y)-(ball.lift??0)*23,6,tennis?'#e8ef9a':'#f4a15d');
    }
    ctx.restore();
    if(!tennis&&state&&state.turn===slot&&!state.flight&&state.winner===null){
      const x=canvas.width/2-93,y=372,w=186;
      ctx.fillStyle='#3f474f';ctx.fillRect(x,y,w,7);
      ctx.fillStyle=gold;ctx.fillRect(x+w*.43,y,w*.20,7);
      ctx.fillStyle=white;ctx.fillRect(x+w*imShotTiming(now)-2,y-3,4,13);
    }
  }

  function frame(){
    if(!dialog.open)return;
    const now=mode==='solo'?Date.now():online.now();
    let dx=0,dy=0;
    for(const key of held){dx+=keys[key][0];dy+=keys[key][1];}
    for(const key of touches.values()){dx+=keys[key][0];dy+=keys[key][1];}
    dx=Math.sign(dx);dy=Math.sign(dy);
    if(mode==='solo'){
      imInput(state,0,dx,dy,action,now);
      soloImOpponent(state,now);
      advanceIm(state,now);
      action=false;
    }else if(mode==='online'&&now>=nextInput){
      const packet=joining?['join',sport]:['input',null,dx,dy,action];
      joining=false;
      if(!online.send(packet))receive(['im-end','Online connection lost']);
      nextInput=now+(state?150:780);
      action=false;
    }
    if(state){
      updateScore();
      const tennis=sport==='tennis';
      if(!tennis)say(get('im-action'),state.turn===slot?'Shoot':'Steal');
      const message=state.winner!==null?(state.winner===slot?'You win':'Opponent wins'):
        tennis?(state.flight?(state.turn===slot?'Return the ball':'Ball in play'):state.turn===slot?'Your serve':'Opponent serves'):
          state.flight?state.event:state.turn===slot?'Your possession':'Defend';
      say(status,message);
    }
    draw(now);
  }

  dialog.addEventListener('keydown',event=>{
    if(event.code==='Space'){
      if(event.target.closest('button'))return;
      event.preventDefault();
      if(!event.repeat)action=true;
    }else if(Object.hasOwn(keys,event.code)){
      event.preventDefault();
      held.add(event.code);
    }
  });
  dialog.addEventListener('keyup',event=>held.delete(event.code));
  for(const button of dialog.querySelectorAll('[data-im-move]')){
    button.addEventListener('pointerdown',event=>{
      event.preventDefault();button.setPointerCapture(event.pointerId);
      touches.set(event.pointerId,button.dataset.imMove);
    });
    for(const type of ['pointerup','pointercancel','lostpointercapture']){
      button.addEventListener(type,event=>touches.delete(event.pointerId));
    }
  }
  get('im-action').addEventListener('click',()=>{action=true;});
  replay.addEventListener('click',beginSolo);
  window.addEventListener('blur',resetControls);
  dialog.addEventListener('close',()=>{
    if(mode==='online')online.send(['leave']);
    resetControls();
    state=null;mode=null;
  });
  return {start,receive,frame};
}
