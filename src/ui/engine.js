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
    rep:'Current reputation', world:'World reputation', clubRep:'Club reputation', caps:'International caps', goals:'International goals',
    id:'Player ID', name:'Name', club:'Club', owner:'Parent club', nat:'Nationality', div:'Division', position:'Position', foot:'Preferred foot',
    gender:'Database', team:'Squad', contract:'Contract type', playing:'Playing time', signed:'Signed', expires:'Contract expiry', status:'Transfer status',
    deal:'Agreed transfer', when:'Transfer date', dob:'Date of birth', shirt:'Squad number', months:'Months remaining'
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
  const filters=()=>({q:'',club:'',nat:'',div:'',owner:'',deal:'',scope:'',team:'',gender:'',foot:'',market:'',contract:'',playing:'',until:'',after:'',noDeal:false,noLoan:false,role:'',pos:[],level:15,allPos:false,ranges:{},allow:0});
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
  const teamName = t => t<0?'':t===0?'First team':t>=10?'Youth':'Reserves';
  const status=p=>[!p.club&&!p.owner?'Free agent':'',p.listed?'Listed':'',p.loanListed?'Loan listed':'',p.owner?'On loan':'',p.nfs?'Not for sale':'',p.release?'For release':'',p.deal?'Moving':''].filter(Boolean).join(' · ');
  function create(raw,override){
    const {meta,players}=raw;
    if(meta?.schema!==1||!players?.length||meta.count!==players.length||!attrs.every(k=>meta.keys.includes(k))||!positions.every((k,i)=>meta.positions[i]===k)) throw Error('Incompatible player list. Click Refresh game to rebuild it.');
    const day=override||meta.gameDate||meta.gameYear+'-07-01';
    const A=Object.fromEntries(meta.keys.map((k,i)=>[k,i]));
    const idx=new Map(), terms=new Map(), clubs=new Set(), nations=new Set(), divisions=new Set();
    const term=s=>{ if(!s)return ''; if(!terms.has(s)) terms.set(s,tidy(s));return terms.get(s); };
    for (const p of players){
      idx.set(p.id,p);
      p.age=ageAt(p.dob,day);
      if(p.age<1||p.age>95) p.age=null;
      p.room=p.pa-p.ca;
      p.foot=footName(p.a[A.LeftFoot],p.a[A.RightFoot]);
      p.position=positions.filter((k,i)=>p.pos[i]>=15).sort((a,b)=>p.pos[positions.indexOf(b)]-p.pos[positions.indexOf(a)]).join(', ') || positions[p.pos.indexOf(Math.max(...p.pos))];
      p.lookup=tidy(p.name)+' '+term(p.club)+' '+term(p.nat)+' '+p.id;
      if(p.nat)nations.add(p.nat); if(p.div)divisions.add(p.div); if(p.club)clubs.add(p.club);
      term(p.div);term(p.owner);term(p.deal);
      if(p.wage<0)p.wage=null;
      if(p.value<0||p.value>2147483647)p.value=null;
      if(p.asking<0||p.asking>2147483647)p.asking=null;
      if(p.height===0)p.height=null;
      if(!p.shirt||p.shirt===255)p.shirt=null;
      if(!p.club)p.clubRep=null;
    }
    const sorted=set=>[...set].sort((a,b)=>a.localeCompare(b,'en'));
    const roleIdx=Object.fromEntries(Object.entries(roles).map(([r,keys])=>[r,keys.map(k=>A[k])]));
    function rating(p,role){
      const ids=roleIdx[role];
      if(!Array.isArray(ids))return null;
      let total=0;
      for(const i of ids){if(!p.a[i])return null;total+=p.a[i];}
      return Math.round(total*5/ids.length);
    }
    function get(p,k,role){
      if(Object.hasOwn(A,k))return p.a[A[k]]||null;
      switch(k){
        case 'role':return rating(p,role);
        case 'team':return teamName(p.team);
        case 'contract':return contracts[p.contract]??(p.contract<0?'':'Other');
        case 'playing':return playing[p.playing]??(p.playing<0?'':'Other');
        case 'gender':return p.gender?'Women':'Men';
        case 'status':return status(p);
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
    return {players,meta,day,idx,A,rating,get,query,clubs:sorted(clubs),nations:sorted(nations),divisions:sorted(divisions)};
  }
  function preset(name){
    const f=filters();
    let key='ca';
    switch(name){
      case 'My squad': f.scope='mine';break;
      case 'Free agents': f.market='free';f.noDeal=true;break;
      case 'Non-league': f.market='free';f.nat='England';f.ranges={age:['','30'],ca:['50','80']};f.noDeal=true;break;
      case 'Wonderkids': f.ranges={age:['','21'],pa:['150','']};key='pa';break;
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
  return {filters,create,preset,groups,attrs,positions,fullPos,titles,roles,contracts,playing,tidy,amount,ageAt,plusMonths,label,status,csv};
})();
if(typeof module!=='undefined')module.exports=Scout;

