export const chatLength=160;
export const chatInterval=1400;
export const roomPayloadLimit=1200;

export function chatText(text){
  if(typeof text!=='string'||text.length>chatLength)return '';
  return text.replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]/gu,' ').trim();
}
