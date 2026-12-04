import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const rawArgs=process.argv.slice(2);
const extended=rawArgs.includes('--moods');
const filtered=rawArgs.filter(a=>a!=='--moods');
const [phase,quality='Medium',...views]=filtered;
if(!phase || !/^[a-z0-9-]+$/.test(phase))throw Error('Usage: node tools/visual-check.js <phase>');
if(!['Low','Medium','High'].includes(quality))throw Error('Invalid rendering quality.');
const output='labs/visual-review/'+phase;
const port=5204;
const server=spawn(process.execPath,['tools/serve.js'],{env:{...process.env,PORT:String(port)},stdio:['ignore','pipe','inherit']});
let browser;
try{
  await once(server.stdout,'data');
  browser=await chromium.launch({channel:'chrome',args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
  await page.goto('http://127.0.0.1:'+port);
  await page.waitForFunction(()=>!document.querySelector('#play').disabled,{},{timeout:45000});
  await mkdir(output,{recursive:true});
  const environment=await page.evaluate(()=>{
    const gl=document.querySelector('#scene').getContext('webgl2');
    const gpu=gl.getExtension('WEBGL_debug_renderer_info');
    return {renderer:gpu?gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)};
  });
  await writeFile(output+'/environment.json',JSON.stringify({quality,viewport:[1440,900],...environment},null,2)+'\n');
  const metrics=[];
  const conditions=extended
    ? [['midday',12,'clear'],['dusk',18.75,'clear'],['night',22.5,'clear'],['rain',18.75,'rain'],['snow',12,'snow']]
    : [['midday',12,'clear'],['dusk',18.75,'clear']];
  for(const location of views.length?views:['fountain','bell-tower','memorial-union','state-street']){
    for(const [light,hour,weather] of conditions){
      const {png,...stats}=await page.evaluate(([location,hour,quality,weather])=>campusDebug.visual(location,hour,quality,weather),[location,hour,quality,weather]);
      assert.equal(stats.error,0);
      await writeFile(output+'/'+location+'-'+light+'.png',Buffer.from(png.split(',')[1],'base64'));
      metrics.push({location,light,...stats});
    }
  }
  assert.deepEqual(errors,[]);
  await writeFile(output+'/metrics.json',JSON.stringify(metrics,null,2)+'\n');
  console.table(metrics);
}finally{
  await browser?.close();
  server.kill();
}
