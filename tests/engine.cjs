const assert = require('node:assert/strict');
const s = require('../src/ui/engine.js');
assert.equal(s.attrs.length,62);
assert.equal(new Set(s.attrs).size,62);
assert.equal(Object.keys(s.roles).length,18);
for(const keys of Object.values(s.roles)) {
  assert.equal(keys.length,8);
  assert.ok(keys.every(k=>s.attrs.includes(k)));
}
assert.equal(s.ageAt('2000-07-07','2026-07-06'),25);
assert.equal(s.ageAt('2000-07-06','2026-07-06'),26);
assert.equal(s.plusMonths('2027-08-31',6),'2028-02-29');
assert.equal(s.plusMonths('2026-08-31',6),'2027-02-28');
assert.equal(s.amount('£1.25M'),1250000);
assert.equal(s.amount('2.5 k'),2500);
assert.equal(s.amount('0'),0);
assert.equal(s.amount(''),null);
assert.ok(Number.isNaN(s.amount('early')));
assert.equal(s.tidy('Gómez'), 'gomez');
assert.equal(s.csv('=2+2'),"\"'=2+2\"");
const mk=(id,other)=>({id,name:'José '+id,club:'FC Test',nat:'England',ca:65,pa:100,gender:0,dob:'2004-02-12',wage:200,contract:0,
  a:s.attrs.map(k=>k==='Pace'?11:15),pos:s.positions.map(k=>k==='ST'?20:k==='AML'?15:1),...other});
const players=[mk(1,{wage:-1,club:null,contract:-1}),mk(2,{wage:0,expires:'2027-01-06'}),mk(3,{expires:'2027-01-07',ca:75,owner:'Owned elsewhere'})];
const db=s.create({meta:{count:3,schema:1,gameDate:'2026-07-06',keys:s.attrs,positions:s.positions,club:'FC Test'},players});
function query(f,sort={key:'ca',desc:true}){return db.query({...s.filters(),...f},sort).map(p=>p.id);}
assert.deepEqual(query({q:'jose',market:'free'}),[1]);
assert.deepEqual(query({market:'end6'}),[2]);
assert.deepEqual(query({scope:'mine'}),[3,2]);
assert.deepEqual(query({scope:'owned'}),[2]);
assert.deepEqual(query({ranges:{wage:['','0']}}),[2]);
assert.deepEqual(query({contract:'0'}),[3,2]);
assert.deepEqual(query({pos:['AML','ST'],allPos:true,level:20}),[]);
assert.deepEqual(query({pos:['AML','ST'],allPos:false,level:20}),[3,1,2]);
assert.deepEqual(query({ranges:{Pace:['12',''],Finishing:['15','']},allow:1}),[3,1,2]);
assert.deepEqual(query({ranges:{Pace:['12',''],Finishing:['15','']},allow:0}),[]);
assert.throws(()=>query({ranges:{ca:['80','75']}}));
assert.deepEqual(query({},{key:'wage',desc:false}),[2,3,1]);
assert.equal(db.rating(players[0],'Poacher'),73);
console.log('Engine tests passed');
