import { chatLength, chatText } from './chat-rules.js';
import { majorById } from './majors.js';

export function roomChat(nodes,send,resolveName){
  const {log,form,draft,status,join,unmute}=nodes;
  const muted=new Set();
  let connected=false;
  draft.maxLength=chatLength;
  draft.addEventListener('input',()=>{if(connected)status.textContent='';});
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const message=chatText(draft.value);
    if(!connected||!message)return;
    if(send(message))status.textContent='Sending…';
    else status.textContent='Message couldn’t send. Try again.';
  });
  unmute.addEventListener('click',()=>{
    muted.clear();
    unmute.hidden=true;
  });
  function connection(enabled,ready,label){
    connected=ready;
    join.hidden=enabled;
    form.hidden=!ready;
    status.textContent=ready?'':enabled?label:'Join online to chat with players in this room.';
    if(!enabled)log.replaceChildren();
  }
  function append(id,message,majorId,mine){
    const major=majorById(majorId);
    if(!major||!chatText(message)||muted.has(id))return;
    const pin=log.scrollHeight-log.scrollTop-log.clientHeight<48;
    const custom=resolveName?.(id,mine)||'';
    const sender=mine?(custom?'You ('+custom+')':'You'):(custom||'Boiler '+id.slice(0,5));
    const row=document.createElement('li');
    row.dataset.sender=id;
    const byline=document.createElement('strong');
    byline.textContent=sender+' · '+major.name;
    row.append(byline);
    if(!mine){
      const mute=document.createElement('button');
      mute.type='button';
      mute.className='chat-mute';
      mute.textContent='Mute';
      mute.setAttribute('aria-label','Mute '+sender);
      mute.addEventListener('click',()=>{
        muted.add(id);
        for(const item of log.children)if(item.dataset.sender===id)item.hidden=true;
        unmute.hidden=false;
      });
      row.append(mute);
    }
    const body=document.createElement('div');
    body.className='chat-body';
    body.textContent=message;
    row.append(body);
    log.append(row);
    if(log.children.length>40)log.firstElementChild.remove();
    if(pin||mine)log.scrollTop=log.scrollHeight;
    if(mine){
      if(chatText(draft.value)===message)draft.value='';
      status.textContent='';
    }
  }
  return {append,connection,wait(){status.textContent='Give it a moment before sending again.';}};
}
