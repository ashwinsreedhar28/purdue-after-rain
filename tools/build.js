import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile, rm, readdir } from 'node:fs/promises';
import { extname } from 'node:path';
const phiAudioFile=process.env.PHI_ROOM_AUDIO_FILE;
if(phiAudioFile&&extname(phiAudioFile).toLowerCase()!=='.mp3')throw Error('PHI_ROOM_AUDIO_FILE must point to an MP3.');
const phiAudio=phiAudioFile?await readFile(phiAudioFile):null;
if(phiAudio&&!phiAudio.length)throw Error('PHI_ROOM_AUDIO_FILE is empty.');
await rm('dist',{recursive:true,force:true});
await mkdir('dist/data',{recursive:true});
const packs={};
for(const name of ['world.json','terrain.bin','landcover.bin']){
  const data=await readFile('data/'+name+'.gz');
  const hash=createHash('sha256').update(data).digest('hex').slice(0,12);
  packs[name]=name+'.'+hash;
  await writeFile('dist/data/'+packs[name]+'.gz',data);
}
const materials={};
await mkdir('dist/assets/materials',{recursive:true});
let textureBytes=0;
for(const file of (await readdir('assets/materials')).filter(name=>name.endsWith('.webp'))){
  const data=await readFile('assets/materials/'+file);
  if(data.length>=40000)throw Error(file+' exceeds the material budget.');
  textureBytes+=data.length;
  const name=file.slice(0,-5), hash=createHash('sha256').update(data).digest('hex').slice(0,10);
  materials[name]=name+'-'+hash+'.webp';
  await writeFile('dist/assets/materials/'+materials[name],data);
}
if(textureBytes>1500000)throw Error('Material payload exceeds 1.5 MB.');
const walcMural=await readFile('assets/walc/quiet-room-mural.webp');
const walcMuralHash=createHash('sha256').update(walcMural).digest('hex').slice(0,10);
const walcMuralUrl='./assets/quiet-room-mural-'+walcMuralHash+'.webp';
await writeFile('dist/'+walcMuralUrl,walcMural);
let phiAudioUrl=null;
if(phiAudio){
  const hash=createHash('sha256').update(phiAudio).digest('hex').slice(0,12);
  const asset='assets/phi-room-'+hash+'.mp3';
  await writeFile('dist/'+asset,phiAudio);
  phiAudioUrl='./'+asset;
}
const result=await build({
  entryPoints:['src/main.js','src/style.css'],
  format:'esm',bundle:true,minify:true,metafile:true,outdir:'dist/assets',entryNames:'[name]-[hash]',
  define:{'import.meta.env.PROD':'true','import.meta.env.STORY':'false','import.meta.env.PHI_ROOM_AUDIO':JSON.stringify(phiAudioUrl),'import.meta.env.WALC_MURAL':JSON.stringify(walcMuralUrl),'import.meta.env.PACKS':JSON.stringify(packs),'import.meta.env.MATERIALS':JSON.stringify(materials)},legalComments:'linked',
});
let html=(await readFile('index.html','utf8'))
  .replace(/<script type="importmap">.*?<\/script>/,'')
  .replace(/<!-- story-dev -->[\s\S]*?<!-- \/story-dev -->/g,'')
  .replace('</body>',`
<!-- Cloudflare Web Analytics -->
<script async type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"4c230a3f412149e9926f774e515f9317"}'></script>
<!-- End Cloudflare Web Analytics -->
</body>`);
for(const [file,meta] of Object.entries(result.metafile.outputs)){
  if(meta.entryPoint)html=html.replace('./'+meta.entryPoint,'./'+file.replace('dist/',''));
  if(Object.entries(meta.inputs).some(([input,{bytesInOutput}])=>bytesInOutput&&
      /^(labs\/|tools\/|src\/(?:story[^/]*|lecture-room)\.)/.test(input)))throw Error('Development files entered the build.');
  if((await readFile(file,'utf8')).includes('campusDebug'))throw Error('Development controls entered the build.');
}
await writeFile('dist/index.html',html);
await writeFile('dist/.nojekyll','');
await writeFile('dist/_headers','/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n/data/*\n  Cache-Control: public, max-age=31536000, immutable\n');
