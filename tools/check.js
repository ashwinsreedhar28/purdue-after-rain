import { tacoTruckOpen } from '../src/taco-truck.js';
import './check-im.js';
import { roomEffects } from '../server/world-effects.js';
import { fireLifetime, paintLifetime } from '../src/world-effects-rules.js';
import * as T from 'three';
import { makePete, hammerImpactPhase } from '../src/pete-model.js';
import { chromium, devices } from 'playwright';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { crouchFlag, punchFlag, waveFlag } from '../src/emotes.js';
import { completeObjective, curriculum, dorms, genders, newStory, objective, readStory, report, storyKey } from '../src/story.js';
import { majors, studentProfile } from '../src/majors.js';
import { roomMessage, roomPlayer } from '../server/room.js';
import { campusWeather } from '../src/climate.js';
assert.deepEqual([0,1.99,2,12,21.99,22,23.99].map(tacoTruckOpen),
  [true,true,false,false,false,true,true]);
const port=Number(process.env.CHECK_PORT)||5188;
const {model:mascot,aimStrike,strike}=makePete(new T.Scene());
const hammer=mascot.getObjectByName('Pete’s hammer');
mascot.position.set(6,.4,11);
mascot.rotation.y=1.7;
const cap=()=>hammer.localToWorld(new T.Vector3(.498,.86,.04));
for(const [height,distance] of [[.7,2.27],[1.36,1.92],[1.36,2.27],[2.78,2.27]]){
  const target=new T.Vector3(-.12,height,distance);
  aimStrike(target);
  strike(hammerImpactPhase-.05);
  const before=cap();
  strike(hammerImpactPhase);
  const contact=cap();
  const opposite=hammer.localToWorld(new T.Vector3(-.498,.86,.04));
  const normal=contact.clone().sub(opposite).normalize();
  assert.ok(contact.distanceTo(mascot.localToWorld(target.clone()))<.10,'The flat hammer cap should meet the player');
  assert.ok(contact.y<before.y&&normal.y<-.85,'The end cap should face down toward the strike');
}

const roster=Array.from({length:96},(_,i)=>studentProfile(i));
assert.equal(new Set(roster.map(student=>student.major.id)).size,majors.length);
assert.equal(roster.filter(student=>student.major.name.endsWith('Engineering')).length,68);
assert.equal(roster.filter(student=>student.major.id==='cm').length,4);
for(const major of majors){
  const schedule=curriculum(major.id);
  assert.deepEqual(schedule.map(term=>term.length),[2,2,2,2]);
  for(const lesson of schedule.flat()){
    assert.ok(lesson.place&&lesson.topic);
    assert.equal(lesson.assignment.length,4);
    assert.equal(lesson.exam.length,4);
    assert.equal(lesson.lecture.question.length,4);
    assert.notEqual(lesson.lecture.question[0],lesson.exam[0]);
  }
}
const character=newStory({name:'  Test Sawyer  ',major:'cm',gender:genders[0],dorm:dorms[0]});
const plan=curriculum(character.major);
assert.equal(character.name,'Test Sawyer');
assert.equal(objective(character,plan).label,'Attend lecture');
assert.match(completeObjective(character,false),/Try again/);
assert.equal(objective(character,plan).label,'Attend lecture');
completeObjective(character,true);
completeObjective(character,true);
assert.match(completeObjective(character,false),/Retake/);
assert.equal(objective(character,plan).label,'Attend lecture');
for(let i=0;i<8;i++){
  completeObjective(character,true);
  completeObjective(character,i%2===0);
  completeObjective(character,true);
}
assert.deepEqual(report(character),{semester:4,credits:24,gpa:3});
assert.equal(objective(character,plan).place,'Elliott Hall of Music');
completeObjective(character);
assert.equal(objective(character,plan),null);
assert.deepEqual(readStory({getItem:()=>JSON.stringify(character)}),character);
assert.equal(readStory({getItem:()=>JSON.stringify({...character,step:5})}),null);

const sender=roomPlayer(), broadcasts=[], echoes=[];
const send=(packet,now)=>roomMessage(JSON.stringify(packet),sender,msg=>broadcasts.push(msg),now,msg=>echoes.push(msg));
assert.equal(send(['chat',' ','me'],1000),false);
assert.equal(send(['chat','x'.repeat(161),'me'],1000),false);
assert.equal(send(['chat','hello','invalid'],1000),false);
assert.equal(send(['chat','WALC <3','me'],1000),true);
assert.deepEqual(broadcasts,[['chat',sender.id,'WALC <3','me']]);
assert.deepEqual(echoes,broadcasts);
assert.equal(send(['chat','duplicate','me'],1100),false);
assert.deepEqual(echoes.at(-1),['chat-wait']);
assert.equal(send(['chat','next','cs'],2400),true);
assert.equal(send(['pose',0,0,0,0,0,0,0,7],2600),false);
assert.equal(send(['pose',0,0,0,0,0,0,0],2600),true);
assert.equal(broadcasts.at(-1)[2].at(-1),0);
assert.equal(send(['pose',0,0,0,0,0,0,0,crouchFlag|waveFlag],2800),true);
assert.equal(broadcasts.at(-1)[2].at(-1),crouchFlag|waveFlag);
assert.equal(send(['pose',0,0,0,0,0,1,0,punchFlag],3000),true);
assert.equal(broadcasts.at(-1)[2].at(-1),0);


const owner=crypto.randomUUID(), another=crypto.randomUUID(), mark='01'+btoa('AZBQ');
const effects=roomEffects();
const example={position:[-17,0,27,0,0,0,0,0]};
const packets=[], receive=packet=>packets.push(packet);
const noBroadcast=()=>{};
const timestamp=50000;
assert.ok(effects.handle(['paint',owner,[-17,.4,29],[0,1,0],mark],example,receive,noBroadcast,timestamp));
assert.equal(packets[0][1].until-timestamp,paintLifetime);
assert.equal(packets[0][1].owner,undefined);
assert.ok(effects.handle(['clear-paint',another],example,receive,noBroadcast,timestamp));
effects.snapshot(receive,timestamp+paintLifetime-1);
assert.equal(packets.at(-1)[1].length,1);
effects.snapshot(receive,timestamp+paintLifetime);
assert.equal(packets.at(-1)[1].length,0);
assert.ok(effects.handle(['paint',owner,[-17,.4,29],[0,1,0],mark],example,receive,noBroadcast,timestamp+paintLifetime));
assert.ok(effects.handle(['clear-paint',owner],example,receive,noBroadcast,timestamp+paintLifetime));
assert.equal(packets.at(-1)[0],'paint-remove');
assert.ok(effects.handle(['ignite','engineering'],example,receive,noBroadcast,timestamp+paintLifetime));
effects.snapshot(receive,timestamp+paintLifetime+fireLifetime-1);
assert.equal(packets.at(-1)[2].length,1);
effects.snapshot(receive,timestamp+paintLifetime+fireLifetime);
assert.equal(packets.at(-1)[2].length,0);

async function createPainting(page){
  await page.keyboard.press('KeyP');
  const pad=page.locator('#paint-canvas');
  await pad.waitFor();
  const rect=await pad.boundingBox();
  await page.getByRole('button',{name:'Orange',exact:true}).click();
  await page.mouse.move(rect.x+48,rect.y+175);
  await page.mouse.down();
  await page.mouse.move(rect.x+126,rect.y+53,{steps:22});
  await page.mouse.move(rect.x+211,rect.y+175,{steps:22});
  await page.mouse.up();
  await page.getByRole('button',{name:'Spray',exact:true}).click();
  await page.locator('#paint-dialog').waitFor({state:'hidden'});
}

let snowyTime=Math.ceil(Date.now()/150000)*150000+14000;
while(campusWeather(snowyTime).kind!=='snow')snowyTime+=150000;
const server=spawn(process.execPath,['tools/serve.js',...(process.env.CHECK_DIST?['dist']:[])],{env:{...process.env,PORT:String(port),CAMPUS_TEST_TIME:String(snowyTime)},stdio:['ignore','pipe','inherit']});
let browser;
const startupTimeout=process.env.CI?120000:45000;
try{
  await once(server.stdout,'data');
  browser=await chromium.launch({channel:process.env.PLAYWRIGHT_BUNDLED?undefined:'chrome',args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
  await mkdir('labs',{recursive:true});
  const beaconUrl='https://static.cloudflareinsights.com/beacon.min.js';
  async function testContext(options){
    const context=await browser.newContext(options);
    if(process.env.CHECK_DIST)await context.route(beaconUrl,route=>route.fulfill({
      contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:'',
    }));
    return context;
  }
  async function runViewportSuite(mobile){
    const context=await testContext(mobile?devices['iPhone 13']:{viewport:{width:1440,height:900},deviceScaleFactor:1});
    const page=await context.newPage(),errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());});
    if(!mobile&&!process.env.CHECK_DIST)await page.addInitScript(()=>{
      window.chaseTones=0;
      const create=AudioContext.prototype.createOscillator;
      AudioContext.prototype.createOscillator=function(){
        window.chaseTones++;
        return create.call(this);
      };
    });
    await page.goto('http://127.0.0.1:'+port);
    await page.waitForFunction(()=>!document.querySelector('#play').disabled||document.querySelector('#loading span').textContent?.includes('could not'),{},{timeout:startupTimeout});
    assert.equal(await page.locator('#loading span').textContent(),'Campus ready',errors.join('\n'));
    if(process.env.CHECK_DIST){
      assert.equal(await page.locator('[id^="story-"]').count(),0);
      assert.equal(await page.locator(`script[src="${beaconUrl}"][data-cf-beacon]`).count(),1);
      await page.keyboard.press('KeyL');
      assert.equal(await page.locator('dialog[open]').count(),0);
    }
    const mode=mobile?'phone':'desktop';
    await page.screenshot({path:`labs/${mode}-title.png`});
    await page.locator('#title-major').selectOption('cm');
    await page.reload();
    await page.locator('#play:not(:disabled)').waitFor({timeout:startupTimeout});
    assert.equal(await page.locator('#title-major').inputValue(),'cm');
    await page.locator('#play').click();
    assert.equal(await page.locator('#hud-major').textContent(),'Construction Management');
    assert.ok(await page.locator('#hud').isVisible());
    await page.locator('#emote-menu summary').click();
    await page.locator('#emote-crouch').click();
    assert.equal(await page.locator('#emote-crouch').getAttribute('aria-pressed'),'true');
    if(!process.env.CHECK_DIST){
      await page.locator('#emote-wave').click();
      assert.equal(await page.evaluate(()=>campusDebug.emotes().local),crouchFlag|waveFlag);
      await page.screenshot({path:`labs/${mode}-emotes.png`});
    }
    await page.locator('#emote-crouch').click();
    assert.equal(await page.locator('#emote-crouch').getAttribute('aria-pressed'),'false');
    await page.locator('#emote-menu summary').click();
    if(!mobile&&!process.env.CHECK_DIST){
      const initial=await page.evaluate(()=>window.campusDebug.position());
      await page.keyboard.down('KeyW');await page.waitForTimeout(750);await page.keyboard.up('KeyW');
      const after=await page.evaluate(()=>window.campusDebug.position());
      assert.ok(Math.hypot(after[0]-initial[0],after[2]-initial[2])>.5);
      const taco=page.getByRole('button',{name:'Order tacos',exact:true});
      for(const [hour,open] of [[21.95,false],[22,true],[1.95,true],[2,false]]){
        await page.evaluate(hour=>{
          campusDebug.setPosition(382.75,553.8);
          const time=document.querySelector('#time');
          time.value=String(hour);
          time.dispatchEvent(new Event('input'));
          campusDebug.step(2);
        },hour);
        assert.equal(await taco.isVisible(),open);
      }
      await page.evaluate(()=>{
        const time=document.querySelector('#time');
        time.value='23';
        time.dispatchEvent(new Event('input'));
        campusDebug.step(2);
      });
      await taco.click();
      await page.getByRole('button',{name:'Al pastor tacos',exact:true}).click();
      await page.getByText('You picked up al pastor tacos from the Taco Truck.',{exact:true}).waitFor();
      await page.evaluate(()=>document.querySelector('#time-resume').click());
      const metrics=await page.evaluate(()=>{window.campusDebug.travel('Engineering Fountain');window.campusDebug.step(2);return window.campusDebug.bench();});
      assert.equal(metrics.error,0);
      console.log('Desktop ground-level GPU-synced benchmark',metrics);
      const population=await page.evaluate(()=>window.campusDebug.population());
      assert.ok(population.students>=90&&population.stops>=80&&population.signals>=50&&population.cars>=15&&population.scooters>=8);
      console.log('Campus population and traffic controls',population);
      const moving=await page.evaluate(()=>{
        const before=campusDebug.movingTraffic();
        campusDebug.step(30);
        return campusDebug.movingTraffic().some(([x,z],i)=>Math.hypot(x-before[i][0],z-before[i][1])>1);
      });
      assert.ok(moving,'Street vehicles should move along their routes');
      const places=await page.evaluate(()=>window.campusDebug.places());
      assert.ok(places.shops.length>=10);
      for(const name of ["Henni's Hair Shop",'Eclectic Massage Studio','Shen Ye @ Harrison Grill']){
        assert.ok(places.shops.find(place=>place.name===name)?.arrival,name+' should have an exterior approach');
      }
      assert.ok(places.shops.filter(place=>place.name==='Starbucks').length>=2);
      console.log('Mapped storefronts and dining destinations',places.shops.length);
      await page.screenshot({path:'labs/desktop-walk.png'});
      const student=await page.evaluate(()=>campusDebug.approachStudent());
      assert.ok(student?.major.name);
      await page.locator('#student-talk').waitFor({state:'visible'});
      await page.keyboard.press('KeyC');
      await page.locator('#student-dialog').waitFor({state:'visible'});
      assert.equal(await page.locator('#student-major').textContent(),student.major.name);
      assert.equal(await page.locator('#student-line').textContent(),student.complaint);
      await page.screenshot({path:'labs/student-dialogue.png'});
      await page.locator('#student-reply').click();
      assert.equal(await page.locator('#student-line').textContent(),student.reply);
      await page.locator('#student-dialog [data-close]').click();
      await page.evaluate(()=>window.campusDebug.travel('Purdue Bell Tower'));
      await page.waitForTimeout(320);
      const heading=await page.evaluate(()=>window.campusDebug.heading());
      await page.mouse.move(720,430);
      await page.mouse.down();
      await page.mouse.move(756,430,{steps:5});
      await page.waitForTimeout(260);
      assert.equal(await page.locator('#activity').textContent(),'');
      await page.mouse.up();
      assert.ok(Math.abs(await page.evaluate(()=>window.campusDebug.heading())-heading)>.05);
      await page.evaluate(()=>window.campusDebug.travel('Purdue Bell Tower'));
      await page.waitForTimeout(320);
      await page.keyboard.down('KeyQ');
      await page.waitForFunction(()=>document.querySelector('#activity').textContent==='Web attached');
      await page.screenshot({path:'labs/desktop-swing.png'});
      await page.keyboard.up('KeyQ');
      const boardableTargetBus=await page.evaluate(()=>{
        for(let step=0;step<80;step++){
          const index=campusDebug.buses().findIndex(bus=>bus.stop==='Target'&&bus.wait>2);
          if(index>=0){
            campusDebug.goToBus(index);
            campusDebug.step(2);
            return true;
          }
          campusDebug.advance(8);
        }
        return false;
      });
      assert.ok(boardableTargetBus,'A Campus Loop bus should stop at Target');
      await page.waitForFunction(()=>document.querySelector('#bus-prompt').textContent.includes('to board'));
      await page.keyboard.press('KeyE');
      await page.waitForFunction(()=>document.querySelector('#activity').textContent.includes('Campus Loop'));
      await page.evaluate(()=>window.campusDebug.advance(17));
      await page.locator('#bus-party').waitFor({state:'visible',timeout:20000});
      await page.locator('#bus-party').click();
      await page.waitForFunction(()=>document.querySelector('#bus-prompt').textContent.includes('44-ounce cup with'));
      await page.screenshot({path:'labs/desktop-bus.png'});
    }
    if(mobile&&!process.env.CHECK_DIST){
      const mobileMem=await page.evaluate(()=>window.campusDebug.mobileMemory());
      console.log('Mobile memory profile',{tier:mobileMem.tier,totalTrackedMB:mobileMem.totalTrackedMB,geometryMB:mobileMem.geometryMB,textureGpuMB:mobileMem.textureGpuMB,canvasMB:mobileMem.canvasMB,canvases:mobileMem.canvasCount,lazy:mobileMem.lazy});
      assert.equal(mobileMem.tier,0,'Phone Auto quality should start in Low tier');
      assert.ok(mobileMem.canvasMB<=45,'Phone 2D canvas memory exceeded budget: '+mobileMem.canvasMB+' MB');
      assert.ok(mobileMem.textureGpuMB<=50,'Phone GPU texture memory exceeded budget: '+mobileMem.textureGpuMB+' MB');
      assert.ok(mobileMem.totalTrackedMB<=340,'Phone total tracked memory exceeded budget: '+mobileMem.totalTrackedMB+' MB');
      const before=await page.evaluate(()=>window.campusDebug.position());
      await page.evaluate(()=>{
        const pad=document.querySelector('#stick'), rect=pad.getBoundingClientRect();
        const capture=pad.setPointerCapture;
        pad.setPointerCapture=()=>{};
        pad.dispatchEvent(new PointerEvent('pointerdown',{pointerId:8,clientX:rect.x+rect.width/2,clientY:rect.y+8}));
        pad.setPointerCapture=capture;
      });
      await page.waitForTimeout(850);
      await page.evaluate(()=>document.querySelector('#stick').dispatchEvent(new PointerEvent('pointerup')));
      const after=await page.evaluate(()=>window.campusDebug.position());
      assert.ok(Math.hypot(after[0]-before[0],after[2]-before[2])>.5);
    }
    await page.locator('#map-button').click();
    assert.ok(await page.locator('#map').isVisible());
    for(const name of ['Ross-Ade Stadium','Rankin Track & Field','Sinninger Pond','Elliott Hall of Music','Chi Omega','Neon Cactus','Target','Harry’s Chocolate Shop','Shreve Hall','Hicks Undergraduate Library','Stewart Center','CoRec','Phi Delta Theta Basketball Court','Purdue Memorial Union Terraces','St. Thomas Aquinas Catholic Center','Red Wok','VERVE West Lafayette','Campus Edge on Pierce','RISE on Chauncey',"Henni's Hair Shop",'Eclectic Massage Studio','Neil Armstrong Statue','John Purdue Statue','John Purdue Gravesite',
      'Tommy Johnston Neighborhood Park','Wetherill Laboratory of Chemistry','Brown Laboratory of Chemistry',
      'Chaney-Hale Hall of Science','Forney Hall of Chemical Engineering','Grissom Hall','Physics Building',
      'Mechanical Engineering Building','Brown Family Hall of Electrical Engineering','AM:PM General Store','Delta Tau Delta','Kappa Sigma','Historic Alpha Tau Omega House','210 W Wood Street',
      "McDonald's · Stadium Avenue","McDonald's · State Street"]){
      assert.equal(await page.locator('#destinations').getByRole('button',{name,exact:true}).count(),1,'Map destination: '+name);
    }
    const mapSize=await page.locator('#map').boundingBox();
    assert.ok(mapSize.width>(await page.evaluate(()=>innerWidth))*.89);
    await page.getByRole('searchbox',{name:'Search places'}).fill('University Hall');
    assert.ok(await page.locator('#destinations').getByRole('button',{name:/University Hall/}).isVisible());
    await page.getByRole('button',{name:'Zoom in',exact:true}).click();
    await page.getByRole('button',{name:'My location',exact:true}).click();
    await page.getByRole('searchbox',{name:'Search places'}).fill('Neon Cactus');
    assert.equal(await page.locator('#destinations button:visible').count(),1);
    await page.locator('#destinations').getByRole('button',{name:'Neon Cactus',exact:true}).click();
    assert.match(await page.locator('#map-summary').textContent(),/walking route/);
    assert.equal(await page.locator('#map-sign').textContent(),'NEON CACTUS');
    await page.screenshot({path:`labs/${mode}-map.png`});
    await page.getByRole('button',{name:'Start directions'}).click();
    assert.equal(await page.locator('#map').isVisible(),false);
    await page.waitForFunction(()=>document.querySelector('#nav-place').textContent==='Neon Cactus');
    assert.match(await page.locator('#nav-step').textContent(),/· [\d.]+ (m|km)/);
    await page.getByRole('button',{name:'Stop directions'}).click();
    await page.locator('#nav-guide').waitFor({state:'hidden'});
    await page.locator('#map-button').click();
    await page.getByRole('searchbox',{name:'Search places'}).fill('Target');
    await page.locator('#destinations').getByRole('button',{name:'Target',exact:true}).click();
    await page.getByRole('button',{name:'Fast travel'}).click();
    assert.equal(await page.locator('#map').isVisible(),false);
    await page.waitForFunction(()=>document.querySelector('#place').textContent==='Target');
    await page.locator('#settings-button').click();
    assert.equal(await page.locator('#settings-major').inputValue(),'cm');
    await page.locator('#settings-major').selectOption('aae');
    assert.equal(await page.locator('#hud-major').textContent(),'Aeronautical and Astronautical Engineering');
    await page.locator('#time').fill('12');
    await page.locator('#settings [data-close]').click();
    await page.waitForFunction(()=>document.querySelector('#weather').textContent==='12:00');
    if(!mobile&&!process.env.CHECK_DIST){
      for(const [name,slug] of [['Hicks Undergraduate Library','hicks'],['Stewart Center','stewart'],['CoRec','corec']]){
        await page.evaluate(name=>{campusDebug.travel(name);campusDebug.step(2);},name);
        await page.waitForFunction(name=>document.querySelector('#place').textContent===name,name);
        await page.screenshot({path:'labs/'+slug+'.png'});
      }
      const movement=await page.evaluate(()=>{
        function pace(run){
          campusDebug.travel('Engineering Mall');
          campusDebug.aim(0);
          const press=type=>{
            window.dispatchEvent(new KeyboardEvent(type,{code:'KeyW'}));
            if(run)window.dispatchEvent(new KeyboardEvent(type,{code:'ShiftLeft'}));
          };
          const before=campusDebug.position();
          press('keydown');campusDebug.advance(1);press('keyup');
          const after=campusDebug.position();
          return Math.hypot(after[0]-before[0],after[2]-before[2]);
        }
        return {walk:pace(false),run:pace(true)};
      });
      assert.ok(movement.run>9&&movement.run>movement.walk*2.4,JSON.stringify(movement));
      await page.evaluate(()=>{campusDebug.travel('Engineering Mall');campusDebug.aim(0);});
      await page.keyboard.press('KeyZ');
      const lowPace=await page.evaluate(()=>{
        const before=campusDebug.position();
        window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}));
        campusDebug.advance(1);
        window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}));
        const after=campusDebug.position();
        return Math.hypot(after[0]-before[0],after[2]-before[2]);
      });
      assert.ok(lowPace>1&&lowPace<movement.walk*.6,JSON.stringify({lowPace,walk:movement.walk}));
      await page.keyboard.press('KeyZ');

      assert.ok(await page.evaluate(()=>{
        campusDebug.travel('Engineering Mall');return campusDebug.encounter();
      }));
      await page.waitForFunction(()=>document.querySelector('#pete-alert').textContent==='Purdue Pete is chasing you');
      await page.evaluate(()=>campusDebug.advance(1.55));
      assert.equal(await page.evaluate(()=>window.chaseTones),10,'The proximity horn should schedule two five-tone blasts');
      await page.keyboard.press('KeyM');
      await page.getByRole('button',{name:'Center map on Purdue Pete'}).click();
      const hunter=await page.evaluate(()=>campusDebug.threat().position);
      await page.evaluate(()=>campusDebug.step(5));
      assert.deepEqual(await page.evaluate(()=>campusDebug.threat().position),hunter);
      await page.screenshot({path:'labs/pete-map.png'});
      await page.locator('#map [data-close]').click();
      await page.evaluate(()=>{campusDebug.aim(0,-.50);campusDebug.step(2);});
      await createPainting(page);
      await page.waitForFunction(()=>campusDebug.worldEffects().paintRendered===1);
      await page.screenshot({path:'labs/spray-paint.png'});
      assert.ok(await page.evaluate(()=>campusDebug.encounter(true)));
      await page.waitForFunction(()=>campusDebug.threat().phase==='caught');
      assert.equal(await page.evaluate(()=>campusDebug.worldEffects().paint),0);
      await page.evaluate(()=>campusDebug.advance(.32));
      await page.screenshot({path:'labs/pete-catch.png'});
      await page.evaluate(()=>campusDebug.advance(2.4));
      await page.locator('#pete-caught').waitFor({state:'visible'});
      assert.equal(await page.evaluate(()=>window.chaseTones),16,'Three hammer strikes should schedule two impact tones each');
      await page.locator('#pete-retry').click();
      assert.equal(await page.evaluate(()=>campusDebug.threat().phase),'quiet');
      await page.locator('#pete-alert').waitFor({state:'hidden'});
      await page.waitForFunction(()=>document.querySelector('#place').textContent==='Engineering Mall');

      await page.evaluate(()=>campusDebug.setWeather('rain'));
      await page.locator('#conditions').getByText('Rain').waitFor();
      await page.screenshot({path:'labs/rain.png'});
      await page.keyboard.press('KeyX');
      assert.equal(await page.evaluate(()=>campusDebug.snowballs()),0);

      await page.evaluate(()=>campusDebug.setWeather('snow'));
      await page.locator('#throw-hint').waitFor();
      await page.keyboard.press('KeyR');
      await page.waitForFunction(()=>document.querySelector('#activity').textContent.startsWith('Scooter ·'));
      const scooterRun=await page.evaluate(()=>{
        const before=campusDebug.position();
        window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}));
        campusDebug.advance(1.2);
        window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}));
        const after=campusDebug.position();
        return Math.hypot(after[0]-before[0],after[2]-before[2]);
      });
      assert.ok(scooterRun>9);
      await page.screenshot({path:'labs/snow-scooter.png'});
      await page.keyboard.press('KeyR');
      // The player can coast into the fountain during the screenshot, so the HUD may show wading.
      await page.waitForFunction(()=>!document.body.classList.contains('riding')&&
        !document.querySelector('#activity').textContent.startsWith('Scooter ·'));
      await page.evaluate(()=>{
        campusDebug.travel('Engineering Mall');
        campusDebug.aim(0);
        if(!campusDebug.encounter())throw Error('Could not start Pete chase');
        campusDebug.advance(2.4);
      });
      for(let hit=1;hit<=3;hit++){
        await page.evaluate(()=>{
          const [x,,z]=campusDebug.position(),[tx,,tz]=campusDebug.threat().position;
          campusDebug.aim(Math.atan2(tx-x,z-tz),.14);
        });
        await page.keyboard.press('KeyX');
        await page.evaluate(()=>campusDebug.advance(1));
        const message=hit===3?'Purdue Pete backed off':'Purdue Pete staggered · '+hit+'/3';
        await page.getByText(message,{exact:true}).waitFor({timeout:4500});
        if(hit===1)await page.screenshot({path:'labs/pete-snowball.png'});
      }
      assert.equal(await page.evaluate(()=>campusDebug.threat().phase),'quiet');
    }
    if(!mobile&&!process.env.CHECK_DIST){
      await page.evaluate(()=>campusDebug.setWeather('clear'));
      for(const [name,file] of [
        ['Neil Armstrong Statue','armstrong-statue'],['John Purdue Statue','john-purdue-statue'],
        ['John Purdue Gravesite','john-purdue-gravesite'],['Stadium Avenue','stadium-mcdonalds'],
        ['Delta Tau Delta','delta-tau-delta'],['Tommy Johnston Neighborhood Park','tommy-johnston-cookout'],
        ['Phi Delta Theta Basketball Court','phi-basketball-court'],['Purdue Memorial Union Terraces','pmu-terraces'],
        ['St. Thomas Aquinas Catholic Center','saint-toms'],
        ['Wetherill Laboratory of Chemistry','wetherill'],['Brown Laboratory of Chemistry','brown-chemistry'],
        ['Chaney-Hale Hall of Science','chaney-hale'],['Forney Hall of Chemical Engineering','forney'],
        ['Grissom Hall','grissom'],['Physics Building','physics'],['Mechanical Engineering Building','mechanical-engineering'],
        ['Brown Family Hall of Electrical Engineering','electrical-engineering'],
      ]){
        await page.evaluate(name=>{campusDebug.travel(name);campusDebug.step(2);},name);
        await page.screenshot({path:'labs/'+file+'.png'});
      }
      await page.evaluate(()=>campusDebug.travel('Tommy Johnston Neighborhood Park'));
      await page.evaluate(()=>campusDebug.advance(2));
      assert.equal(await page.evaluate(()=>campusDebug.neighborhood().dancers),48);
      assert.equal(await page.locator('#ampm-offer').isVisible(),false);
      assert.equal(await page.evaluate(()=>campusDebug.neighborhood().arrest),false);
      const approachAmpm=async()=>{
        await page.evaluate(()=>{
          campusDebug.travel('AM:PM General Store');
          window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}));
          campusDebug.advance(1.36);
          window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}));
        });
        await page.locator('#ampm-offer').waitFor({state:'visible'});
      };
      await approachAmpm();
      await page.screenshot({path:'labs/ampm-offer.png'});
      await page.keyboard.press('KeyH');
      await page.locator('#ampm-offer').waitFor({state:'hidden'});
      await page.evaluate(()=>campusDebug.advance(5));
      assert.equal(await page.locator('#ampm-arrest').isVisible(),false);
      assert.equal(await page.locator('#ampm-offer').isVisible(),false);

      await approachAmpm();
      await page.locator('#ampm-accept').click();
      await page.locator('#ampm-offer').waitFor({state:'hidden'});
      await page.evaluate(()=>campusDebug.advance(3.7));
      await page.screenshot({path:'labs/ampm-officers.png'});
      await page.evaluate(()=>campusDebug.advance(1));
      await page.getByRole('dialog',{name:'Arrested outside AM:PM'}).waitFor({state:'visible'});
      await page.getByRole('button',{name:'Run away',exact:true}).click();
      await page.locator('#police-alert').waitFor();
      await page.evaluate(()=>{
        for(const code of ['KeyW','ShiftLeft'])window.dispatchEvent(new KeyboardEvent('keydown',{code}));
        campusDebug.advance(3.3);
        for(const code of ['KeyW','ShiftLeft'])window.dispatchEvent(new KeyboardEvent('keyup',{code}));
      });
      await page.getByText('You escaped the police.',{exact:true}).waitFor();
      assert.ok(!await page.locator('#ampm-arrest').isVisible());

      await approachAmpm();
      await page.locator('#ampm-accept').click();
      await page.evaluate(()=>campusDebug.advance(4.6));
      await page.getByRole('button',{name:'Run away',exact:true}).click();
      await page.evaluate(()=>campusDebug.advance(2.2));
      await page.getByText('The officers caught up with you.',{exact:true}).waitFor();
      assert.ok(!await page.locator('#ampm-run').isVisible());
      await page.locator('#ampm-retry').click();

      await approachAmpm();
      await page.getByRole('button',{name:/Enter AM:PM/}).click();
      await page.waitForFunction(()=>campusDebug.ampm().inside);
      await page.screenshot({path:'labs/ampm-interior.png'});
      await page.evaluate(()=>{
        window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyD'}));
        campusDebug.advance(.55);
        window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyD'}));
      });
      const checkout=page.getByRole('button',{name:/Checkout/});
      await checkout.click();
      await page.getByRole('button',{name:'Buy a snack',exact:true}).click();
      await page.getByText('Purchased a snack.',{exact:true}).waitFor();
      await checkout.click();
      await page.getByRole('button',{name:'Buy a beer',exact:true}).click();
      await page.getByText('Can I see your ID for the beer?',{exact:true}).waitFor();
      await page.getByRole('button',{name:'Present real ID',exact:true}).click();
      await page.getByText('Purchased a beer.',{exact:true}).waitFor();
      await checkout.click();
      await page.getByText('Bag · 1 snack · 1 beer',{exact:true}).waitFor();

      await page.getByRole('button',{name:'Buy a vape',exact:true}).click();
      await page.getByText('Can I see your ID for the vape?',{exact:true}).waitFor();
      await page.getByRole('button',{name:'Present fake ID',exact:true}).click();
      await page.getByRole('dialog',{name:'Arrested inside AM:PM'}).waitFor();
      assert.deepEqual(await page.evaluate(()=>campusDebug.ampm().purchases),{snack:1,beer:1,vape:0});
      assert.ok(!await page.locator('#ampm-run').isVisible());
      await page.locator('#ampm-retry').click();
      await page.waitForFunction(()=>document.querySelector('#place').textContent==='Engineering Mall');
      await page.evaluate(()=>campusDebug.travel('VERVE West Lafayette'));
      await page.locator('#settings-button').click();
      await page.locator('#time').fill('1');
      await page.locator('#settings [data-close]').click();
      await page.waitForFunction(()=>document.querySelector('#weather').textContent==='01:00'&&campusDebug.neighborhood().arrest);
      await page.evaluate(()=>campusDebug.advance(7));
      const night=await page.evaluate(()=>campusDebug.neighborhood());
      assert.ok(night.arrest&&night.elapsed>=7&&night.elapsed<17);
      await page.screenshot({path:'labs/verve-1am.png'});
      await page.locator('#settings-button').click();
      await page.locator('#time').fill('2');
      await page.locator('#settings [data-close]').click();
      await page.waitForFunction(()=>!campusDebug.neighborhood().arrest);
      await page.evaluate(()=>{
        campusDebug.travel('Phi Delta Theta');
        window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}));
        campusDebug.advance(4);
        window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}));
      });
      await page.locator('#phi-door').waitFor();
      await page.keyboard.press('KeyI');
      await page.locator('#phi-entry').waitFor();
      assert.ok(await page.locator('#phi-submit').isDisabled());
      await page.getByRole('radio',{name:"What's the password",exact:true}).check();
      await page.getByLabel('Your answer',{exact:true}).fill('incorrect');
      await page.getByRole('button',{name:'Enter',exact:true}).click();
      await page.locator('#phi-entry-feedback').getByText(/incorrect/).waitFor();
      assert.equal(await page.evaluate(()=>campusDebug.worldEffects().indoors),false);
      await page.getByLabel('Your answer',{exact:true}).fill('mOrRiSoN');
      await page.getByLabel('Your answer',{exact:true}).press('Enter');
      await page.waitForFunction(()=>campusDebug.worldEffects().indoors);
      await page.screenshot({path:'labs/phi-interior.png'});
      await page.evaluate(()=>{campusDebug.aim(Math.PI,-.47);campusDebug.step(2);});
      await createPainting(page);
      await page.waitForFunction(()=>campusDebug.worldEffects().paintRendered===1);
      await page.keyboard.press('KeyI');
      await page.waitForFunction(()=>!campusDebug.worldEffects().indoors&&campusDebug.worldEffects().paintRendered===0);
      await page.keyboard.press('KeyI');
      await page.getByRole('radio',{name:'Who is the 7th immortal phi',exact:true}).check();
      await page.getByLabel('Your answer',{exact:true}).fill('VaRuN   RaO');
      await page.getByRole('button',{name:'Enter',exact:true}).click();
      await page.waitForFunction(()=>campusDebug.worldEffects().indoors);
      await page.keyboard.press('KeyI');
      await page.waitForFunction(()=>!campusDebug.worldEffects().indoors);

      await page.evaluate(()=>{
        campusDebug.travel('Engineering Mall');
        campusDebug.aim(Math.atan2(-8,-9));
        window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}));
        campusDebug.advance(2.55);
        window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}));
      });
      await page.locator('#ignite-button').waitFor();
      await page.keyboard.press('KeyB');
      await page.waitForFunction(()=>campusDebug.worldEffects().health<95);
      await page.screenshot({path:'labs/campus-fire.png'});
      await page.waitForFunction(()=>campusDebug.worldEffects().health<75);

      const deliveryScene=await page.evaluate(()=>{
        const before=campusDebug.deliveryRobots();
        campusDebug.approachDeliveryRobot();
        campusDebug.step(10);
        const after=campusDebug.deliveryRobots();
        return {count:after.length,moving:after.some((point,i)=>Math.hypot(point[0]-before[i][0],point[2]-before[i][2])>.1)};
      });
      assert.deepEqual(deliveryScene,{count:9,moving:true});
      await page.screenshot({path:'labs/starship-delivery-robot.png'});

      // Stability & budget regression stress test: rapid multi-landmark travel,
      // weather cycling, quality-tier switching, and context-loss recovery.
      const stress=await page.evaluate(async()=>{
        const stops=['Engineering Fountain','Purdue Bell Tower','Purdue Memorial Union','WALC',
          'Harry’s Chocolate Shop','Mackey Arena','CoRec','210 W Wood Street','Neon Cactus'];
        const tiers=['Low','Medium','High'];
        const weathers=['clear','rain','snow'];
        const peak={Low:{calls:0,triangles:0},Medium:{calls:0,triangles:0},High:{calls:0,triangles:0}};
        let glErrors=0;
        function runTour(){
          for(let i=0;i<stops.length;i++){
            const tier=tiers[i%tiers.length];
            campusDebug.setQuality(tier);
            campusDebug.setWeather(weathers[i%weathers.length]);
            campusDebug.travel(stops[i]);
            campusDebug.step(6);
            const b=campusDebug.bench(4);
            if(b.error!==0)glErrors++;
            if(b.calls>peak[tier].calls)peak[tier].calls=b.calls;
            if(b.triangles>peak[tier].triangles)peak[tier].triangles=b.triangles;
          }
          campusDebug.setQuality('Medium');
          campusDebug.setWeather('clear');
          campusDebug.travel('Engineering Fountain');
          campusDebug.step(4);
        }
        // Pass 1 warms up lazy Three.js geometry uploads for all visited chunks;
        // Pass 2 verifies zero steady-state geometry or texture leaks.
        runTour();
        const afterPass1=campusDebug.memory();
        runTour();
        const afterPass2=campusDebug.memory();
        const canvas=document.querySelector('#scene');
        const gl=canvas.getContext('webgl2');
        const loseExt=gl?.getExtension('WEBGL_lose_context');
        let pausedWhileLost=false, hudRestored=false;
        if(loseExt){
          const lostPromise=new Promise(resolve=>canvas.addEventListener('webglcontextlost',e=>{
            setTimeout(()=>{pausedWhileLost=e.defaultPrevented&&document.querySelector('#hud').hidden;resolve();},0);
          },{once:true}));
          const restoredPromise=new Promise(resolve=>canvas.addEventListener('webglcontextrestored',()=>{
            setTimeout(()=>{hudRestored=!document.querySelector('#hud').hidden;resolve();},0);
          },{once:true}));
          loseExt.loseContext();
          await lostPromise;
          loseExt.restoreContext();
          await restoredPromise;
        }else{
          const lost=new Event('webglcontextlost',{cancelable:true});
          canvas.dispatchEvent(lost);
          pausedWhileLost=lost.defaultPrevented&&document.querySelector('#hud').hidden;
          canvas.dispatchEvent(new Event('webglcontextrestored'));
          hudRestored=!document.querySelector('#hud').hidden;
        }
        const restoreBench=campusDebug.bench(2);
        return {afterPass1,afterPass2,peak,glErrors,pausedWhileLost,hudRestored,restoreError:restoreBench.error,usedRealLoseExt:!!loseExt};
      });
      console.log('Stability stress test',stress);
      assert.equal(stress.glErrors,0,'No WebGL errors during travel/weather/quality stress test');
      assert.ok(stress.peak.Low.calls<=240&&stress.peak.Low.triangles<=520000,'Low tier exceeded budget: '+JSON.stringify(stress.peak.Low));
      assert.ok(stress.peak.Medium.calls<=320&&stress.peak.Medium.triangles<=720000,'Medium tier exceeded budget: '+JSON.stringify(stress.peak.Medium));
      assert.ok(stress.peak.High.calls<=380&&stress.peak.High.triangles<=860000,'High tier exceeded budget: '+JSON.stringify(stress.peak.High));
      assert.ok(stress.afterPass2.geometries<=stress.afterPass1.geometries+4,'Geometry leak detected: '+JSON.stringify({pass1:stress.afterPass1,pass2:stress.afterPass2}));
      assert.ok(stress.afterPass2.textures<=stress.afterPass1.textures+2,'Texture leak detected: '+JSON.stringify({pass1:stress.afterPass1,pass2:stress.afterPass2}));
      assert.ok(stress.pausedWhileLost&&stress.hudRestored&&stress.restoreError===0,'WebGL context loss/restore should pause and resume cleanly: '+JSON.stringify({pausedWhileLost:stress.pausedWhileLost,hudRestored:stress.hudRestored,restoreError:stress.restoreError}));
    }
    assert.deepEqual(errors,[]);
    await context.close();
    console.log(mode+' interaction checks passed');
  }

  async function runStorySuite(){
    if(process.env.CHECK_DIST)return;
    const storyContext=await browser.newContext({viewport:{width:1100,height:780}});
    const storyErrors=[];
    async function openStoryPage(){
      const page=await storyContext.newPage();
      page.on('pageerror',error=>storyErrors.push(error.message));
      await page.addInitScript(()=>localStorage.setItem('purdue-pete','off'));
      await page.goto('http://127.0.0.1:'+port);
      const start=page.locator('#story-start:not(:disabled)');
      await start.waitFor({timeout:startupTimeout});
      await start.click();
      return {page,setup:page.locator('#story-setup'),journal:page.locator('#story-journal')};
    }
    let {page:storyPage,setup,journal}=await openStoryPage();
    await setup.getByLabel('Name').fill('Harper');
    const choices=setup.locator('#story-profile select[name=gender]');
    assert.deepEqual(await choices.locator('option:enabled').allTextContents(),['Man','Woman']);
    await choices.selectOption('Man');
    await setup.getByLabel('Major').selectOption('cm');
    await setup.getByLabel('Residence hall').selectOption('Shreve Hall');
    await storyPage.screenshot({path:`labs/story-desktop-setup.png`});
    await setup.getByRole('button',{name:'Move in'}).click();
    await storyPage.waitForFunction(()=>document.getElementById('place').textContent==='Shreve Hall');
    assert.ok(await storyPage.locator('#chat-button').isHidden());
    await storyPage.keyboard.press('KeyL');
    await journal.getByRole('heading',{name:'Campus Writing'}).waitFor();
    await journal.getByRole('button',{name:'Walking directions',exact:true}).click();
    await storyPage.locator('#nav-guide').waitFor();
    assert.equal(await storyPage.locator('#nav-place').textContent(),'Stewart Center');
    await storyPage.locator('#story-button').click();
    await journal.getByRole('button',{name:'Attend lecture'}).click();
    const lecture=storyPage.locator('#story-lecture');
    await lecture.getByRole('heading',{name:'Campus Writing'}).waitFor();
    await lecture.getByText('Everyone knows this café is always crowded.',{exact:true}).click();
    await lecture.getByRole('button',{name:'Check answer'}).click();
    await lecture.getByRole('status').getByText(/Try again/).waitFor();
    assert.equal(await storyPage.evaluate(key=>JSON.parse(localStorage.getItem(key)).step,storyKey),0);
    await storyPage.screenshot({path:`labs/story-desktop-lecture.png`});
    await lecture.getByText('The counter served 42 customers between noon and 12:30 on Tuesday.',{exact:true}).click();
    await lecture.getByRole('button',{name:'Check answer'}).click();
    await journal.getByText(/Correct. Lecture credit earned/).waitFor();
    await journal.locator('#story-warp').click();
    await storyPage.locator('#story-button').click();
    await journal.getByText('Observations and attributable sources',{exact:true}).click();
    await journal.getByRole('button',{name:'Submit answer'}).click();
    await journal.locator('#story-warp').click();
    await storyPage.locator('#story-button').click();
    await journal.getByText('Connect each claim to specific evidence',{exact:true}).click();
    await journal.getByRole('button',{name:'Submit answer'}).click();
    await journal.getByRole('heading',{name:'Construction Estimating'}).waitFor();
    assert.equal(await journal.locator('#story-credits').textContent(),'3 / 24');
    await storyPage.screenshot({path:`labs/story-desktop-journal.png`});
    assert.equal(await journal.getByRole('button',{name:/rush|accept bid/i}).count(),0);
    if(!process.env.CHECK_DIST){
      await journal.getByRole('button',{name:'Close'}).click();
      await storyPage.evaluate(()=>campusDebug.approachStudent());
      await storyPage.locator('#student-talk').click();
      await storyPage.locator('#student-reply').waitFor();
      assert.equal(await storyPage.locator('#student-rush').count(),0);
    }
    await storyPage.evaluate(key=>{
      const saved=JSON.parse(localStorage.getItem(key));
      saved.gender='Nonbinary';
      saved.rush={status:'joined',house:'Chi Omega',contacts:1};
      localStorage.setItem(key,JSON.stringify(saved));
    },storyKey);
    await storyPage.close();
    ({page:storyPage,setup,journal}=await openStoryPage());
    const resumeGender=setup.locator('#story-resume select[name=gender]');
    assert.deepEqual(await resumeGender.locator('option:enabled').allTextContents(),['Man','Woman']);
    await resumeGender.selectOption('Woman');
    await setup.getByRole('button',{name:'Continue story',exact:true}).click();
    await storyPage.locator('#story-button').click();
    assert.match(await journal.locator('#story-identity').textContent(),/Harper · Woman/);
    assert.equal(await journal.locator('#story-gpa').textContent(),'4.00');
    await journal.getByText('Chapter · Chi Omega',{exact:true}).waitFor();
    await storyPage.evaluate(key=>{
      const saved=JSON.parse(localStorage.getItem(key));
      saved.grades=Array(8).fill('A');saved.step=0;saved.assignmentPassed=false;
      localStorage.setItem(key,JSON.stringify(saved));
    },storyKey);
    await storyPage.close();
    ({page:storyPage,setup,journal}=await openStoryPage());
    await setup.getByRole('button',{name:'Continue story',exact:true}).click();
    await storyPage.locator('#story-button').click();
    await journal.locator('#story-warp').click();
    await storyPage.locator('#story-button').click();
    await journal.getByRole('button',{name:'Attend commencement'}).click();
    await journal.getByRole('heading',{name:'Graduated'}).waitFor();
    assert.deepEqual(storyErrors,[]);
    await storyContext.close();
    console.log('Story Mode checks passed');
  }

  async function runMultiplayerSuite(){
  const first=await testContext({viewport:{width:1040,height:700}});
  const second=await testContext({viewport:{width:1040,height:700}});
  const [a,b]=await Promise.all([first.newPage(),second.newPage()]);
  const errors=[];
  for(const tab of [a,b]){
    tab.on('pageerror',error=>errors.push(error.message));
    tab.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
    await tab.addInitScript(time=>{
      const system=Date.now;
      const start=system();
      Date.now=()=>time+system()-start;
    },snowyTime);
  }
  try {
    for (const tab of [a,b]){
      await tab.goto('http://127.0.0.1:'+port);
      await tab.locator('#play-online:not(:disabled)').waitFor({timeout:startupTimeout});
    }
    await a.locator('#title-major').selectOption('cm');
    await Promise.all([
      a.getByRole('button',{name:'Play online'}).click({timeout:45000}),
      b.getByRole('button',{name:'Play online'}).click({timeout:45000}),
    ]);
    await Promise.all([a,b].map(tab=>tab.getByText('Online · 2 players').waitFor()));
    for(const tab of [a,b]){
      await tab.getByText('Squirrels 0/100',{exact:true}).waitFor();
    }
    if(!process.env.CHECK_DIST){
      const initial=await b.evaluate(()=>campusDebug.climate().clock);
      await b.evaluate(()=>{
        campusDebug.aim(0);
        window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}));
        campusDebug.advance(1.35);
        window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}));
      });
      await b.waitForFunction(start=>campusDebug.climate().clock>start+.003,initial);
      const target=await b.evaluate(()=>campusDebug.position());
      await a.evaluate(([x,,z])=>{
        const [fromX,,fromZ]=campusDebug.position();
        campusDebug.setWeather('snow');
        campusDebug.aim(Math.atan2(x-fromX,fromZ-z),0);
      },target);
      await b.evaluate(()=>campusDebug.setWeather('snow'));
      await a.locator('#throw-hint').waitFor();
      await a.keyboard.press('KeyX');
      await b.getByText('You got hit by a snowball',{exact:true}).waitFor({timeout:10000});
      await a.getByText('Snowball hit!',{exact:true}).waitFor();
      await a.screenshot({path:'labs/snowball-multiplayer.png'});
    }
    if(!process.env.CHECK_DIST){
      await a.keyboard.press('KeyZ');
      await b.waitForFunction(flag=>campusDebug.emotes().remote[0]===flag,crouchFlag);
      await a.keyboard.press('KeyJ');
      await b.waitForFunction(flag=>campusDebug.emotes().remote[0]===flag,crouchFlag|punchFlag);
      await b.waitForFunction(flag=>campusDebug.emotes().remote[0]===flag,crouchFlag);
      await a.keyboard.press('KeyZ');
      await b.waitForFunction(()=>campusDebug.emotes().remote[0]===0);
    }
    if(!process.env.CHECK_DIST){
      await a.evaluate(()=>{campusDebug.aim(0,-.50);campusDebug.step(2);});
      await createPainting(a);
      await Promise.all([a,b].map(tab=>tab.waitForFunction(()=>campusDebug.worldEffects().paintRendered===1)));
      await a.evaluate(()=>{campusDebug.encounter(true);campusDebug.advance(.05);});
      await b.waitForFunction(()=>campusDebug.worldEffects().paint===0);
      await a.locator('#pete-retry').click();
    }
    await a.keyboard.press('KeyT');
    await b.locator('#chat-button').click();
    const sample='<b>Meet at WALC?</b>';
    await a.locator('#chat-draft').fill(sample);
    await a.locator('#chat-draft').press('Enter');
    await b.locator('#chat-log').getByText(sample,{exact:true}).waitFor();
    await a.locator('#chat-log').getByText(sample,{exact:true}).waitFor();
    assert.equal(await b.locator('#chat-log .chat-body b').count(),0);
    assert.match(await b.locator('#chat-log strong').textContent(),/Boiler [a-f0-9]+ · Construction Management/);
    await b.locator('#chat-draft').fill('At the front doors.');
    await b.getByRole('button',{name:'Send',exact:true}).click();
    await a.locator('#chat-log').getByText('At the front doors.',{exact:true}).waitFor();
    await a.screenshot({path:'labs/campus-chat.png'});
    await b.getByRole('button',{name:/Mute Boiler/}).click();
    await b.locator('#chat-log').getByText(sample,{exact:true}).waitFor({state:'hidden'});
    await b.getByRole('button',{name:'Unmute players'}).waitFor();
    await a.locator('#chat [data-close]').click();
    await b.locator('#chat [data-close]').click();
    if(!process.env.CHECK_DIST){
      const inventory=await a.evaluate(()=>campusDebug.squirrels());
      assert.deepEqual(inventory,{total:100,found:0});
      await a.evaluate(()=>campusDebug.approachSquirrel());
      await a.locator('#squirrel-collect').waitFor();
      await a.screenshot({path:'labs/campus-squirrel.png'});
      await a.keyboard.press('KeyK');
      await a.getByText('Squirrels 1/100',{exact:true}).waitFor();
      assert.equal(await b.locator('#squirrel-score').textContent(),'Squirrels 0/100');
      assert.equal(await a.evaluate(()=>{
        campusDebug.travel('Engineering Mall');
        const began=campusDebug.encounter(true);
        campusDebug.advance(.1);
        return began;
      }),true);
      assert.equal(await a.evaluate(()=>campusDebug.threat().phase),'caught');
      await a.locator('#pete-caught').waitFor();
      await a.locator('#pete-retry').click();
    }
    await second.close();
    await a.getByText('Online · waiting for players',{exact:true}).waitFor();
    assert.deepEqual(errors,[]);
    console.log('Two-browser multiplayer checks passed');
  } finally {
    await Promise.all([first.close(),second.close()]);
  }
  }

  // Hosted runners share rendering resources. Give each suite an uncontended browser.
  await runViewportSuite(false);
  if(process.env.CI){
    await runViewportSuite(true);
    await runStorySuite();
    await runMultiplayerSuite();
  }else{
    await Promise.all([runViewportSuite(true),runStorySuite(),runMultiplayerSuite()]);
  }
} finally {
  await browser?.close();
  server.kill();
}
