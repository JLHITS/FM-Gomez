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
// Birthplace, reputation, growth and signing (meta revision 2).
const places=[['Nottingham','East Midlands','England'],['Solihull','West Midlands','England'],['Hull','Yorkshire and the Humber','England'],['Bilbao','País Vasco','Spain'],['Tegueste','Canarias','Spain'],['Kingston','Kingston & St. Andrew','Jamaica']];
const P=(id,born,other)=>mk(id,{born,team:0,div:'League',clubRep:2400,divRep:63,rep:1500,world:900,home:2000,playing:3,...other});
const big=[P(11,0,{name:'Notts',club:'Home FC',ca:60,pa:70}),P(12,1,{name:'Soli',club:'Home FC',ca:62,pa:65}),P(13,2,{name:'Hull Lad',club:'Small FC',clubRep:1800,divRep:50,ca:55,pa:90,dob:'2008-01-01'}),
  P(14,3,{name:'Basque',club:'Away FC',ca:58,pa:58,nat:'Spain'}),P(15,4,{name:'Canary',club:null,clubRep:0,ca:50,pa:52,nat:'Spain'}),P(16,5,{name:'Old',club:'Away FC',ca:40,pa:120,dob:'1990-01-01',nat:'England',full:'Old Full Name'}),
  P(17,null,{name:'Nowhere',club:'Away FC',ca:150,pa:160,rep:7000,clubRep:8000,divRep:180,wage:50000})];
const db2=s.create({meta:{count:big.length,schema:1,revision:2,gameDate:'2026-07-06',keys:s.attrs,positions:s.positions,club:'Home FC',clubRep:2400,places},players:big});
const q2=(f,sort={key:'id',desc:false})=>db2.query({...s.filters(),...f},sort).map(p=>p.id);
assert.deepEqual(q2({city:'Nottingham'}),[11]);
assert.deepEqual(q2({city:'Hull'}),[13]);                 // a known city matches exactly, not Solihull
assert.deepEqual(q2({city:'notting, hull'}),[11,13]);
assert.deepEqual(q2({region:'Midlands'}),[11,12]);         // word start: East and West Midlands
assert.deepEqual(q2({region:'Basque Country'}),[14]);      // English alias for País Vasco
assert.deepEqual(q2({region:'canary'}),[15]);
assert.deepEqual(q2({birthNat:'Spain'}),[14,15]);
assert.deepEqual(q2({birthNat:'England',region:'north west'}),[]);
assert.equal(db2.get(big[0],'birth'),'Nottingham');assert.equal(db2.get(big[6],'region'),null);
assert.deepEqual(q2({ranges:{home:['1500','']},q:'full name'}),[16]);  // full names are searchable
assert.deepEqual(q2({ranges:{divRep:['100','']}}),[17]);
assert.equal(db2.idx.get(14).growth,null);                 // at potential
assert.equal(db2.idx.get(16).growth,0);                    // past development age
assert.ok(db2.idx.get(13).growth>50&&db2.idx.get(13).gain>0);
assert.equal(db2.idx.get(11).sign,null);                   // already at your club
assert.ok(db2.idx.get(17).sign<5);                         // far too good and too expensive
assert.ok(db2.idx.get(15).sign<=5);                        // non-UK player, non-league club: no work permit
assert.ok(db2.idx.get(13).sign>=55);
assert.deepEqual(q2({likely:true}),q2({}).filter(id=>db2.idx.get(id).sign>=55));
assert.ok(db2.signing(big[6]).factors.some(([k])=>k==='Ability'));
console.log('Engine tests passed');
