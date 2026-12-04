import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const [phase,quality='Medium',...views]=process.argv.slice(2);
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
  for(const location of views.length?views:['fountain','bell-tower','memorial-union','state-street']){
    for(const [light,hour] of [['midday',12],['dusk',18.75]]){
      const {png,...stats}=await page.evaluate(([location,hour,quality])=>campusDebug.visual(location,hour,quality),[location,hour,quality]);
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
