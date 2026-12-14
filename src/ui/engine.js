'use strict';
const Scout = (() => {
  const groups = {
    Technical:'Corners Crossing Dribbling Finishing FirstTouch FreeKicks Heading LongShots LongThrows Marking Passing PenaltyTaking Tackling Technique',
    Mental:'Aggression Anticipation Bravery Composure Concentration Decisions Determination Flair Leadership OffTheBall Positioning Teamwork Vision WorkRate',
    Physical:'Acceleration Agility Balance JumpingReach NaturalFitness Pace Stamina Strength',
    Goalkeeping:'AerialReach CommandOfArea Communication Eccentricity Handling Kicking OneOnOnes Punching Reflexes RushingOut Throwing',
    Hidden:'Consistency ImportantMatches InjuryProneness Versatility Dirtiness',
    Personality:'Adaptability Ambition Controversy Loyalty Pressure Professionalism Sportsmanship Temperament',
    Feet:'LeftFoot RightFoot'
  };
  for(const k in groups) groups[k]=groups[k].split(' ');
  const attrs=Object.values(groups).flat();
  const titles = {
    OffTheBall:'Off the ball', OneOnOnes:'One on ones', CommandOfArea:'Command of area', Punching:'Tendency to punch',
    RushingOut:'Rushing out', FreeKicks:'Free kick taking', ca:'Current ability', pa:'Potential ability', room:'PA minus CA',
    role:'Role fit', value:'Value (£)', asking:'Asking price (£)', wage:'Wage (£/wk)', height:'Height (cm)', age:'Age',
    rep:'Current reputation', world:'World reputation', home:'Home reputation', clubRep:'Club reputation', divRep:'Division reputation',
    caps:'International caps', goals:'International goals',
    id:'Player ID', name:'Name', full:'Full name', club:'Club', owner:'Parent club', nat:'Nationality', div:'Division', position:'Position', foot:'Preferred foot',
    gender:'Database', team:'Squad', contract:'Contract type', playing:'Playing time', signed:'Signed', expires:'Contract expiry', status:'Transfer status',
    deal:'Agreed transfer', when:'Transfer date', dob:'Date of birth', shirt:'Squad number', months:'Months remaining',
    birth:'Place of birth', region:'Birth region', birthNat:'Country of birth',
    growth:'Growth', gain:'Expected CA gain', sign:'Likely to sign'
  };
  const label = k => titles[k] || k.replace(/([a-z])([A-Z])/g,(_,a,b)=>a+' '+b.toLowerCase());
  const positions = ['GK','SW','DL','DC','DR','DM','ML','MC','MR','AML','AMC','AMR','ST','WBL','WBR'];
  const fullPos = {GK:'Goalkeeper',SW:'Sweeper',DL:'Left-back',DC:'Centre-back',DR:'Right-back',DM:'Defensive midfielder',ML:'Left midfielder',MC:'Central midfielder',MR:'Right midfielder',AML:'Attacking midfielder, left',AMC:'Attacking midfielder, centre',AMR:'Attacking midfielder, right',ST:'Striker',WBL:'Left wing-back',WBR:'Right wing-back'};
  const roles = {
    'Goalkeeper':'Reflexes Handling OneOnOnes Positioning AerialReach CommandOfArea Concentration Agility',
    'Sweeper keeper':'Reflexes OneOnOnes RushingOut Anticipation Passing Kicking Decisions Acceleration',
    'Centre-back':'Marking Tackling Heading Positioning JumpingReach Strength Concentration Pace',
    'Ball-playing defender':'Marking Tackling Positioning Passing Composure Decisions JumpingReach Pace',
    'Full-back':'Tackling Positioning Marking Pace Acceleration Stamina WorkRate Crossing',
    'Wing-back':'Crossing Dribbling Pace Acceleration Stamina WorkRate OffTheBall Tackling',
    'Anchor':'Positioning Marking Tackling Anticipation Strength Concentration Teamwork Decisions',
    'Ball winner':'Tackling Aggression WorkRate Stamina Bravery Anticipation Strength Teamwork',
    'Deep-lying playmaker':'Passing Vision FirstTouch Decisions Composure Technique Teamwork Positioning',
    'Box-to-box midfielder':'Stamina WorkRate Teamwork Passing Tackling OffTheBall Decisions Pace',
    'Advanced playmaker':'Vision Passing Technique FirstTouch Decisions Flair Dribbling Composure',
    'Attacking midfielder':'Passing Vision FirstTouch Technique OffTheBall Dribbling Finishing Acceleration',
    'Winger':'Crossing Dribbling Acceleration Pace Agility Technique OffTheBall Flair',
    'Inside forward':'Dribbling Acceleration Pace Finishing OffTheBall Technique Composure FirstTouch',
    'Advanced forward':'Pace Acceleration Finishing OffTheBall Composure Anticipation FirstTouch Dribbling',
    'Target forward':'JumpingReach Strength Heading Bravery Teamwork Balance FirstTouch Finishing',
    'Poacher':'Finishing Composure Anticipation OffTheBall Acceleration Pace FirstTouch Decisions',
    'Deep-lying forward':'Passing Vision FirstTouch Teamwork Technique Balance Strength Composure'
  };
  for(const k in roles) roles[k]=roles[k].split(' ');
  const contracts={0:'Part-time',1:'Full-time',2:'Amateur',3:'Youth',4:'Non-contract',10:'Senior minimum',11:'Senior (MLS)'};
  const playing={1:'Star player',2:'Important player',3:'Regular starter',4:'Squad player',5:'Impact sub',6:'Fringe player',7:'Emergency backup'};
  const footName=(l,r)=>l>=14&&r>=14?'Both':l>r?'Left':r?'Right':'';
  const tidy = s => (s??'').toString().toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('ø','o').replaceAll('ł','l').replaceAll('æ','ae').replaceAll('đ','d').replaceAll('ß','ss').replace(/['’.-]/g,'').trim();
  // Place names: hyphens and slashes become spaces so "North West" finds "North-West".
  const placeKey = s => tidy(String(s??'').replace(/[-–/]/g,' ')).replace(/[()]/g,'').replace(/\s+/g,' ').trim();
  // FM stores many regions in the local language. English names map to them.
  const aliases = {
    'basque country':['pais vasco'],'basque':['pais vasco'],'euskadi':['pais vasco'],'canary islands':['canarias'],'canaries':['canarias'],'tenerife':['canarias'],'gran canaria':['canarias'],
    'catalonia':['cataluna'],'andalusia':['andalucia'],'balearic islands':['baleares'],'balearics':['baleares'],'majorca':['baleares'],'mallorca':['baleares'],
    'castile':['castilla'],'navarre':['navarra'],'valencian community':['comunidad valenciana'],'aragon':['aragon'],
    'lombardy':['lombardia'],'tuscany':['toscana'],'sicily':['sicilia'],'sardinia':['sardegna'],'piedmont':['piemonte'],'apulia':['puglia'],'aosta valley':['valle daosta'],'south tyrol':['trentino alto adige'],
    'bavaria':['bayern'],'north rhine westphalia':['nordrhein westfalen'],'lower saxony':['niedersachsen'],'saxony':['sachsen'],'hesse':['hessen'],'thuringia':['thuringen'],'rhineland palatinate':['rheinland pfalz'],'saxony anhalt':['sachsen anhalt'],
    'brittany':['bretagne'],'normandy':['normandie'],'corsica':['corse'],'paris':['ile de france'],
    'azores':['regiao autonoma dos acores'],'madeira':['regiao autonoma da madeira'],'lisbon':['area metropolitana de lisboa'],'oporto':['area metropolitana de porto'],
    'north holland':['noord holland'],'south holland':['zuid holland'],'north brabant':['noord brabant'],'frisia':['friesland'],
    'flanders':['oost vlaanderen','west vlaanderen','vlaams brabant'],'antwerp':['antwerpen'],'wallonia':['brabant wallon','hainaut','liege','namur','luxembourg'],
    'geneva':['geneve'],'lucerne':['luzern'],
    'silesia':['slaskie'],'masovia':['mazowieckie'],'lesser poland':['malopolskie'],'greater poland':['wielkopolskie'],'pomerania':['pomorskie'],
    'midlands':['east midlands','west midlands'],'yorkshire':['yorkshire and the humber'],'home counties':['south east','east of england']
  };
  const aliasNames=['Basque Country','Canary Islands','Catalonia','Andalusia','Balearic Islands','Castile','Navarre','Lombardy','Tuscany','Sicily','Sardinia','Piedmont','Apulia','Bavaria','North Rhine-Westphalia','Lower Saxony','Saxony','Hesse','Thuringia','Brittany','Normandy','Corsica','Azores','Madeira','Lisbon','Flanders','Wallonia','Silesia','Midlands','Yorkshire'];
  const placeTerms=text=>String(text??'').split(/[,;]/).map(placeKey).filter(Boolean);
  function expand(term){
    const out=new Set([term]);
    for(const [k,v] of Object.entries(aliases))if(k===term||(term.length>=4&&k.startsWith(term)))for(const t of v)out.add(t);
    return [...out];
  }
  // A known name matches exactly ("Hull" is not "Solihull"); a partial name matches at a word start.
  function placeMatcher(text,known){
    const terms=placeTerms(text).flatMap(expand);
    if(!terms.length)return null;
    return key=>!!key&&terms.some(t=>known.has(t)?key===t:(key===t||key.startsWith(t)||key.includes(' '+t)));
  }
  const filters=()=>({q:'',club:'',nat:'',div:'',owner:'',deal:'',scope:'',team:'',gender:'',foot:'',market:'',contract:'',playing:'',until:'',after:'',noDeal:false,noLoan:false,role:'',pos:[],level:15,allPos:false,ranges:{},allow:0,city:'',region:'',birthNat:'',likely:false});
  const amount=s=>{
    if(s==null||s==='') return null;
    const m=String(s).toLowerCase().replace(/[£,\s]/g,'').match(/^(\d+(?:\.\d+)?)([km]?)$/);
    return m ? Math.round(Number(m[1])*({k:1e3,m:1e6}[m[2]]||1)) : NaN;
  };
  const ageAt=(dob,day)=>dob&&day?Number(day.slice(0,4))-Number(dob.slice(0,4))-(day.slice(5)<dob.slice(5)?1:0):null;
  function plusMonths(day,months){
    const [y,m,d]=day.split('-').map(Number);
    const end=new Date(Date.UTC(y,m+months,0)).getUTCDate();
    return new Date(Date.UTC(y,m-1+months,Math.min(d,end))).toISOString().slice(0,10);
  }
  const monthsBetween=(from,to)=>{
    if(!from||!to)return null;
    const [y1,m1,d1]=from.split('-').map(Number),[y2,m2,d2]=to.split('-').map(Number);
    return (y2-y1)*12+(m2-m1)+(d2-d1)/31;
  };
  const teamName = t => t<0?'':t===0?'First team':t>=10?'Youth':'Reserves';
  const status=p=>[!p.club&&!p.owner?'Free agent':'',p.listed?'Listed':'',p.loanListed?'Loan listed':'',p.owner?'On loan':'',p.nfs?'Not for sale':'',p.release?'For release':'',p.deal?'Moving':''].filter(Boolean).join(' · ');
  const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
  const band=(v,steps)=>{for(const [max,out] of steps)if(v<=max)return out;return steps.at(-1)[1];};

  // Growth: how likely a player is to grow into the gap between CA and PA, 0-100.
  // Genie Scout's 1-10 "Progress Rate" is unpublished; this model follows FM-Arena and
  // FMStats test data (FM22-FM24): age and the size of the gap come first, then
  // Professionalism, Ambition, minutes and Determination. See README for sources.
  const capByAge=[[16,130],[17,115],[18,95],[19,78],[20,64],[21,50],[22,36],[23,26],[24,16],[25,9],[26,4],[27,1],[999,0]];
  const growthLabel=g=>g==null?'':g>=80?'Very high':g>=60?'High':g>=40?'Moderate':g>=20?'Low':'Very low';
  function growthModel(p,A){
    const gap=p.pa-p.ca;
    if(p.age==null)return {score:null,note:'Unknown age'};
    if(gap<=2)return {score:null,gain:0,note:'At potential'};
    const keeper=p.pos[0]>=15;
    const age=keeper?p.age-2:p.age;
    const cap=band(age,capByAge);
    if(!cap)return {score:0,gain:0,note:'Past development age',factors:[]};
    const val=k=>p.a[A[k]]||10;
    const prof=val('Professionalism'),amb=val('Ambition'),det=val('Determination');
    const fProf=band(prof,[[5,.55],[9,.8],[13,1],[16,1.15],[19,1.25],[20,1.35]]);
    const fAmb=band(amb,[[5,.7],[9,.85],[13,1],[17,1.1],[20,1.2]]);
    const fDet=band(det,[[5,.75],[9,.92],[14,1],[20,1.05]]);
    const youth=p.team>=10||(p.team>0&&p.age<=20);
    let mins={1:1,2:1,3:1,4:.8,5:.6,6:.45,7:.3}[p.playing]??(p.playing<0||!p.club?.5:.6);
    if(youth&&p.age<=20)mins=Math.max(mins,.7);
    const minEff=p.age<=18?.85+.15*mins:p.age<=20?.5+.5*mins:.15+.85*mins;
    const fit=1-.012*Math.max(0,val('InjuryProneness')-8)-.004*Math.max(0,12-val('NaturalFitness'));
    const level=.95+.1*Math.min(p.clubRep||0,8000)/8000;
    const expected=cap*fProf*fAmb*fDet*minEff*fit*level;
    // Most players stall around 85% of PA (FM24 tests found a hidden ceiling of 0.70-1.00 x PA),
    // so reaching PA needs the gap plus that typical shortfall. Floor small gaps at 10.
    const needed=Math.max(gap,10)+.15*p.pa;
    let score=Math.round(100*(1-Math.exp(-1.2*expected/needed)));
    if(prof<=5)score=Math.min(score,35);
    if(val('Controversy')>=15)score-=3;
    score=clamp(score,0,99);
    const factors=[
      ['Age window',age<=20?'Prime development years':age<=23?'Still developing':'Late development',cap/130],
      ['Professionalism '+prof,fProf>=1.15?'Helps strongly':fProf<1?'Holds him back':'Neutral',fProf/1.35],
      ['Ambition '+amb,fAmb>=1.1?'Helps':fAmb<1?'Holds him back':'Neutral',fAmb/1.2],
      ['Determination '+det,fDet>1?'Small boost':fDet<1?'Holds him back':'Neutral',fDet/1.05],
      ['Minutes',mins>=1?'Regular football':mins>=.7?'Some football':'Limited football',minEff],
      ['Durability',fit>=.97?'No concerns':'Injury risk slows growth',fit]
    ];
    return {score,gain:Math.min(gap,Math.round(expected)),note:growthLabel(score),factors};
  }

  // Likely to sign: an estimate of whether a player would join your club, 0-100.
  // Modelled on an FM27 analysis of the transfer-interest routine (FM-Arena, Dec 2026):
  // ability against your squad, club and league reputation, the role you can offer,
  // wages, loyalty, availability and work permits, summed in thousands of FM's
  // interest points and mapped to 0-100. FM also uses things this reader cannot see
  // (favoured clubs, days since he joined, budgets, the selling club's stance).
  const signLabel=s=>s==null?'':s>=75?'Very likely':s>=55?'Likely':s>=35?'Possible':s>=15?'Unlikely':'Very unlikely';
  const uk=new Set(['England','Scotland','Wales','Northern Ireland','Ireland','Republic of Ireland']);
  const roleLevel={1:7,2:6,3:5,4:4,5:3,6:2,7:1};
  const roleName={7:'star player',6:'important player',5:'regular starter',4:'squad player',3:'impact sub',2:'fringe player',1:'backup'};
  function signContext(meta,players){
    if(!meta.club)return null;
    const mine=players.filter(p=>p.club===meta.club);
    const first=mine.some(p=>p.team===0)?mine.filter(p=>p.team===0):mine;
    if(!first.length)return null;
    const reps=first.map(p=>p.clubRep).filter(Boolean);
    const rep=meta.clubRep||(reps.length?Math.max(...reps):0);
    const divReps=first.map(p=>p.divRep).filter(Boolean);
    const divRep=divReps.length?Math.max(...divReps):null;
    const wages=first.map(p=>p.wage).filter(w=>w>0).sort((a,b)=>a-b);
    const abilities=first.map(p=>p.ca).sort((a,b)=>b-a);
    const best=abilities.slice(0,11);
    const counts={};for(const p of first)if(p.nat)counts[p.nat]=(counts[p.nat]||0)+1;
    const nation=Object.entries(counts).sort((a,b)=>b[1]-a[1])[0]?.[0]||null;
    const ratios=players.filter(p=>p.club&&p.clubRep>0&&p.rep>0&&p.team===0).map(p=>p.clubRep/p.rep).sort((a,b)=>a-b);
    // Reserve and youth teams carry their own, lower reputation. Players weigh the club.
    const firstRep=new Map(),firstDiv=new Map();
    for(const p of players)if(p.club&&p.team===0){
      if((p.clubRep||0)>(firstRep.get(p.club)||0))firstRep.set(p.club,p.clubRep);
      if((p.divRep||0)>(firstDiv.get(p.club)||0))firstDiv.set(p.club,p.divRep);
    }
    return {club:meta.club,rep,divRep,top:wages.at(-1)||0,abilities,quality:best.reduce((s,v)=>s+v,0)/best.length,nation,
      permits:uk.has(nation),nonLeague:uk.has(nation)&&(divRep??0)<85,freeRatio:ratios.length?ratios[ratios.length>>1]:1,firstRep,firstDiv};
  }
  function signModel(p,A,ctx,day){
    if(!ctx||!ctx.rep)return {score:null,note:'Club reputation unknown'};
    if(p.club===ctx.club||p.owner===ctx.club)return {score:null,note:'Already at your club'};
    if(p.deal===ctx.club)return {score:99,note:'Move agreed',factors:[['Agreed transfer','Already agreed to join you',30]]};
    const val=k=>p.a[A[k]]||10;
    const amb=val('Ambition'),loy=val('Loyalty'),adapt=val('Adaptability');
    const free=!p.club&&!p.owner,rep=p.rep||0;
    const factors=[];let R=0;
    const add=(n,title,text)=>{if(Math.abs(n)>=.05){R+=n;factors.push([title,text,n]);}};
    // Ability: players refuse clubs they are clearly too good for, more so when famous.
    const gapCA=p.ca-ctx.quality;
    if(gapCA>0){const m=Math.min(20,1+Math.max(0,rep-ctx.rep)/500);add(-.88*gapCA*m,'Ability','CA '+p.ca+' is above your best eleven (avg '+Math.round(ctx.quality)+')');}
    else add(Math.min(12,.88*-gapCA),'Ability','Your squad is at or above his level');
    // Club and league reputation, scaled by ambition and softened for veterans.
    const ambition=.6+.04*amb,veteran=p.age>=31?.6:1;
    const home=p.owner||p.club;
    const theirs=free?ctx.freeRatio*rep:Math.max(ctx.firstRep.get(home)||0,p.clubRep||0);
    const theirDiv=free?null:(ctx.firstDiv.get(home)||p.divRep);
    const g=(ctx.rep-theirs)/1000;
    let club=g>=0?Math.min(6,g):-Math.abs(g)*Math.min(6,1+Math.abs(g));
    club*=ambition;if(club<0)club*=veteran;
    add(club,'Club reputation',free?'Against the level he last played at':g>=0?'Your club is as big or bigger':'A step down from his club');
    if(!free&&ctx.divRep&&theirDiv){
      let league=Math.max(-15,Math.min(15,.25*(ctx.divRep-theirDiv)));
      if(league<0&&p.age<=21)league*=1.5;
      league*=ambition;if(league<0)league*=veteran;
      add(league,'League',league>=0?'Your league is as strong or stronger':'Would drop to a weaker league');
    }
    // Role: where he would rank in your first team against the status he has now.
    const rank=1+ctx.abilities.filter(v=>v>p.ca).length;
    const offered=rank<=3?7:rank<=7?6:rank<=11?5:rank<=16?4:rank<=20?3:rank<=25?2:1;
    if(free)add(3,'Role','Free agent, so any role is a step up');
    else{
      const expected=roleLevel[p.playing]??(p.team>=10?3:4);
      const short=expected-offered;
      if(short>0)add(-short*(rep/1000)*(1+Math.max(0,rep-ctx.rep)/2000),'Role','Would be a '+roleName[offered]+', expects '+roleName[expected]);
      else add(Math.min(4,-short),'Role','Would be a '+roleName[offered]+' for you');
    }
    // Wages against your current top earner.
    if(ctx.top>0&&p.wage>0){
      const w=p.wage/ctx.top;
      if(w>1)add(-Math.min(15,3+8*(w-1)),'Wages','Earns '+(w>=10?Math.round(w):w.toFixed(1))+'× your top wage');
      else if(w<.5)add(1,'Wages','Well within your wage structure');
    }
    if(!free&&loy!==10)add(-.4*(loy-10),'Loyalty '+loy,loy>10?'Attached to his club':'Little attachment to his club');
    if(ctx.nation&&p.nat&&p.nat!==ctx.nation&&adapt!==10)add(.2*(adapt-10),'Adaptability '+adapt,adapt>10?'Happy to move abroad':'Prefers not to move abroad');
    if(!free){
      const left=monthsBetween(day,p.expires);
      if(left!=null&&left>=0&&left<=6)add(3,'Contract','Expires within six months');else if(left!=null&&left>=0&&left<=12)add(1.5,'Contract','Expires within a year');
      if(p.release)add(6,'Transfer status','Set for release');else if(p.listed)add(3,'Transfer status','Transfer listed');
      if(p.owner)add(-2,'Loan','Currently on loan');
    }else add(4,'Free agent','No club, so open to offers');
    R=Math.max(-100,Math.min(30,R));
    let score=Math.round(100/(1+Math.exp(-(R+9)/6)));
    const foreign=ctx.permits&&p.nat&&!uk.has(p.nat);
    if(foreign&&ctx.nonLeague){score=Math.min(score,5);factors.push(['Work permit','Clubs outside the EFL cannot get permits for non-UK/Irish players',-50]);}
    else if(foreign){score=Math.max(0,score-5);factors.push(['Work permit','Needs a work permit',-5]);}
    if(p.age!=null&&p.age<16){score=Math.min(score,10);factors.push(['Age','Under 16s rarely move clubs',-20]);}
    if(p.nfs){score=Math.min(score,30);factors.push(['Transfer status','Not for sale',-10]);}
    if(p.deal){score=Math.min(score,2);factors.push(['Agreed transfer','Joining '+p.deal,-50]);}
    score=clamp(score,1,99);
    return {score,note:signLabel(score),factors};
  }

  function create(raw,override){
    const {meta,players}=raw;
    if(meta?.schema!==1||!players?.length||meta.count!==players.length||!attrs.every(k=>meta.keys.includes(k))||!positions.every((k,i)=>meta.positions[i]===k)) throw Error('Incompatible player list. Click Refresh game to rebuild it.');
    const day=override||meta.gameDate||meta.gameYear+'-07-01';
    const A=Object.fromEntries(meta.keys.map((k,i)=>[k,i]));
    const idx=new Map(), terms=new Map(), clubs=new Set(), nations=new Set(), divisions=new Set();
    const term=s=>{ if(!s)return ''; if(!terms.has(s)) terms.set(s,tidy(s));return terms.get(s); };
    const places=Array.isArray(meta.places)?meta.places:[];
    const cityKey=places.map(p=>placeKey(p?.[0])),regionKey=places.map(p=>placeKey(p?.[1])),birthKey=places.map(p=>placeKey(p?.[2]));
    for (const p of players){
      idx.set(p.id,p);
      p.age=ageAt(p.dob,day);
      if(p.age<1||p.age>95) p.age=null;
      p.room=p.pa-p.ca;
      p.foot=footName(p.a[A.LeftFoot],p.a[A.RightFoot]);
      p.position=positions.filter((k,i)=>p.pos[i]>=15).sort((a,b)=>p.pos[positions.indexOf(b)]-p.pos[positions.indexOf(a)]).join(', ') || positions[p.pos.indexOf(Math.max(...p.pos))];
      p.lookup=tidy(p.name)+' '+(p.full?tidy(p.full)+' ':'')+term(p.club)+' '+term(p.nat)+' '+p.id;
      if(p.nat)nations.add(p.nat); if(p.div)divisions.add(p.div); if(p.club)clubs.add(p.club);
      term(p.div);term(p.owner);term(p.deal);
      if(p.wage<0)p.wage=null;
      if(p.value<0||p.value>2147483647)p.value=null;
      if(p.asking<0||p.asking>2147483647)p.asking=null;
      if(p.height===0)p.height=null;
      if(!p.shirt||p.shirt===255)p.shirt=null;
      if(!p.club)p.clubRep=null;
      if(!p.divRep||!p.div)p.divRep=null;
      if(!p.home)p.home=null;
      if(!(p.born>=0&&p.born<places.length))p.born=null;
    }
    const ctx=signContext(meta,players);
    for(const p of players){
      const g=growthModel(p,A);p.growth=g.score;p.gain=g.gain??null;
      p.sign=signModel(p,A,ctx,day).score;
    }
    const sorted=set=>[...set].sort((a,b)=>a.localeCompare(b,'en'));
    const cities=new Set(),regions=new Set(aliasNames),birthNations=new Set();
    for(const [c,r,n] of places){if(c)cities.add(c);if(r)regions.add(r);if(n)birthNations.add(n);}
    const knownCity=new Set(cityKey),knownRegion=new Set(regionKey),knownBirth=new Set(birthKey);
    const roleIdx=Object.fromEntries(Object.entries(roles).map(([r,keys])=>[r,keys.map(k=>A[k])]));
    function rating(p,role){
      const ids=roleIdx[role];
      if(!Array.isArray(ids))return null;
      let total=0;
      for(const i of ids){if(!p.a[i])return null;total+=p.a[i];}
      return Math.round(total*5/ids.length);
    }
    const place=(p,i)=>p.born==null?null:places[p.born]?.[i]??null;
    function get(p,k,role){
      if(Object.hasOwn(A,k))return p.a[A[k]]||null;
      switch(k){
        case 'role':return rating(p,role);
        case 'team':return teamName(p.team);
        case 'contract':return contracts[p.contract]??(p.contract<0?'':'Other');
        case 'playing':return playing[p.playing]??(p.playing<0?'':'Other');
        case 'gender':return p.gender?'Women':'Men';
        case 'status':return status(p);
        case 'birth':return place(p,0);
        case 'region':return place(p,1);
        case 'birthNat':return place(p,2);
        case 'full':return p.full||p.name;
        default:return p[k]??null;
      }
    }
    function query(f,sort,shortlist=null){
      const find=tidy(f.q).split(/\s+/).filter(Boolean);
      const texts=['nat','club','div','owner','deal'].filter(k=>f[k]).map(k=>[k,tidy(f[k]),(k==='nat'?nations:k==='div'?divisions:clubs).has(f[k])]);
      const pos=f.pos.map(k=>positions.indexOf(k)).filter(i=>i>=0);
      const ranges=[],skills=[];
      for(const [k,pair] of Object.entries(f.ranges)){
        const [lo,hi]=pair.map(amount);
        if(lo===null&&hi===null)continue;
        if(!Number.isFinite(lo??0)||!Number.isFinite(hi??0)||(lo??0)>(hi??Infinity))throw Error('Check the range for '+label(k)+'.');
        if(Object.hasOwn(A,k)) skills.push([A[k],lo??1,hi??20]);
        else ranges.push([k,lo??0,hi??Infinity]);
      }
      // Birthplace filters are resolved once per city, not once per player.
      const tests=[[f.city,cityKey,knownCity],[f.region,regionKey,knownRegion],[f.birthNat,birthKey,knownBirth]].map(([text,keys,known])=>[placeMatcher(text,known),keys]).filter(([m])=>m);
      const placeOk=tests.length?places.map((_,i)=>tests.every(([m,keys])=>m(keys[i]))):null;
      const maxDate=f.market.startsWith('end')?plusMonths(day,Number(f.market.slice(3))):null;
      const matches=p=>{
        if(shortlist&&!shortlist.has(p.id))return false;
        if(f.gender!==''&&p.gender!==+f.gender)return false;
        if(f.foot&&p.foot!==f.foot)return false;
        if(f.scope==='mine'&&(!meta.club||p.club!==meta.club))return false;
        if(f.scope==='outside'&&meta.club&&(p.club===meta.club||p.owner===meta.club))return false;
        if(f.scope==='owned'&&(!meta.club||(p.owner||p.club)!==meta.club))return false;
        if(f.team&&teamName(p.team)!==f.team)return false;
        if(f.contract!==''&&p.contract!==+f.contract)return false;
        if(f.playing!==''&&p.playing!==+f.playing)return false;
        if((f.noDeal&&p.deal)||(f.noLoan&&p.owner))return false;
        if(f.likely&&!(p.sign>=55))return false;
        if(placeOk&&(p.born==null||!placeOk[p.born]))return false;
        if(f.market==='free'&&(p.club||p.owner))return false;
        if(f.market==='loan'&&!p.owner)return false;
        if(f.market==='attached'&&!p.club)return false;
        if(['listed','loanListed','release','nfs','deal'].includes(f.market)&&!p[f.market])return false;
        if(maxDate&&(!p.expires||p.expires<day||p.expires>maxDate))return false;
        if(f.until&&(!p.expires||p.expires>f.until))return false;
        if(f.after&&(!p.expires||p.expires<f.after))return false;
        if(pos.length&&(f.allPos?!pos.every(i=>p.pos[i]>=f.level):!pos.some(i=>p.pos[i]>=f.level)))return false;
        for(const [k,lo,hi] of ranges){
          const n=k==='role'?rating(p,f.role):p[k];
          if(n==null||n<lo||n>hi)return false;
        }
        let failed=0;
        for(const [i,lo,hi] of skills)if((!p.a[i]||p.a[i]<lo||p.a[i]>hi)&&++failed>f.allow)return false;
        for(const [k,val,exact] of texts)if(exact?p[k]!==f[k]:!term(p[k]).includes(val))return false;
        for(const word of find)if(!p.lookup.includes(word))return false;
        return true;
      };
      const r=players.filter(matches),k=sort.key,sign=sort.desc?-1:1;
      const val=k==='role'?(p=>p.fit):k==='name'?p=>p.lookup:p=>get(p,k,f.role);
      if(k==='role')for(const p of r)p.fit=rating(p,f.role);
      r.sort((x,y)=>{
        const a=val(x),b=val(y);
        if(a==null||a==='')return b==null||b===''?0:1;
        if(b==null||b==='')return -1;
        return (a<b?-sign:a>b?sign:0)||y.ca-x.ca||y.pa-x.pa||x.id-y.id;
      });
      return r;
    }
    return {players,meta,day,idx,A,rating,get,query,ctx,growth:p=>growthModel(p,A),signing:p=>signModel(p,A,ctx,day),
      clubs:sorted(clubs),nations:sorted(nations),divisions:sorted(divisions),cities:sorted(cities),regions:sorted(regions),birthNations:sorted(birthNations),hasPlaces:places.length>0};
  }
  function preset(name){
    const f=filters();
    let key='ca';
    switch(name){
      case 'My squad': f.scope='mine';break;
      case 'Free agents': f.market='free';f.noDeal=true;break;
      case 'Non-league': f.market='free';f.nat='England';f.ranges={age:['','30'],ca:['50','80']};f.noDeal=true;break;
      case 'Wonderkids': f.ranges={age:['','21'],pa:['150','']};key='pa';break;
      case 'High growth': f.ranges={age:['','21'],growth:['85',''],room:['30',''],pa:['120','']};key='pa';break;
      case 'Likely to sign': f.likely=true;f.scope='outside';break;
      case 'Expiring':f.market='end6';f.noDeal=true;break;
      case 'Listed': f.market='listed';break;
      case 'For loan': f.market='loanListed';f.noLoan=true;break;
    }
    return {f,sort:{key,desc:true}};
  }
  function csv(v){
    if(v==null)return '';
    if(typeof v==='number')return String(v);
    let s=String(v);
    if(/^\s*[=+\-@\t\r\n]/.test(s))s="'"+s;
    return '"'+s.replaceAll('"','""')+'"';
  }
  return {filters,create,preset,groups,attrs,positions,fullPos,titles,roles,contracts,playing,tidy,placeKey,amount,ageAt,plusMonths,label,status,csv,growthLabel,signLabel};
})();
if(typeof module!=='undefined')module.exports=Scout;
