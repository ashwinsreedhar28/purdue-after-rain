import sharp from 'sharp';
import { mkdir, stat } from 'node:fs/promises';
const size=256, tau=Math.PI*2;
const folder=new URL('../assets/materials/',import.meta.url);
await mkdir(folder,{recursive:true});
const fract=n=>n-Math.floor(n);
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const smooth=t=>t*t*(3-2*t);
const hash=(a,b,s)=>((Math.imul((a+37*b+s)^0x9e3779b9,1597334677)>>>13)%8191)/8190;
function noise(x,y,n,seed){
  const u=x*n,v=y*n,i=Math.floor(u),j=Math.floor(v);
  const q=smooth(fract(u)),r=smooth(fract(v));
  const h=(a,b)=>hash((a+n)%n,(b+n)%n,seed);
  const top=h(i,j)*(1-q)+h(i+1,j)*q;
  return top*(1-r)+(h(i,j+1)*(1-q)+h(i+1,j+1)*q)*r-.5;
}
function grain(x,y,seed){
  return noise(x,y,5,seed)*23+noise(x,y,24,seed+1)*19+noise(x,y,115,seed+2)*10;
}
function courses(x,y,nx,ny,mortar,seed){
  const row=Math.floor(y*ny), u=x*nx+(row%2)*.5;
  const edge=Math.min(fract(u),1-fract(u),fract(y*ny),1-fract(y*ny));
  const tone=(hash(Math.floor(u)%nx,row,seed)-.5)*18;
  return tone+mortar*(1-clamp(edge/.055,0,1));
}
const patterns={
  brick:(x,y)=>grain(x,y,9)+courses(x,y,8,22,-31,24),
  limestone:(x,y)=>grain(x,y,12)*1.15+courses(x,y,5,8,-22,14),
  concrete:(x,y)=>grain(x,y,27)*.82+noise(x,y,99,31)*18,
  slate:(x,y)=>grain(x,y,51)*.85+courses(x,y,9,12,-25,12),
  asphalt:(x,y)=>grain(x,y,79)*.62+noise(x,y,88,53)*34,
  pavers:(x,y)=>grain(x,y,22)+courses(x,y,12,12,-16,20),
  turf:(x,y)=>grain(x,y,29)*1.25+noise(x,y,94,4)*31+Math.sin(tau*(84*x+20*y))*2,
  bark:(x,y)=>grain(x,y,81)+noise(x,y,13,52)*12+Math.sin(tau*(21*x+noise(x,y,5,45)*.5))*13,
  hedge:(x,y)=>grain(x,y,14)+noise(x,y,47,25)*30,
};
async function save(name,rgba,hasAlpha=false){
  const path=new URL(name+'.webp',folder);
  await sharp(rgba,{raw:{width:size,height:size,channels:hasAlpha?4:3}}).webp({quality:82,alphaQuality:85}).toFile(decodeURIComponent(path.pathname));
  const bytes=(await stat(path)).size;
  if(bytes>=40000)throw Error(name+' exceeds 40 KB');
  console.log(name,bytes);
}
for(const [name,sample] of Object.entries(patterns)){
  const buffer=Buffer.alloc(size*size*3);
  for(let row=0;row<size;row++)for(let col=0;col<size;col++){
    const val=Math.round(clamp(171+sample(col/size,row/size),0,255));
    const i=(row*size+col)*3;buffer.fill(val,i,i+3);
  }
  await save(name,buffer);
}
for(const needles of [false,true]){
  const out=Buffer.alloc(size*size*4);
  const draw=(x,y,rx,ry,angle,tint)=>{
    const c=Math.cos(angle),s=Math.sin(angle);
    const margin=Math.ceil(Math.max(rx,ry)+1);
    for(let j=Math.max(0,Math.floor(y-margin));j<Math.min(size,y+margin);j++){
      for(let i=Math.max(0,Math.floor(x-margin));i<Math.min(size,x+margin);i++){
        const a=i-x,b=j-y,u=(a*c-b*s)/rx,v=(a*s+b*c)/ry;
        const d=u*u+v*v;
        const alpha=Math.round(255*clamp((1-d)*5,0,1));
        const pixel=(j*size+i)*4;
        if(alpha<=out[pixel+3])continue;
        const light=clamp(Math.round(tint+6*v+25*(1-d)),0,255);
        out.set([light,light,light,alpha],pixel);
      }
    }
  };
  for(let index=0;index<720;index++){
    const spread=hash(index,3,85), angle=index*2.399963;
    const radius=Math.sqrt(spread);
    const x=128+Math.cos(angle)*radius*(needles?69:115);
    const y=131+Math.sin(angle)*radius*110;
    const outline=.76+.17*Math.sin(angle*5)+.10*Math.cos(angle*13);
    if(radius>outline||(needles&&Math.abs(x-128)>y*.38))continue;
    const a=hash(index,5,19)*Math.PI+angle*.20;
    const width=(needles?1.8:4.3)+hash(index,1,29)*(needles?1.7:4);
    const length=(needles?11:6)+hash(index,1,92)*8;
    draw(x,y,width,length,a,147+hash(index,4,77)*65);
  }
  await save(needles?'conifer-needles':'leaf-spray',out,true);
}
