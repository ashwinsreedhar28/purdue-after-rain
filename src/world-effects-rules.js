import { campusDayMilliseconds } from './climate.js';

export const paintLifetime=campusDayMilliseconds;
export const fireLifetime=2*60*1000;
export const paintLimit=40;
export const paintOwnerLimit=8;
export const paintSize=1.85;
export const fireRadius=2.05;
export const indoorPaintPoint=([x,y,z])=>
  y<-27&&x>=98&&x<=123&&z>=516&&z<=540||
  y<-30&&x>=547&&x<=561&&z>=502&&z<=516;
export const palette=['#f5efe3','#171923','#e3404a','#ff8d3d','#ffe06a','#37be8f','#4da2fc','#a15bef'];
export const fireBowls=[
  {id:'engineering',x:-17,z:27},
  {id:'state',x:327,z:493},
  {id:'johnston',x:510,z:748},
];
export const isOwnerKey=key=>typeof key==='string'&&/^[0-9a-f-]{36}$/.test(key);

export function paintStrokes(ink){
  if(typeof ink!=='string'||!ink.length||ink.length>960)return null;
  const pieces=ink.split('.');
  if(pieces.length>28)return null;
  const strokes=[];
  let points=0;
  for(const stroke of pieces){
    if(!/^[0-7][0-2][A-Za-z0-9+/]+={0,2}$/.test(stroke))return null;
    let data;
    try{data=atob(stroke.slice(2));}catch{return null;}
    points+=data.length/2;
    if(!data.length||data.length%2||points>300)return null;
    strokes.push({color:Number(stroke[0]),size:Number(stroke[1]),data});
  }
  return strokes;
}

export function validMark(point,normal,ink){
  return Array.isArray(point)&&point.length===3&&Array.isArray(normal)&&normal.length===3&&
    [...point,...normal].every(Number.isFinite)&&point[0]>=-1500&&point[0]<=1800&&
    point[1]>=-50&&point[1]<=110&&point[2]>=-1250&&point[2]<=1650&&
    Math.abs(Math.hypot(...normal)-1)<.04&&paintStrokes(ink)!==null;
}
