'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const paths={
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',star:'M12 2 15 8.5 22 9.5 17 14.5 18 21.5 12 18 6 21.5 7 14.5 2 9.5 9 8.5Z',
 compare:'M4 7h16l-4-4m4 14H4l4 4M4 7v5m16 5v-5', refresh:'M20 10a8 8 0 0 0-14-4L3 9m0-6v6h6m-5 5a8 8 0 0 0 14 4l3-3m0 6v-6h-6',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0Zm-10 4v-5m0-4v.2',tune:'M3 4h18l-7 9v6l-4 2v-8Z',
 sliders:'M3 6h4m4 0h10M3 12h11m4 0h3M3 18h7m4 0h7M7 4h4v4H7zM14 10h4v4h-4zM10 16h4v4h-4z',
 right:'m9 6 6 6-6 6',left:'m15 6-6 6 6 6',first:'M5 5v14m12-13-6 6 6 6',last:'M19 5v14M7 6l6 6-6 6',
 save:'M4 3h13l4 4v14H3V3ZM8 3v6h8V3M7 21v-8h10v8',folder:'M2 5h8l2 3h10v12H2Zm1 6h18',
 export:'M12 3v12m-5-5 5 5 5-5M4 15v6h16v-6',columns:'M3 4h18v16H3ZM9 4v16m6-16v16',
 panel:'M3 4h18v16H3ZM10 4v16M6 8h1m-1 4h1',lock:'M5 11h14v10H5ZM8 11V7a4 4 0 1 1 8 0v4',
 down:'M12 4v16m-6-6 6 6 6-6',up:'M12 20V4m-6 6 6-6 6 6',x:'M5 5l14 14M19 5 5 19',
 users:'M14 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM3 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2M18 4q6 4 0 8m1 3q3 1 3 5',
 calendar:'M3 5h18v16H3ZM7 3v4m10-4v4M3 10h18m-14 5h2m5 0h2',
 bolt:'M14 2 4 14h7l-1 8 10-13h-7Z',tag:'M3 3h9l10 10-9 9L3 12ZM8 8h.2',
 free:'M4 7h16v13H4ZM8 7V4h8v3M4 12h16m-9-1h2v3h-2z',all:'M3 4h7v7H3ZM14 4h7v7h-7ZM3 15h7v6H3ZM14 15h7v6h-7Z',
 shield:'M12 2 3 6v6q1 6 9 10 8-4 9-10V6Z',plus:'M4 12h16M12 4v16',tick:'m4 12 5 5L20 6',
 trash:'M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3m-5 4v7m4-7v7',copy:'M8 8h12v13H8ZM4 15H3V3h12v1',
 edit:'M4 16 16 4l4 4L8 20l-5 1ZM14 6l4 4',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 6v6l4 2',
 sprout:'M12 21v-9m0 0C12 7 8 4 3 4c0 5 4 8 9 8Zm0 0c0-4 3-7 9-7 0 4-3 7-9 7',pen:'M4 20h4L19 9l-4-4L4 16v4Zm9-13 4 4M14 20h6',
 pin:'M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11Zm0-8a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',update:'M12 3v12m-5-5 5 5 5-5M5 21h14'
};
function icon(k){return `<svg class="i" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="${paths[k]||''}"/></svg>`;}
for(const el of $$('i[data-i]'))el.outerHTML=icon(el.dataset.i);
const pretty=n=>n.toLocaleString('en-GB'), dash='—', label=Scout.label;
const formatDate=d=>d?new Date(d+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):dash;
const money=n=>n==null?dash:'£'+pretty(n);
const shortMoney=n=>n==null?dash:n>=1e6?'£'+ +(n/1e6).toFixed(2)+'m':n>=10000?'£'+ +(n/1e3).toFixed(1)+'k':money(n);
const getPref=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{toast('Local storage is full. Changes could not be saved.');}};
let toastTimer,searchTimer;
function toast(msg){const el=$('#toast');clearTimeout(toastTimer);el.textContent=msg;el.hidden=false;toastTimer=setTimeout(()=>el.hidden=true,3300);}
function notice(message){
  const n=$('#notice'); n.hidden=!message;
  n.innerHTML=message?icon('info')+`<span class="grow">${esc(message)}</span><button class="link" id="dismiss">Dismiss</button>`:'';
  if(message)$('#dismiss').onclick=()=>notice('');
}
const post=s=>window.chrome.webview.postMessage(s);
let appVersion='';
function copyText(text){
  if(!text)return;
  if(window.chrome?.webview)post('copy:'+text);
  else navigator.clipboard?.writeText(text).then(()=>toast('Copied “'+text+'”'));
}
const fullName=p=>p.full||p.name;
const myClub=()=>db?.ctx?.club||db?.meta.club||'';
const modes={
 overview:['age','position','nat','club','ca','pa','room','growth','sign','value','wage','expires','foot','height'],
 development:['age','position','club','ca','pa','room','growth','gain','Professionalism','Ambition','Determination','playing','team'],
 origins:['age','position','nat','club','birth','region','birthNat','rep','world','home','clubRep','divRep','sign'],
 market:['age','position','club','ca','pa','value','wage','expires','contract','status','asking','owner','deal','when','playing','div'],
 physical:['age','position','height','foot',...Scout.groups.Physical,'ca','pa'],
 technical:['age','position',...Scout.groups.Technical],mental:['age','position',...Scout.groups.Mental],
 hidden:['age','position','ca','pa',...Scout.groups.Hidden,...Scout.groups.Personality,...Scout.groups.Feet],
 keeping:['age','position','height',...Scout.groups.Goalkeeping],
};
modes.custom=getPref('columns',modes.overview);
const columnLabels={ca:'CA',pa:'PA',room:'Gap',position:'Position',nat:'Nation',wage:'Wage/wk',value:'Value',expires:'Expires',height:'Height',foot:'Foot',id:'UID',role:'Fit %',asking:'Asking',clubRep:'Club rep.',rep:'Rep.',world:'World rep.',home:'Home rep.',divRep:'Div. rep.',caps:'Caps',goals:'Int. goals',shirt:'No.',growth:'Growth',gain:'Exp. gain',sign:'Sign %',birth:'Birthplace',region:'Region',birthNat:'Born in',full:'Full name'};
const quick={'All players':['all','Clear all filters'],'My squad':['shield','Players currently at your club'],'Likely to sign':['pen','Players outside your club rated likely to join you'],
  'Non-league':['users','English free agents aged 30 or younger, CA 50–80, no agreed move'],'Free agents':['free','No club or agreed move'],
  'Wonderkids':['bolt','Age 21 or younger, PA 150 or higher'],'High growth':['sprout','Age 21 or younger, Growth 85+, PA 120+ and at least 30 below it'],
  'Expiring':['clock','Contract up within six months, no agreed move'],'Listed':['tag','Transfer listed'],'For loan':['compare','Loan listed and not already on loan']};
const markets={free:'Free agent',attached:'At a club',listed:'Transfer listed',loanListed:'Loan listed',loan:'On loan',nfs:'Not for sale',release:'Set for release',deal:'Transfer agreed',end3:'Expires in 3 months',end6:'Expires in 6 months',end12:'Expires in 12 months',end18:'Expires in 18 months'};
const scopes={mine:'At my club',owned:'Owned by my club',outside:'Outside my club'};
let db=null,f=Scout.filters(),sort={key:'ca',desc:true},preset='All players',section='profile',page=1,pageSize=+getPref('pageSize',50),rows=[],view='search',stars=new Set(),compare=[],saved=getPref('searches',[]),starKey='',running=false,busy=false,changed=false,dayOverride='',loading=false;
let mode=getPref('mode','overview');
if(!modes[mode])mode='overview';
const activeAttrs=()=>Object.keys(f.ranges).filter(k=>Scout.attrs.includes(k)&&f.ranges[k].some(v=>v!==''));
function options(map,value,empty='Any'){
  return (empty===null?'':`<option value="">${esc(empty)}</option>`)+Object.entries(map).map(([k,v])=>`<option value="${esc(k)}" ${String(value)===k?'selected':''}>${esc(v)}</option>`).join('');
}
const choices=arr=>Object.fromEntries(arr.map(x=>[x,x]));
function select(k,text,opts,empty='Any'){return `<label class="field">${text}<select data-field="${k}">${options(opts,f[k],empty)}</select></label>`}
function field(k,text,placeholder='',type='text',list=''){
  return `<label class="field">${text}<input type="${type}" data-field="${k}" value="${esc(f[k])}" autocomplete="off" placeholder="${esc(placeholder)}" ${list?'list="'+list+'"':''}></label>`;
}
function check(k,text){return `<label class="check"><input type="checkbox" data-field="${k}" ${f[k]?'checked':''}>${text}</label>`;}
function pair(k,caption,wide=false,ranges=f.ranges){
  const limits=ranges[k]||['',''];
  return `<div class="pair ${wide?'wide':''}"><span title="${esc(label(k))}">${esc(caption||label(k))}</span>${['Min','Max'].map((v,i)=>`<input type="text" autocomplete="off" data-range="${k}" data-bound="${i}" value="${esc(limits[i])}" aria-label="${v} ${esc(label(k))}" placeholder="${v}" maxlength="13">`).join('')}</div>`;
}
const block=(heading,body)=>`<section class="block"><h3>${heading}</h3>${body}</section>`;
function renderFilters(rewind=false){
  $$('#sections button').forEach(el=>el.classList.toggle('active',el.dataset.section===section));
  const el=$('#criteria');
  const top=rewind?0:el.scrollTop;
  const pitch=[['ST'],['AML','AMC','AMR'],['ML','MC','MR'],['WBL','DM','WBR'],['DL','DC','DR'],['GK']];
  if(section==='profile'){
    el.innerHTML=block(`Position <select aria-label="Minimum position rating" data-field="level">${options({20:'Natural · 20',18:'18 or higher',15:'Accomplished · 15+',12:'Competent · 12+',10:'10 or higher',5:'5 or higher'},f.level,null)}</select>`,
      `<div class="pitch"><svg class="lines" viewBox="0 0 254 202" preserveAspectRatio="none"><path d="M6 5H248V197H6ZM6 101H248M76 5V36H178V5M76 197V166H178V197M102 5V18H152V5M102 197V184H152V197"/><circle cx="127" cy="101" r="27"/><circle cx="127" cy="101" r="3"/><path d="M108 36Q127 56 146 36M108 166Q127 146 146 166"/></svg>${pitch.map(a=>`<div class="${a.length===1?'single':''}">${a.map(k=>`<button data-pos="${k}" title="${Scout.fullPos[k]}" aria-pressed="${f.pos.includes(k)}" class="${f.pos.includes(k)?'on':''}">${k}</button>`).join('')}</div>`).join('')}</div>`+
      (f.pos.length>1?check('allPos','Must play every selected position'):''))
      + block('Age & ability',pair('age')+pair('ca','Current · CA')+pair('pa','Potential · PA')+pair('room','PA − CA')+pair('growth','Growth · 0–100'))
      +block('Recruitment',(myClub()?check('likely',`Likely to sign for ${esc(myClub())}`):'<p class="hint">Refresh with your career loaded to rate who would join your club.</p>')+pair('sign','Likely to sign %'))
      +block('Location',field('nat','Nationality','Any nation','text','nations')+field('club','Club','Any club','text','clubs')+field('div','Division','Any division','text','divisions')+select('scope','Club scope',scopes))
      +block('Place of birth',field('city','Town or city','e.g. Nottingham','text','cities')+field('region','Region','e.g. East Midlands, Basque Country','text','regions')+field('birthNat','Country of birth','Any country','text','birthNations')
        +`<p class="hint">${db&&!db.hasPlaces?'Refresh game to load birthplaces. ':''}Separate several places with commas. A partial name such as “Midlands” matches East and West Midlands. English names such as Canary Islands or Catalonia also work.</p>`)
      +block('Physical',select('foot','Preferred foot',choices(['Left','Right','Both']))+pair('height'));
  } else if(section==='contract'){
    el.innerHTML=block('Availability',select('market','Transfer status',markets)+select('contract','Contract type',Scout.contracts)+select('playing','Playing time',Scout.playing)+check('noDeal','Exclude agreed moves')+check('noLoan','Exclude players on loan'))
      +block('Cost in pounds',pair('wage','Weekly wage',true)+pair('value','Transfer value',true)+pair('asking','Set asking price',true)+'<p class="hint">Enter 250, 50k or 1.5m. A missing price or wage will not match a range.</p>')
      +block('Contract expiry',field('after','On or after','','date')+field('until','On or before','','date'))
      +block('Club details',field('owner','Loan parent club','Any parent club','text','clubs')+field('deal','Agreed move to','Any destination','text','clubs'));
  } else {
    el.innerHTML=block('Role fit',select('role','Role',choices(Object.keys(Scout.roles)),'Choose a role')+(f.role?pair('role','Fit %')+`<p class="hint">${Scout.roles[f.role].map(label).join(', ')}. The score averages these eight attributes out of 100. Set a position separately.</p>`:''))
      +block('General',select('gender','Database',{0:'Men',1:'Women'})+select('team','Squad',choices(['First team','Reserves','Youth']))+select('foot','Preferred foot',choices(['Left','Right','Both']))+pair('height')+pair('caps','Int. caps')+pair('goals','Int. goals')+pair('shirt','Shirt no.')+checkPosSW())
      +block('Reputation · 0–10,000',pair('rep','Current')+pair('world','World')+pair('home','Home')+pair('clubRep','Club'))
      +block('Division reputation · 0–200',pair('divRep','Division'))
      +block('Identifier',pair('id','Player ID',true));
  }
  el.scrollTop=top;
  $('#query').value=f.q;
  updateTags();
}
function checkPosSW(){return `<button class="sweeper ${f.pos.includes('SW')?'on':''}" data-pos="SW">Sweeper · SW</button>`;}
function suggestionLists(){
  for(const k of ['nations','divisions','clubs','cities','regions','birthNations']){
    let list=document.getElementById(k);
    if(!list){list=document.createElement('datalist');list.id=k;document.body.append(list);}
    list.replaceChildren();
  }
}
function suggest(el){
  const list=el.list;
  if(!db||!list)return;
  // Place fields take comma-separated lists: suggest for the last entry.
  const multi=['cities','regions','birthNations'].includes(list.id);
  const cut=multi?el.value.lastIndexOf(',')+1:0,head=multi&&cut?el.value.slice(0,cut).trimEnd()+' ':'';
  const q=Scout.tidy(el.value.slice(cut));
  const out=[];
  for(const v of db[list.id]||[])if(!q||Scout.tidy(v).includes(q)){out.push(`<option value="${esc(head+v)}"></option>`);if(out.length===100)break;}
  list.innerHTML=out.join('');
}
function badges(){
  $('#nstars').textContent=stars.size;$('#ncompare').textContent=compare.length;
  $('#nattrs').textContent=activeAttrs().length;$('#nattrs').classList.toggle('hot',!!activeAttrs().length);
  $('#nsaved').textContent=saved.length||'';
  $('#date').textContent=db?((dayOverride?'Manual date':db.meta.gameDate?'Game date':'Estimated date')+' · '+formatDate(db.day)):'';
  $('#version').textContent=db&&!db.meta.verified?'FM '+(db.meta.version||'27')+' · Check patch details':'';
  $('#connection').className=changed?'stale':running?'ok':'';
  $('#connection').textContent=changed?'Game date changed':running?'FM27 running':db?'Saved snapshot':'Waiting for FM27';
  $('#last').textContent=db?'Read '+new Date(db.meta.scanned).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'';
  $('#career').innerHTML=db?`<b>${esc(db.meta.club||'Football Manager 27')}</b><small>${esc(db.meta.manager||'Local career')} · ${pretty(db.meta.count)} players</small>`:'<b>Football Manager 27</b><small>Local player database</small>';
}

function updateTags(){
  badges();
  const pills=[];
  const add=(k,t)=>pills.push(`<button data-remove="${esc(k)}" title="Clear ${esc(t)}"><span>${esc(t)}</span>${icon('x')}</button>`);
  if(f.pos.length)add('pos',f.pos.join(f.allPos?' + ':' / ')+' · '+f.level+'+');
  for(const [k,v] of Object.entries(f.ranges))if(v[0]!==''||v[1]!=='')add('r.'+k,label(k)+' '+(v[0]!==''&&v[1]!==''?v.join('–'):v[0]!==''?'≥ '+v[0]:'≤ '+v[1]));
  for(const k of ['club','nat','div','owner','deal','foot','team','role','after','until','city','region','birthNat'])if(f[k])add(k,({after:'Expires from',until:'Expires by',role:'Role',city:'Born in',region:'Birth region'}[k]||label(k))+' · '+f[k]);
  if(f.likely)add('likely','Likely to sign for '+(myClub()||'your club'));
  for(const [k,map] of Object.entries({scope:scopes,market:markets,contract:Scout.contracts,playing:Scout.playing,gender:{0:'Men',1:'Women'}}))if(f[k]!=='')add(k,map[f[k]]);
  if(f.noDeal)add('noDeal','No agreed move');if(f.noLoan)add('noLoan','Not on loan');
  if(f.allow&&activeAttrs().length)add('allow',`Allow ${f.allow} missed attributes`);
  $('#pills').innerHTML=pills.join('');$('#pills').hidden=!pills.length;
  $('#presets').innerHTML=Object.entries(quick).map(([k,[ic,help]])=>`<button data-quick="${k}" class="${k===preset?'active':''}" title="${esc(help)}" ${(k==='My squad'||k==='Likely to sign')&&!db?.meta.club?'disabled':''}>${icon(ic)}${k}</button>`).join('');
  $('#presets').hidden=view!=='search';
}
function updateRange(target,ranges){
  const {range:k,bound:i}=target.dataset;
  const pair=ranges[k]||['',''];pair[+i]=target.value.trim();
  if(pair.every(v=>v===''))delete ranges[k];else ranges[k]=pair;
  target.classList.toggle('bad',Number.isNaN(Scout.amount(target.value)));
}
function run(immediate=true){
  clearTimeout(searchTimer);page=1;
  if(!immediate){searchTimer=setTimeout(()=>run(),145);return;}
  if(view==='compare'){renderComparison();return;}
  $('#heading').textContent=view==='stars'?'Shortlist':'Player search';
  $('#mode').value=mode;
  let problem='';
  try{rows=db?db.query(f,sort,view==='stars'?stars:null):[];}
  catch(err){rows=[];problem=err.message;}
  $('#total').innerHTML=db?`<strong>${pretty(rows.length)}</strong> ${rows.length===1?'player':'players'}${view==='stars'?' on shortlist':''}`:'Player database';
  $('#export').disabled=!rows.length;
  $('#viewport').scrollTop=0;
  paint(problem);
}
const groupClass=k=>k==='GK'?'gk':/^(DL|DC|DR|WB|SW)/.test(k)?'def':/^(ST|AM)/.test(k)?'atk':'mid';
function badgePos(k){return `<span class="pos ${groupClass(k)}" title="${Scout.fullPos[k]}">${esc(k)}</span>`;}
function grade(v,k){
  if(!v)return dash;
  const score=['InjuryProneness','Dirtiness','Controversy'].includes(k)?21-v:v;
  return `<span class="skill s${score>=16?4:score>=13?3:score>=9?2:1}">${v}</span>`;
}
const align=k=>['value','wage','asking','world','rep','home','clubRep'].includes(k)?'num':['dob','when','signed','expires','nat','club','deal','owner','div','status','playing','team','contract','position','foot','birth','region','birthNat','full'].includes(k)?'':'c';
const tone=v=>v==null?'':v>=75?'t4':v>=55?'t3':v>=35?'t2':'t1';
function growthCell(p){
  if(p.growth==null)return `<span class="subtle" title="${p.pa-p.ca<=2?'At or near potential':'Unknown'}">${dash}</span>`;
  return `<span class="meter ${tone(p.growth)}" title="Growth ${p.growth}/100 · ${Scout.growthLabel(p.growth)} · expected CA gain +${p.gain??0}">${p.growth}</span>`;
}
function signCell(p){
  if(p.sign==null)return `<span class="subtle">${dash}</span>`;
  return `<span class="meter ${tone(p.sign)}" title="${esc(Scout.signLabel(p.sign))} to sign for ${esc(myClub())}">${p.sign}%</span>`;
}
function cell(p,k){
  let v=db.get(p,k,f.role),html=null;
  if(k==='position'){
    let ps=p.position.split(', ');
    html=badgePos(ps[0])+(ps.length>1?`<span class="plus">+${ps.length-1}</span>`:'');
  }else if(k==='club'&&!v)html='<span class="mint">Free agent</span>';
  else if(Scout.attrs.includes(k))html=grade(v,k);
  else if(k==='ca'||k==='pa')html=`<span class="ability ${k} ${v<100?'quiet':''}">${v}</span>`;
  else if(k==='room')html=`<span class="${v>=25?'lime':'subtle'}">${v>0?'+'+v:dash}</span>`;
  else if(k==='wage'||k==='value'||k==='asking'){html=shortMoney(v);v=money(v);}
  else if(k==='role')html=v==null?dash:`<b class="mint">${v}%</b>`;
  else if(k==='growth')html=growthCell(p);
  else if(k==='sign')html=signCell(p);
  else if(k==='gain')html=v?`<span class="lime">+${v}</span>`:dash;
  else if(['dob','when','signed','expires'].includes(k))html=formatDate(v);
  else if(k==='height'&&v)html=v+' cm';
  return `<td class="${align(k)}" title="${esc(v??'Unknown')}">${html??esc(v==null||v===''?dash:v)}</td>`;
}
function blank(iconName,title,body,button=''){
  return `${icon(iconName)}<h2>${esc(title)}</h2><p>${esc(body)}</p>${button}`;
}
function visibleColumns(){
  const columns=[...modes[mode]];
  for(const k of [...activeAttrs().reverse(),...(f.role?['role']:[])]){
    if(!columns.includes(k))columns.splice(Math.min(2,columns.length),0,k);
  }
  return columns;
}
function paint(problem=''){
  const grid=$('#grid'),empty=$('#blank'),columns=visibleColumns(),start=(page-1)*pageSize, slice=rows.slice(start,start+pageSize),last=Math.ceil(rows.length/pageSize);
  grid.hidden=!rows.length;empty.hidden=!!rows.length;
  if(!rows.length){
    if(!db)empty.innerHTML=busy||loading?blank('refresh','Reading your career','The player list will appear here as soon as it is ready.'):blank('shield','Connect to Football Manager 27','Open a career in FM27 and refresh to search the players in your game.','<button class="primary" data-action="refresh">Refresh game</button>');
    else if(view==='stars'&&!stars.size)empty.innerHTML=blank('star','Your shortlist is empty','Star a player in the results to keep them here.','<button data-action="back">Find players</button>');
    else empty.innerHTML=blank('search',problem?'Check your filters':'No matches',problem||'Try removing a filter or widening a range.','<button data-action="clear">Clear filters</button>');
  }
  $('#grid thead').innerHTML='<tr>'+['name',...columns].map(k=>`<th scope="col" tabindex="0" class="${k==='name'?'who':align(k)} ${sort.key===k?'sorted':''}" title="Sort by ${esc(label(k))}" data-sort="${esc(k)}" aria-sort="${sort.key!==k?'none':sort.desc?'descending':'ascending'}">${esc(columnLabels[k]||label(k))}${sort.key===k?icon(sort.desc?'down':'up'):''}</th>`).join('')+'</tr>';
  $('#grid tbody').innerHTML=slice.map(p=>`<tr tabindex="0" data-id="${p.id}" class="${compare.includes(p.id)?'selected':''}"><td class="who"><div><input type="checkbox" aria-label="Compare ${esc(p.name)}" title="Compare this player" data-compare="${p.id}" ${compare.includes(p.id)?'checked':''}><button class="star ${stars.has(p.id)?'marked':''}" aria-label="Shortlist ${esc(p.name)}" aria-pressed="${stars.has(p.id)}" title="${stars.has(p.id)?'Remove from shortlist':'Add to shortlist'}" data-star="${p.id}">${icon('star')}</button><span class="playername" title="${esc(fullName(p))}">${esc(p.name)}</span><button class="copy icon" data-copy="${p.id}" title="Copy full name: ${esc(fullName(p))}" aria-label="Copy full name of ${esc(p.name)}">${icon('copy')}</button></div></td>${columns.map(k=>cell(p,k)).join('')}</tr>`).join('');
  $('#position').textContent=rows.length?`${pretty(start+1)}–${pretty(start+slice.length)} of ${pretty(rows.length)}`:'';
  $('#size').value=pageSize;
  $('#pageButtons').innerHTML=[['first',1,'First page'],['left',page-1,'Previous page'],['right',page+1,'Next page'],['last',last,'Last page']].map(([k,n,title],i)=>`${i===2?`<span>${last?page:0} / ${pretty(last)}</span>`:''}<button title="${title}" aria-label="${title}" data-page="${n}" ${!last||n===page||n<1||n>last?'disabled':''}>${icon(k)}</button>`).join('');
}
function setPreset(k){
  const p=Scout.preset(k);
  f=p.f;sort=p.sort;preset=k;section='profile';renderFilters(true);run();$('#viewport').scrollLeft=0;
}
function applyEdit(wait=false){
  preset='';if(!f.role){delete f.ranges.role;if(sort.key==='role')sort={key:'ca',desc:true};}
  f.allow=Math.min(f.allow,Math.max(0,activeAttrs().length-1));
  updateTags();run(!wait);
}
let beforeList;
function navigate(to){
  if(to==='compare'){
    view='compare';renderComparison();
  }else{
    const old=view;view=to;
    if(to==='stars'&&old!=='stars'){
      if(old==='search')beforeList={f,sort,preset,section};
      f=Scout.filters();sort={key:'ca',desc:true};preset='';section='profile';
    }
    if(to==='search'&&beforeList){({f,sort,preset,section}=beforeList);beforeList=null;}
  }
  $('#list').hidden=to==='compare';$('#sidebar').hidden=to==='compare'||getPref('collapsed',false);$('#comparison').hidden=to!=='compare';
  $$('#tabs button').forEach(el=>el.classList.toggle('active',el.dataset.view===to));
  renderFilters();run();
}
function starPlayer(id){
  if(stars.has(id))stars.delete(id);else stars.add(id);
  put(starKey,[...stars]);badges();
  if(view==='stars')run();
  else if(view==='compare')renderComparison();
  else paint();
}
function markCompare(id){
  if(compare.includes(id))compare=compare.filter(i=>i!==id);
  else if(compare.length>=3){toast('Choose up to three players. Remove one to add another.');paint();return false;}
  else compare.push(id);
  badges();if(view==='compare')renderComparison();else paint();return true;
}
function sortBy(k){
  sort={key:k,desc:k===sort.key?!sort.desc:!['name','position','club','age','expires','div','nat','foot','contract','team','signed','when','status','deal','owner','birth','region','birthNat','full'].includes(k)};run();
}

async function exportRows(){
  if(!db||!rows.length)return;
  const list=rows,source=db,role=f.role,button=$('#export');button.disabled=true;
  const cols=['id','name','full','dob','age','nat','birth','region','birthNat','gender','position','club','div','team','shirt','ca','pa','room','growth','gain','sign','height','foot','value','wage','asking','contract','playing','signed','expires','status','owner','deal','when','caps','goals','rep','world','home','clubRep','divRep',...(role?['role']:[]),...Scout.attrs];
  const header=[...cols.map(k=>k==='role'?role+' fit %':k==='sign'?'Likely to sign for '+(myClub()||'your club')+' %':label(k)),...Scout.positions.map(k=>k+' rating'),'Game date'];
  const parts=['\ufeff'+header.map(Scout.csv).join(',')+'\r\n'];
  try{
    for(let i=0;i<list.length;i+=2000){
      parts.push(list.slice(i,i+2000).map(p=>[...cols.map(k=>source.get(p,k,role)),...p.pos,source.day].map(Scout.csv).join(',')+'\r\n').join(''));
      button.textContent=`Exporting ${Math.min(100,Math.ceil((i+2000)/list.length*100))}%`;
      await new Promise(resolve=>setTimeout(resolve,0));
    }
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(parts,{type:'text/csv;charset=utf-8;'}));a.download='FM Gomez.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),120000);
  }catch{notice('Could not export. Try reducing the number of results.');}
  finally{button.innerHTML=icon('export')+'Export CSV';button.disabled=!rows.length;}
}
$('#tabs').onclick=e=>{const btn=e.target.closest('[data-view]');if(btn)navigate(btn.dataset.view);};
$('#reset').onclick=()=>setPreset('All players');
$('#collapse').onclick=()=>{$('#sidebar').hidden=!$('#sidebar').hidden;put('collapsed',$('#sidebar').hidden);};
$('#presets').onclick=e=>{const el=e.target.closest('[data-quick]');if(el)setPreset(el.dataset.quick);};
$('#pills').onclick=e=>{
  const key=e.target.closest('[data-remove]')?.dataset.remove;if(!key)return;
  if(key.startsWith('r.'))delete f.ranges[key.slice(2)];else f[key]=Scout.filters()[key];
  applyEdit();renderFilters();
};
$('#sections').onclick=e=>{if(e.target.dataset.section){section=e.target.dataset.section;renderFilters(true);}};
$('#criteria').onclick=e=>{
  const k=e.target.dataset.pos;if(!k)return;
  f.pos=f.pos.includes(k)?f.pos.filter(a=>a!==k):[...f.pos,k];if(f.pos.length<2)f.allPos=false;
  renderFilters();applyEdit();
};
$('#criteria').addEventListener('focusin',e=>{if(e.target.list)suggest(e.target);});
$('#criteria').oninput=e=>{
  const el=e.target,k=el.dataset.field;
  if(el.dataset.range)updateRange(el,f.ranges);
  else if(k){
    f[k]=el.type==='checkbox'?el.checked:k==='level'?+el.value:el.value;
    if(el.list)suggest(el);
    if(k==='role'){if(f.role)sort={key:'role',desc:true};renderFilters();}
  }else return;
  applyEdit(el.type==='text');
};
$('#query').oninput=e=>{f.q=e.target.value;applyEdit(true);};
$('#pageButtons').onclick=e=>{const btn=e.target.closest('[data-page]');if(btn&&!btn.disabled){page=+btn.dataset.page;paint();$('#viewport').scrollTop=0;}};
$('#size').onchange=e=>{pageSize=+e.target.value;put('pageSize',pageSize);run();};
$('#mode').onchange=e=>{mode=e.target.value;put('mode',mode);$('#viewport').scrollLeft=0;paint();};
$('#export').onclick=exportRows;
$('#grid').onclick=e=>{
  const el=e.target.closest('[data-sort],[data-compare],[data-star],[data-copy],[data-id]');if(!el)return;
  const d=el.dataset;
  if(d.copy){const p=db.idx.get(+d.copy);if(p)copyText(fullName(p));}
  else if(d.sort)sortBy(d.sort);
  else if(d.star)starPlayer(+d.star);
  else if(d.compare)markCompare(+d.compare);
  else if(d.id)profile(+d.id);
};
const menu=document.createElement('div');menu.id='menu';menu.setAttribute('role','menu');menu.hidden=true;document.body.append(menu);
function closeMenu(){menu.hidden=true;}
function openMenu(p,x,y){
  const items=[['copy-full','copy','Copy full name',fullName(p)],...(p.full&&p.full!==p.name?[['copy-name','copy','Copy display name',p.name]]:[]),
    ['profile','search','Open profile'],['star','star',stars.has(p.id)?'Remove from shortlist':'Add to shortlist'],
    ['compare','compare',compare.includes(p.id)?'Remove from comparison':'Add to comparison']];
  menu.innerHTML=items.map(([act,ic,text,sub])=>`<button role="menuitem" data-act="${act}">${icon(ic)}<span class="grow">${esc(text)}${sub?`<small>${esc(sub)}</small>`:''}</span></button>`).join('');
  menu.dataset.id=p.id;menu.hidden=false;
  const r=menu.getBoundingClientRect();
  menu.style.left=Math.min(x,innerWidth-r.width-8)+'px';menu.style.top=Math.min(y,innerHeight-r.height-8)+'px';
  menu.querySelector('button').focus();
}
menu.onclick=e=>{
  const act=e.target.closest('[data-act]')?.dataset.act,p=db?.idx.get(+menu.dataset.id);closeMenu();if(!act||!p)return;
  if(act==='copy-full')copyText(fullName(p));else if(act==='copy-name')copyText(p.name);
  else if(act==='profile')profile(p.id);else if(act==='star')starPlayer(p.id);else if(act==='compare')markCompare(p.id);
};
menu.onkeydown=e=>{
  const list=[...menu.querySelectorAll('button')],i=list.indexOf(document.activeElement);
  if(e.key==='Escape'){closeMenu();e.stopPropagation();}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();list[(i+(e.key==='ArrowDown'?1:list.length-1))%list.length].focus();}
};
$('#grid').addEventListener('contextmenu',e=>{
  const row=e.target.closest('tr[data-id]');if(!row)return;
  e.preventDefault();const p=db?.idx.get(+row.dataset.id);if(p)openMenu(p,e.clientX,e.clientY);
});
document.addEventListener('mousedown',e=>{if(!menu.hidden&&!menu.contains(e.target))closeMenu();});
$('#viewport').addEventListener('scroll',closeMenu);
$('#grid').onkeydown=e=>{
  if((e.key==='ContextMenu'||(e.shiftKey&&e.key==='F10'))&&e.target.dataset?.id){e.preventDefault();const r=e.target.getBoundingClientRect(),p=db?.idx.get(+e.target.dataset.id);if(p)openMenu(p,r.left+40,r.bottom);return;}if(e.key==='Enter'&&['TR','TH'].includes(e.target.tagName))e.target.click();};
$('#blank').onclick=e=>{const act=e.target.dataset.action;if(act==='back')navigate('search');if(act==='clear')setPreset('All players');if(act==='refresh')refresh();};
$('#refresh').onclick=()=>refresh();
function progress(n){
  busy=n!=null;
  $('#track').hidden=!busy;
  $('#track div').style.width=Math.max(1,n||0)+'%';
  $('#refresh').disabled=busy;
  $('#refresh span').textContent=busy?`Reading ${n}%`:'Refresh game';
  $('#refresh svg').classList.toggle('spin',busy);
  if(!db)paint();
}
function refresh(){
  if(busy||loading)return;
  notice('');progress(0);post('refresh');
}
async function loadPlayers(fresh){
  loading=true;
  try{
    const response=await fetch('players.json',{cache:'no-store'});
    if(!response.ok)throw Error('Could not find the previous read.');
    const raw=await response.json();
    const key='shortlist.v1.'+(raw.meta.manager||raw.meta.club||'local');
    const override=getPref('day.'+key,'');
    const next=Scout.create(raw,override);
    if(db&&starKey!==key){compare=[];beforeList=null;}
    db=next;dayOverride=override;starKey=key;stars=new Set(getPref(key,[]).filter(id=>db.idx.has(id)));
    compare=compare.filter(id=>db.idx.has(id));
    // Never dismiss a draft search while the game refreshes.
    changed=false;
    suggestionLists();renderFilters();run();
    if(fresh){notice('');toast('Read '+pretty(db.players.length)+' players from FM27');}
  }catch(err){notice('Could not open player data. '+err.message+' Refresh to try again.');}
  finally{loading=false;progress(null);badges();}
}
let pendingUpdate=false;
// Updates: the app checks GitHub releases through the host; nothing else is sent.
let pendingRelease=null,updateTimer;
function updateBar(html){const el=$('#updater');el.hidden=!html;el.innerHTML=html||'';}
function offerUpdate(r){
  pendingRelease=r;
  updateBar(`${icon('update')}<span class="grow"><b>FM Gomez ${esc(r.version)} is available.</b> You have ${esc(appVersion||'an older version')}.</span><button class="link" data-upd="notes">What’s new</button><button class="link" data-upd="later">Later</button><button class="primary" data-upd="install">Update now</button>`);
}
function checkUpdates(manual=false){if(window.chrome?.webview)post(manual?'update-check-manual':'update-check');}
async function message({data:m}){
  if(m.ready){
    running=m.running;appVersion=m.version||appVersion;badges();if(m.scanning)progress(0);
    if(m.updatedFrom!=null)toast('Updated to FM Gomez '+appVersion);
    if(getPref('updates',true)){checkUpdates();clearInterval(updateTimer);updateTimer=setInterval(()=>{if(getPref('updates',true))checkUpdates();},6*3600*1000);}
    if(m.cached)await loadPlayers(false);
    if(pendingUpdate){pendingUpdate=false;await loadPlayers(true);}
    if(running&&!m.scanning&&(!db||Date.now()-Date.parse(db.meta.scanned)>90000))refresh();
    else if(!busy)post('clock');
  }else if(m.progress!=null)progress(m.progress);
  else if(m.updated){running=true;if(loading)pendingUpdate=true;else await loadPlayers(true);}
  else if(m.error){progress(null);notice(m.error+(db?' Showing the previous read.':''));post('clock');}
  else if(m.clock){
    const started=!running&&m.running;
    running=m.running;
    changed=!!(db&&m.day&&db.meta.gameDate&&m.day!==db.meta.gameDate);
    badges();
    if(started&&!db)refresh();
    if(changed&&!busy&&getPref('auto',false)&&Date.now()-Date.parse(db.meta.scanned)>60000&&!$('#dialog').open&&$('#notice').hidden)refresh();
  }else if(m.copied)toast('Copied “'+m.copied+'”');
  else if(m.update)offerUpdate(m.update);
  else if(m.updateProgress!=null)updateBar(`${icon('update')}<span class="grow">Downloading FM Gomez ${esc(pendingRelease?.version||'')}… ${m.updateProgress}%</span><div class="minibar"><div style="width:${m.updateProgress}%"></div></div>`);
  else if(m.restarting)updateBar(`${icon('refresh')}<span class="grow">Installing FM Gomez ${esc(m.restarting)}. The app will restart in a moment.</span>`);
  else if(m.updateError){
    updateBar(`${icon('info')}<span class="grow">${esc(m.updateError)}</span>${m.page?'<button class="link" data-upd="page">Open GitHub</button>':''}${pendingRelease?'<button class="link" data-upd="install">Try again</button>':''}<button class="link" data-upd="later">Dismiss</button>`);
    if($('#updateStatus'))$('#updateStatus').textContent=m.updateError;
  }
  else if(m.upToDate){toast('FM Gomez '+m.version+' is up to date');if($('#updateStatus'))$('#updateStatus').textContent='You have the latest version, '+m.version+'.';}
  else if(m.message)toast(m.message);
}
document.addEventListener('keydown',e=>{
  if(e.key==='F5'){e.preventDefault();refresh();}
  if($('#dialog').open)return;
  if(e.ctrlKey&&e.key.toLowerCase()==='k'){e.preventDefault();if(view==='compare')navigate('search');$('#query').focus();$('#query').select();}
  if(e.ctrlKey&&e.key.toLowerCase()==='s'){e.preventDefault();if(view!=='compare')saveDialog();}
});
function updateAction(act){
  if(act==='install'){updateBar(`${icon('update')}<span class="grow">Starting download…</span>`);post('update-install');}
  else if(act==='later')updateBar('');
  else if(act==='page')post('update-page');
  else if(act==='notes'&&pendingRelease)releaseNotes(pendingRelease);
}
function start(){
  $('#updater').onclick=e=>{const act=e.target.closest('[data-upd]')?.dataset.upd;if(act)updateAction(act);};
  suggestionLists();navigate('search');
  window.chrome.webview.addEventListener('message',message);post('ready');
  setInterval(()=>{if(!busy&&!loading)post('clock');},15000);
}

