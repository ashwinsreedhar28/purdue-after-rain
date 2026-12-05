import assert from 'node:assert/strict';
import { advanceIm, createImMatch, imBall, imCourts, imInput, soloImOpponent } from '../src/im-rules.js';
import { imMatches } from '../server/im-matches.js';

const courtPlayer=(id,sport)=>{
  const {x,z}=imCourts[sport];
  return {id,position:[x,0,z]};
};

const tennis=createImMatch('tennis',10000);
imInput(tennis,0,0,0,true,10663);
assert.equal(tennis.event,'Serve');
const attempted=tennis.flight;
const intercept=attempted.end-80;
Object.assign(tennis.players[1],imBall(tennis,intercept));
imInput(tennis,1,0,0,true,intercept);
assert.equal(tennis.event,'Return');
assert.equal(tennis.flight.hitter,1);
advanceIm(tennis,tennis.flight.end+200);
assert.deepEqual(tennis.score,[0,1]);
for(let point=0;point<6;point++){
  const now=tennis.ready+5;
  imInput(tennis,0,0,0,true,now);
  const end=tennis.flight.end;
  Object.assign(tennis.players[1],imBall(tennis,end-85));
  imInput(tennis,1,0,0,true,end-85);
  advanceIm(tennis,tennis.flight.end+200);
}
assert.equal(tennis.winner,1);

const basketball=createImMatch('basketball',10000);
imInput(basketball,0,0,0,true,10663);
advanceIm(basketball,11300);
assert.deepEqual(basketball.score,[2,0]);
for(let now=11325;now<15800;now+=25)soloImOpponent(basketball,now);
assert.ok(basketball.score[1]>0);

const inbox=new Map();
const {handle,leave}=imMatches((id,packet)=>inbox.set(id,structuredClone(packet)));
const a=courtPlayer('a','tennis'),b=courtPlayer('b','tennis'),c=courtPlayer('c','basketball');
assert.equal(handle(['im','join','basketball'],a,10000),false);
assert.equal(inbox.get('a')[0],'im-end');
assert.equal(handle(['im','join','tennis'],a,10000),true);
assert.equal(inbox.get('a')[0],'im-wait');
assert.equal(handle(['im','join','basketball'],c,10100),true);
assert.equal(inbox.get('c')[0],'im-wait');
assert.equal(handle(['im','join','tennis'],b,10200),true);
assert.equal(inbox.get('a')[1],0);
assert.equal(inbox.get('b')[1],1);
assert.equal(handle(['im','input',null,0,0,true],a,10860),true);
assert.equal(inbox.get('b')[2].flight.hitter,0);
assert.equal(handle(['im','input',null,8,0,false],b,10900),false);
leave('b');
assert.deepEqual(inbox.get('a'),['im-end','Your opponent left']);
assert.equal(inbox.get('c')[0],'im-wait');
const d=courtPlayer('d','basketball');
assert.equal(handle(['im','join','basketball'],d,11100),true);
assert.equal(handle(['im','input',null,0,0,true],c,11913),true);
assert.equal(handle(['im','input',null,0,0,false],d,12550),true);
assert.deepEqual(inbox.get('d')[2].score,[2,0]);
console.log('Intramural rules, opponents, court queues and scoring passed.');
