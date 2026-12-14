'use strict';
// Simulated DOM tests. No game access, Windows input or persistent browser data.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {JSDOM,VirtualConsole}=require('jsdom');
const S=require('../src/ui/engine.js');
const source=name=>fs.readFileSync(path.join(__dirname,'../src/ui',name),'utf8');
const errors=[];
const dom=new JSDOM(source('index.html'),{url:'https://gomez.invalid/',runScripts:'outside-only',virtualConsole:new VirtualConsole().on('jsdomError',e=>errors.push(e))});
const w=dom.window,d=w.document,$=k=>d.querySelector(k),$$=k=>Array.from(d.querySelectorAll(k));
const players=Array.from({length:63},(_,i)=>({
  id:100+i,name:i===0?'Séb Test':i===1?'=export':'Player '+i,dob:'2006-01-07',ca:150-i,pa:168,nat:'England',club:i===1?null:'Town',team:0,gender:0,
  wage:i===1?-1:220,asking:-1,value:i===1?0:10000,contract:i===1?-1:0,expires:'2026-10-01',playing:3,
  height:180,pos:S.positions.map(k=>k===(i===1?'GK':'ST')?20:1),a:S.attrs.map(k=>k==='Pace'&&i?6:15)
}));
const data={meta:{club:'Town',manager:'Test',gameDate:'2026-07-06',scanned:new Date().toISOString(),count:players.length,schema:1,keys:S.attrs,positions:S.positions},players};
let receive,posted=[],csv;
w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};w.HTMLDialogElement.prototype.close=function(){this.open=false;};
w.structuredClone=structuredClone;
w.chrome={webview:{postMessage:v=>posted.push(v),addEventListener:(_,fn)=>receive=fn}};
w.fetch=async()=>({ok:true,json:async()=>structuredClone(data)});
w.URL.createObjectURL=blob=>{csv=blob;return 'blob:test';};
w.Blob=Blob;w.HTMLAnchorElement.prototype.click=()=>{};
const click=sel=>{assert.ok($(sel),sel);$(sel).click();};
function input(sel,value,type='input'){const el=$(sel);assert.ok(el,sel);el.value=value;el.dispatchEvent(new w.Event(type,{bubbles:true}));}
const wait=t=>new Promise(resolve=>setTimeout(resolve,t));
const text=k=>$(k)?.textContent||'';
const count=n=>assert.equal(text('#total strong'),String(n));
for(const file of ['engine.js','app.js','panels.js'])new vm.Script(source(file),{filename:file}).runInContext(dom.getInternalVMContext());
(async()=>{
  assert.equal(posted[0],'ready');
  await receive({data:{ready:true,cached:true,running:true}});count(63);
  assert.equal($$('#grid tbody tr').length,50);
  click('[data-page="2"]');assert.equal($$('#grid tbody tr').length,13);
  click('[data-quick="My squad"]');count(62);
  click('[data-quick="Non-league"]');count(0);
  click('#reset');input('#query','seb');await wait(200);count(1);
  click('#reset');click('[data-pos="ST"]');count(62);
  click('#attributes');assert.equal($$('.attrgroup .pair').length,62);
  input('[data-range="Pace"][data-bound="0"]','25');assert.ok($('#apply').disabled);
  input('[data-range="Pace"][data-bound="0"]','12');click('#apply');count(1);
  assert.ok($('[data-sort="Pace"]'));
  click('#save');input('#searchName','My strikers');click('#store');
  click('#reset');count(63);click('#saved');click('[data-load="0"]');count(1);
  click('.playername');assert.match(text('#dialog'),/Séb Test/);assert.equal($$('.scoreline').length,62);
  click('#detailStar');click('#detailCompare');click('[data-close]');
  click('#reset');click('[data-compare="101"]');click('[data-view="compare"]');
  assert.equal($$('[data-profile]').length,2);assert.ok($('.winner'));
  click('[data-cmp="back"]');click('[data-view="stars"]');count(1);click('[data-view="search"]');count(63);
  click('[data-section="contract"]');input('[data-field="contract"]','0');count(62);
  click('#reset');click('[data-section="more"]');input('[data-field="role"]','Winger');assert.ok($('[data-sort="role"]'));
  click('#columns');click('#none');click('[data-col="pa"]');click('#apply');assert.ok($('[data-sort="pa"]'));
  click('#reset');click('#export');await wait(15);
  assert.ok(csv);const out=await csv.text();assert.match(out,/"'=export"/);assert.match(out,/Professionalism/);assert.equal(out.trim().split('\r\n').length,64);
  click('#refresh');assert.equal(posted.at(-1),'refresh');
  await receive({data:{error:'Unavailable'}});assert.match(text('#notice'),/previous read/);count(63);
  click('#attributes');await receive({data:{updated:true}});assert.ok($('#dialog').open);click('[data-close]');
  click('#date');assert.ok($('#manual'));click('[data-close]');click('#help');assert.ok($('#auto'));
  assert.deepEqual(errors,[]);console.log('UI tests passed');
})().catch(e=>{console.error(e,...errors);process.exitCode=1;}).finally(()=>w.close());

