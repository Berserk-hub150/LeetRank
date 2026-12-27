import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {render,profile,handle,loadTeam,historyFor} from '../src/core.mjs';
import {publish} from '../cli.mjs';
const a={user:'Nova',solved:10,easy:4,medium:4,hard:2,streak:3,rating:1500,rank:120,country:'Italy'};
const b={...a,user:'Sky',rank:100,rating:null};
test('handles and colors cannot inject markup or paths',()=>{
  for(const s of ['../foo','a/b','a<>','',null,'x'.repeat(41)]) assert.throws(()=>handle(s));
  assert.throws(()=>render([a],{accent:'red"'}));
  assert.throws(()=>render([a],{goal:-1}));
  assert.match(render([{...a,country:'<x>'},{...b,country:'<x>'}]).group,/&lt;X&gt;/);
});
test('ties and unavailable metrics skipped, lower rank wins',()=>{
  const f=render([a,b]);
  assert.match(f.vs,/0 : 1/);assert.match(f.group,/#2 of 2/);
  assert.equal(render([a,{...b,country:'USA'}]).group,undefined);
  assert.equal(f.followers,undefined);
  assert.match(render([a],{followers:0}).followers,/MANUAL/);
});
test('uses exact weekly baseline and deduplicates dates',()=>{
  const d='2026-02-01', e='2026-02-08';
  const base=historyFor([],a,d).rows;
  assert.equal(historyFor(base,b,e).change,null);
  assert.equal(historyFor(base,a,'2026-02-07').change,null);
  const rec=historyFor(base,{...a,solved:13,rank:115},e);
  assert.deepEqual(rec.change,{solved:3,rank:5});
  assert.equal(historyFor(rec.rows,a,e).rows.length,2);
  assert.match(render([a],{},rec.change).climb,/\+5/);
});
test('handles partial API outages and validates counts',async()=>{
  const fake=data=>async url=>({ok:url.includes('userProfile'),json:async()=>data});
  const p=await profile('Nova',fake({totalSolved:0,easySolved:0,mediumSolved:0,hardSolved:0}));
  assert.deepEqual(Object.keys(render([p])),['solved','goal','card']);
  await assert.rejects(profile('Nova',fake({totalSolved:8})));
  await assert.rejects(loadTeam(['Sky','sky']));
});
test('failed refresh leaves existing SVG intact and changed config removes stale files',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'leet-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const config={users:['Nova']};
  const first=await publish({...config,followers:9},dir,async()=>a);
  await assert.rejects(publish(config,dir,async()=>({...a,streak:null})));
  await assert.rejects(publish(config,dir,async()=>{throw Error('offline')}));
  assert.equal(await readFile(join(dir,'card.svg'),'utf8'),first.card+'\n');
  await publish(config,dir,async()=>a);
  await assert.rejects(readFile(join(dir,'followers.svg')));
});
