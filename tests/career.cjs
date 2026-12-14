'use strict';
const fs=require('node:fs'), path=require('node:path'), strict=require('node:assert/strict'), s=require('../src/ui/engine.js');
const file=path.join(process.env.LOCALAPPDATA,'FM Gomez','players-v1.json');
console.time('Index');
const db=s.create(JSON.parse(fs.readFileSync(file)));
console.timeEnd('Index');
const {meta,players,idx,query,day}=db;
console.log({day,count:meta.count,attributes:meta.keys.length});
strict.equal(idx.size,meta.count);
strict.ok(players.every(p=>p.a.length===meta.keys.length&&p.a.every(v=>v>=0&&v<=20)&&p.pos.length===15&&p.ca>0&&p.pa>=p.ca&&p.pa<=200));
for(const name of ['All players','My squad','Likely to sign','Non-league','Free agents','For loan','Listed','Expiring','Wonderkids','High growth']){
  const {f,sort}=s.preset(name);
  const start=performance.now(), matches=query(f,sort);
  console.log(name,matches.length, Math.round(performance.now()-start)+'ms');
  if(name==='My squad')strict.ok(matches.every(p=>p.club===meta.club));
  if(name==='Free agents')strict.ok(matches.every(p=>!p.club&&!p.owner&&!p.deal));
  if(name==='Wonderkids')strict.ok(matches.every(p=>p.age<=21&&p.pa>=150));
  if(name==='Likely to sign')strict.ok(matches.every(p=>p.sign>=55&&p.club!==meta.club));
  if(name==='High growth')strict.ok(matches.every(p=>p.age<=21&&p.growth>=85&&p.pa>=120));
}
const f=s.filters();
f.pos=['ST'];f.ranges={ca:['50','100'],Pace:['10',''],Finishing:['9',''],InjuryProneness:['','12']};
const r=query(f,{key:'Pace',desc:true});
strict.equal(r.length,players.filter(p=>p.pos[12]>=15&&p.ca>=50&&p.ca<=100&&p.a[db.A.Pace]>=10&&p.a[db.A.Finishing]>=9&&p.a[db.A.InjuryProneness]>=1&&p.a[db.A.InjuryProneness]<=12).length);
strict.ok(r.every((p,i)=>!i||p.a[db.A.Pace]<=r[i-1].a[db.A.Pace]));
console.log('Striker filter',r.length);
console.log('Contract types', Object.entries(Object.groupBy(players,p=>p.contract)).map(([k,p])=>[k,p.length]));
console.log('Asking prices',players.filter(p=>p.asking!=null).length, 'age range',Math.min(...players.map(p=>p.age??99).slice(0,100000)), 'max caps',players.reduce((m,p)=>Math.max(m,p.caps),0));
if(meta.revision>=2){
  const born=players.filter(p=>p.born!=null).length;
  console.log('Birthplaces',born,'of',players.length,'places',meta.places.length);
  strict.ok(born>players.length*.9);
  strict.ok(players.every(p=>p.growth==null||(p.growth>=0&&p.growth<=99)));
  strict.ok(players.every(p=>p.sign==null||(p.sign>=1&&p.sign<=99)));
  for(const [k,v] of [['city','Nottingham'],['region','Midlands'],['region','Basque Country'],['region','Canary Islands']]){
    const r=query({...s.filters(),[k]:v},{key:'ca',desc:true});console.log('Born',k,v,r.length);strict.ok(r.length>0);
  }
}
console.log('Passed');

