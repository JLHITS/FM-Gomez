'use strict';
const dlg=$('#dialog');
const closeBtn=`<button class="icon" data-close title="Close (Esc)" aria-label="Close">${icon('x')}</button>`;
function dialog(title,content,actions='',kind='',extra=''){
  dlg.className=kind;
  dlg.innerHTML=`<div class="dlgHead"><h2>${esc(title)}</h2><span class="grow"></span>${extra}${closeBtn}</div><div class="dlgBody flow">${content}</div>${actions?`<div class="actions">${actions}</div>`:''}`;
  if(!dlg.open)dlg.showModal();
  dlg.scrollTop=0;
}
dlg.addEventListener('click',e=>{
  if(e.target.closest('[data-close]'))dlg.close();
  if(e.target===dlg){const r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close();}
});
const cancel=`<button data-close>Cancel</button>`;
function attrDialog(){
  const ranges=structuredClone(f.ranges);
  let allow=f.allow;
  const content=`<div class="attrbar">
    <label class="searchbox">${icon('search')}<input type="search" id="findAttr" placeholder="Find an attribute" aria-label="Find an attribute"></label>
    <label>Highlight role<select id="attrRole">${options(choices(Object.keys(Scout.roles)),f.role,'None')}</select></label>
    <label>Allow misses<select id="miss">${options(Object.fromEntries(Array.from({length:16},(_,i)=>[i,i?i:'None'])),allow,null)}</select></label>
  </div>
  <div class="attrscroll flow"><div class="attrgrid">${Object.entries(Scout.groups).map(([group,keys])=>
    `<section class="attrgroup"><h3>${group}<small>Min &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; Max</small></h3>${keys.map(k=>pair(k,null,false,ranges)).join('')}</section>`).join('')}</div><p id="attrEmpty" hidden>No attributes found.</p></div>`;
  dialog('Attribute filters',content,`<button id="wipe">Clear attributes</button><span class="grow hint" id="attrHint"></span>${cancel}<button class="primary" id="apply">Apply filters</button>`,'wideDialog attrDialog');
  function checkInputs(){
    let invalid='',count=0;
    for(const el of $$('.attrgroup .pair')){
      const k=el.querySelector('input').dataset.range,vals=ranges[k]||['',''];
      const [lo,hi]=vals.map(v=>v===''?null:/^\d+$/.test(v)?Number(v):NaN);
      const bad=vals.some((v,i)=>v!==''&&(!Number.isInteger(i?hi:lo)||+v<1||+v>20))||((lo??1)>(hi??20));
      if(bad)invalid=label(k);
      if(ranges[k])count++;
      el.classList.toggle('invalid',bad);el.classList.toggle('filled',!!ranges[k]);
    }
    const missed=allow>0&&allow>=count;
    $('#attrHint').textContent=invalid?'Enter a valid 1–20 range for '+invalid:missed?'Allow fewer misses than the number of filters.':count?`Match ${count-allow} of ${count} attributes`:'Use a minimum, a maximum or both. Scores range from 1 to 20.';
    $('#apply').disabled=!!invalid||missed;
  }
  function highlight(){
    const q=Scout.tidy($('#findAttr').value),match=Scout.roles[$('#attrRole').value]||[];
    for(const el of $$('.attrgroup .pair')){
      const k=el.querySelector('input').dataset.range;
      el.hidden=!!q&&!Scout.tidy(label(k)+' '+k).includes(q);
      el.classList.toggle('keyskill',match.includes(k));
    }
    for(const el of $$('.attrgroup'))el.hidden=!el.querySelector('.pair:not([hidden])');
    $('#attrEmpty').hidden=!!$('.attrgroup:not([hidden])');
  }
  $('.attrscroll').oninput=e=>{if(e.target.dataset.range){updateRange(e.target,ranges);checkInputs();}};
  $('#attrRole').onchange=highlight;$('#findAttr').oninput=highlight;
  $('#miss').onchange=e=>{allow=+e.target.value;checkInputs();};
  $('#wipe').onclick=()=>{for(const k of Scout.attrs)delete ranges[k];for(const el of $$('.attrgroup input')){el.value='';el.classList.remove('bad');}$('#miss').value='0';allow=0;$('#findAttr').value='';highlight();checkInputs();};
  $('#apply').onclick=()=>{f.ranges=ranges;f.allow=allow;dlg.close();renderFilters();applyEdit();$('#viewport').scrollLeft=0;};
  highlight();checkInputs();$('#findAttr').focus();
}
function columnDialog(){
  const groups={'Overview':['age','position','nat','club','ca','pa','room','growth','gain','sign','foot','height','div','id','full','dob','gender','team','shirt','caps','goals'],
    'Origins & reputation':['birth','region','birthNat','rep','world','home','clubRep','divRep'],Contract:['value','wage','asking','signed','expires','contract','playing','status','owner','deal','when'],...Scout.groups};
  const picked=new Set(modes[mode]);
  dialog('Custom columns',`<div class="colgrid">${Object.entries(groups).map(([title,keys])=>`<section><h3>${title}</h3>${keys.map(k=>`<label class="check"><input type="checkbox" data-col="${k}" ${picked.has(k)?'checked':''}>${esc(label(k))}</label>`).join('')}</section>`).join('')}</div>`,
    `<button id="defaults">Reset</button><button id="none">Clear</button><span id="pickedCount" class="grow hint"></span>${cancel}<button id="apply" class="primary">Apply view</button>`,'wideDialog');
  const count=()=>{$('#pickedCount').textContent=picked.size+' columns selected. Active attribute filters also appear.';$('#apply').disabled=!picked.size;};
  $('.colgrid').onchange=e=>{const k=e.target.dataset.col;e.target.checked?picked.add(k):picked.delete(k);count();};
  const selectColumns=cols=>{picked.clear();for(const k of cols)picked.add(k);for(const el of $$('[data-col]'))el.checked=picked.has(el.dataset.col);count();};
  $('#defaults').onclick=()=>selectColumns(modes.overview);$('#none').onclick=()=>selectColumns([]);
  $('#apply').onclick=()=>{modes.custom=[...picked];mode='custom';put('mode',mode);put('columns',modes.custom);$('#mode').value=mode;dlg.close();paint();};
  count();
}
function saveDialog(){
  dialog('Save search',`<label class="field">Search name<input id="searchName" maxlength="64" placeholder="e.g. Quick strikers under £500 a week" autocomplete="off"></label><p class="hint">Saves the filters, sort order and results view on this PC.</p>`,`<span class="grow"></span>${cancel}<button id="store" class="primary" disabled>Save</button>`);
  const el=$('#searchName');
  const existing=()=>saved.findIndex(s=>s.title.toLowerCase()===el.value.trim().toLowerCase());
  el.oninput=()=>{$('#store').disabled=!el.value.trim();$('#store').textContent=existing()>=0?'Replace search':'Save';};
  $('#store').onclick=()=>{
    const record={title:el.value.trim(),f:structuredClone(f),sort:{...sort},mode,cols:[...modes[mode]]};
    const i=existing();if(i>=0)saved[i]=record;else saved.push(record);
    put('searches',saved);dlg.close();badges();toast('Saved '+record.title);
  };
  el.onkeydown=e=>{if(e.key==='Enter')$('#store').click();};el.focus();
}
function searchesDialog(){
  dialog('Saved searches',saved.length?saved.map((s,i)=>`<div class="savedRow"><button data-load="${i}">${icon('folder')}<span>${esc(s.title)}</span><div class="grow"></div>${icon('right')}</button><button title="Remove search" class="icon" data-delete="${i}">${icon('trash')}</button></div>`).join(''):'<p class="minor">Use Save search to keep your favourite combinations of filters here.</p>');
  $('.dlgBody').onclick=e=>{
    const btn=e.target.closest('button');if(!btn)return;
    if(btn.dataset.delete!=null){
      if(btn.dataset.sure!=='1'){btn.dataset.sure='1';btn.className='danger';btn.textContent='Remove?';return;}
      saved.splice(+btn.dataset.delete,1);put('searches',saved);badges();searchesDialog();return;
    }
    const s=structuredClone(saved[+btn.dataset.load]);if(!s)return;
    f=s.f;sort=s.sort;mode=s.mode;if(mode==='custom'){modes.custom=s.cols;put('columns',s.cols);}
    put('mode',mode);preset='';section='profile';dlg.close();renderFilters(true);run();
  };
}
function dateDialog(){
  if(!db)return;
  dialog('Game date',`<p>Age and time left on contracts are calculated from the in-game date. ${db.meta.gameDate?'FM27 reported '+formatDate(db.meta.gameDate)+'.':'The reader could not confirm today’s date. An estimated season date is in use.'}</p>
    <label class="field">Manual date<input type="date" id="manual" value="${esc(db.day)}" min="1900-01-01" max="2200-12-31"></label>
    <p class="hint">A manual date stays active for this manager until you choose Automatic.</p>`,
    '<button id="automatic">Automatic</button><span class="grow"></span>'+cancel+'<button id="useDate" class="primary">Set date</button>');
  const apply=async day=>{put('day.'+starKey,day);dlg.close();await loadPlayers(false);};
  $('#automatic').onclick=()=>apply('');
  $('#useDate').onclick=()=>{if($('#manual').value&&$('#manual').reportValidity())apply($('#manual').value);};
}
function helpDialog(){
  dialog('About FM Gomez',`<article>
    <h3>Reading FM27</h3><p>Open a single-player career and select <b>Refresh game</b> or press <b>F5</b>. Keep the game paused until the read finishes. The most recent successful player list stays available when FM is closed.</p>
    <label class="check"><input id="auto" type="checkbox" ${getPref('auto',false)?'checked':''}>Refresh automatically when the game date changes</label>
    <p class="hint">Checks the date every 15 seconds while FM Gomez is open. Automatic reads are at least one minute apart. Same-day changes need a manual refresh.</p>
    <h3>Patch compatibility</h3><p>${db&&!db.meta.verified?'Your FM '+esc(db.meta.version||'27')+' build is newer than the base reader’s verified versions (27.0 and 27.1). Cross-check important values in the game.':'The reader is designed for Football Manager 27 on Windows.'} Update the game date in the footer if needed. A later FM update may require a new reader.</p>
    <h3>Updates</h3><p>You are running FM Gomez <b>${esc(appVersion||'1.1.0')}</b>. New versions are published on GitHub. When one is available a bar appears at the top. Select <b>Update now</b> to download, verify and restart.</p>
    <label class="check"><input id="autoUpdate" type="checkbox" ${getPref('updates',true)?'checked':''}>Check for updates while FM Gomez is open</label>
    <div class="row"><button id="checkNow">${icon('refresh')}Check now</button><span class="minor grow" id="updateStatus"></span></div>
    <p class="hint">The check asks GitHub for the latest release of JLHITS/FM-Gomez. No player, save or account data is sent.</p>
    <h3>Finding players</h3><p>Use <b>Ctrl K</b> to search names, full names, clubs, nations and IDs. Select one or more positions on the pitch. Use the level menu to change the minimum rating. Add attributes with limits from 1 to 20. You can allow a few misses. Save a search with <b>Ctrl S</b>.</p>
    <p>Filter by place of birth under <b>Profile</b>: town or city, region and country of birth. Separate several places with commas. Regions use the game’s own names, such as País Vasco or Canarias, and common English names also work. The <b>More</b> tab filters every reputation the game stores: current, world and home reputation, club reputation and division reputation.</p>
    <p>Click a row for the full profile. Right-click a row, or use the copy icon beside a name, to copy the player’s full name. The star saves the player to your local shortlist. Tick up to three players, then open Compare. Click column headings to sort. Export CSV saves all results, including hidden ratings.</p>
    <h3>Reading the numbers</h3><p>CA and PA are current and potential ability on a 1–200 scale. Gap is PA minus CA. It is possible room for growth, without any guarantee. Role fit is the mean of eight skills multiplied by five. It excludes position familiarity. Club value is distinct from an asking price. Missing prices are left blank in exports. Zero is a recorded figure.</p>
    <p><b>Growth</b> (0–100) estimates how likely a player is to develop towards his potential. It weighs age against the gap to PA first, then Professionalism, Ambition, playing time, Determination and injury risk, based on published FM development tests. Genie Scout's similar 1–10 Progress Rate is unpublished. Players within two points of PA show a dash.</p>
    <p><b>Likely to sign</b> (0–100) estimates whether a player would join your club. It compares his ability with your best eleven, his club's and league's reputation with yours, the role you could offer, his wage against your top earner, loyalty, contract and transfer status, and UK work permits. The checkbox shows scores of 55 and above. It is an estimate: favoured clubs, recent transfers, budgets and the selling club's stance are not visible to the reader. Confirm with an in-game enquiry.</p>
    <p>Free agents have no identified club. Wage means current pay, not a salary demand. Loans are inferred from the current club and the parent contract. Squad groups, transfer flags, reputation and playing time are best-effort readings. Inverse colouring is used for injury proneness, dirtiness and controversy.</p>
    <h3>Local storage</h3><p>Version ${esc(appVersion||'1.1.0')} · Windows x64. Your last player snapshot and settings stay in <b>%LOCALAPPDATA%\\FM Gomez</b>. Shortlists use the manager name and player ID. Careers that share a manager name can share a shortlist. The app has no sign-in or upload feature.</p>
    <p>Independent community tool. No affiliation with Sports Interactive or SEGA. Read-only reader adapted from mavarobli/FMSuperScout under MIT. Additional field references from barak14/fm-editor.</p>
    <details id="licenses"><summary>Third-party licences and notices</summary><pre>Loading…</pre></details>
  </article>`,'','helpDialog');
  $('#auto').onchange=e=>put('auto',e.target.checked);
  $('#autoUpdate').onchange=e=>{put('updates',e.target.checked);if(e.target.checked)checkUpdates();};
  $('#checkNow').onclick=()=>{$('#updateStatus').textContent='Checking…';checkUpdates(true);};
  $('#licenses').ontoggle=async e=>{
    if(!e.target.open)return;const pre=e.target.querySelector('pre');
    const files=['license.txt','webview.txt','webview-notice.txt','dotnet.txt','desktop.txt','dotnet-notice.txt'];
    pre.textContent=(await Promise.all(files.map(k=>fetch(k).then(r=>r.text())))).join('\n\n');
  };
}

const clampPct=v=>Math.max(0,Math.min(1,v));
function releaseNotes(r){
  dialog('FM Gomez '+r.version,`<p>${esc(appVersion?'You have '+appVersion+'. ':'')}The update downloads from GitHub (${(r.size/1048576).toFixed(0)} MB), is checked against its published SHA-256 and replaces this EXE. FM Gomez then restarts.</p><pre class="notes">${esc(r.notes||'No release notes.')}</pre>`,
    `<button id="openPage" class="link">View on GitHub</button><span class="grow"></span>${cancel}<button class="primary" id="installNow">Update now</button>`);
  $('#openPage').onclick=()=>post('update-page');
  $('#installNow').onclick=()=>{dlg.close();updateAction('install');};
}
const stat=(k,v)=>`<div class="stat"><span>${esc(k)}</span><strong>${esc(v??dash)}</strong></div>`;
function radar(p){
  const axes={Speed:['Pace','Acceleration'],Power:['Strength','JumpingReach'],Defence:['Marking','Tackling','Positioning'],Mental:['Decisions','Concentration','Anticipation'],Passing:['Passing','Vision','Technique'],Attack:['Finishing','OffTheBall','Composure']};
  if(p.pos[0]>=15){axes.Defence=['OneOnOnes','Positioning','Handling'];delete axes.Attack;axes.Reflexes=['Reflexes','Agility'];}
  const values=Object.values(axes).map(keys=>Math.round(keys.reduce((s,k)=>s+db.get(p,k),0)/keys.length));
  const point=(i,r)=>[141+Math.sin(Math.PI*i/3)*r,101-Math.cos(Math.PI*i/3)*r];
  const poly=r=>values.map((v,i)=>point(i,r||v*3.45).join(',')).join(' ');
  return `<svg class="radar" viewBox="0 0 282 202" role="img" aria-label="Attribute groups">${[17,34,51,69].map(r=>`<polygon points="${poly(r)}" stroke="#36414f" fill="none"/>`).join('')}
    ${values.map((v,i)=>`<path d="M141 101L${point(i,69).join(' ')}" stroke="#35404d"/>`).join('')}
    <polygon points="${poly(0)}" fill="#bcf46430" stroke="#bcf464" stroke-width="1.8"/>
    ${Object.keys(axes).map((k,i)=>{const [x,y]=point(i,87),[cx,cy]=point(i,3.45*values[i]);return `<g><title>${axes[k].map(label).join(', ')}</title><circle cx="${cx}" cy="${cy}" r="2.7" fill="#bcf464"/><text fill="#c9d6e1" x="${x}" y="${y+4}" text-anchor="${i===0||i===3?'middle':i<3?'start':'end'}" font-size="11">${k} ${values[i]}</text></g>`;}).join('')}</svg>`;
}
function skillList(p,group){
  return `<section class="skillGroup"><h3>${group}</h3>${Scout.groups[group].map(k=>`<div class="scoreline ${f.ranges[k]?'focused':''}"><span>${label(k)}</span>${grade(db.get(p,k),k)}</div>`).join('')}</section>`;
}
function profile(id){
  const p=db?.idx.get(id); if(!p)return;
  const get=k=>db.get(p,k,f.role);
  const index=rows.indexOf(p);
  const included=compare.includes(id);
  const roles=Object.keys(Scout.roles).map(k=>[k,db.rating(p,k)]).filter(([r,v])=>v!=null&&(/keeper/i.test(r)===(p.pos[0]>=15))).sort((a,b)=>b[1]-a[1]).slice(0,4);
  if(f.role&&!roles.some(([k])=>k===f.role))roles.unshift([f.role,get('role')]);
  const available=p.pos.map((v,i)=>[Scout.positions[i],v]).filter(([,v])=>v>=5).sort((a,b)=>b[1]-a[1]);
  const birthplace=[get('birth'),get('region'),get('birthNat')].filter(Boolean).filter((v,i,a)=>a.indexOf(v)===i).join(', ');
  const growth=db.growth(p),signing=db.signing(p),club=myClub();
  const top=`<div class="person">
    <div class="monogram ${groupClass(p.position.split(', ')[0])}">${esc(p.name.split(/\s+/).map(t=>t.charAt(0)).filter(Boolean).slice(0,2).join(''))}</div>
    <div class="grow"><div class="row nameline"><h1>${esc(p.name)}</h1><button class="icon" id="detailCopy" title="Copy full name: ${esc(fullName(p))}" aria-label="Copy full name">${icon('copy')}</button></div>
      ${p.full&&p.full!==p.name?`<p class="fullname">${esc(p.full)}</p>`:''}
      <p>${esc(p.club||'Free agent')} · ${esc(p.nat)} · ${p.age??dash} yrs · ${esc(p.position)}${birthplace?` · ${icon('pin')} ${esc(birthplace)}`:''}</p></div>
    <button id="detailStar" class="${stars.has(id)?'on':''}">${icon('star')}${stars.has(id)?'Shortlisted':'Shortlist'}</button>
    <button id="detailCompare" class="${included?'on':''}" ${!included&&compare.length>=3?'disabled':''}>${icon('compare')}${included?'Selected':'Compare'}</button>
  </div>
  <div class="factbar">
    ${stat('Current · CA',p.ca)}${stat('Potential · PA',p.pa)}${stat('Gap','+'+p.room)}${stat('Growth',growth.score==null?dash:growth.score+' · '+Scout.growthLabel(growth.score))}${stat('Likely to sign',signing.score==null?dash:signing.score+'% · '+Scout.signLabel(signing.score))}${stat('Value',money(p.value))}${stat('Wage / wk',money(p.wage))}${stat('Expires',formatDate(p.expires))}
  </div>`;
  const details=[['Player ID',p.id],['Born',formatDate(p.dob)],['Height',p.height?p.height+' cm':dash],['Foot',p.foot],['Caps / goals',p.caps+' / '+p.goals],['Division',p.div],['Squad',get('team')],['Shirt no.',p.shirt],['Contract',get('contract')],['Playing time',get('playing')],['Signed',formatDate(p.signed)],['Asking price',money(p.asking)],['Status',get('status')],['Parent club',p.owner],['Moving to',p.deal],['Move date',formatDate(p.when)],['Current rep.',p.rep],['World rep.',p.world],['Home rep.',p.home],['Club rep.',p.clubRep],['Division rep.',p.divRep],['Place of birth',get('birth')],['Birth region',get('region')],['Country of birth',get('birthNat')]];
  const body=top+`<div class="detailLayout">
    <div class="detailsLeft">${radar(p)}
    <h3>Position ratings</h3><div class="positionList">${available.map(([k,v])=>`<span>${badgePos(k)} ${v}</span>`).join('')}</div>
    <h3>Role fit <small>FM Gomez</small></h3>${roles.map(([k,v])=>`<div class="roleline" title="${Scout.roles[k].map(label).join(', ')}"><span>${k}</span><b>${v??dash}%</b><div style="width:${v||0}%"></div></div>`).join('')}
    <p class="hint">Based on attributes only. Check the position ratings separately.</p>
    <h3>Growth <small>${growth.score==null?esc(growth.note||''):growth.score+' / 100'}</small></h3>
    ${growth.factors?.length?growth.factors.map(([k,text,v])=>`<div class="factor"><span>${esc(k)}</span><small>${esc(text)}</small><i style="width:${Math.round(clampPct(v)*100)}%"></i></div>`).join('')+`<p class="hint">Expected CA gain about +${growth.gain}. ${growth.score>=60?'Likely to develop with regular football.':growth.score>=35?'Development is uncertain.':'Unlikely to develop much further.'}</p>`:`<p class="hint">${growth.note==='At potential'?'Current ability is at or within two points of potential.':esc(growth.note||'')}</p>`}
    <h3>Likely to sign <small>${signing.score==null?esc(signing.note||''):signing.score+'%'}</small></h3>
    ${signing.factors?.length?`<p class="hint signhead">${esc(Scout.signLabel(signing.score))} to join ${esc(club)}.</p>`+signing.factors.slice().sort((a,b)=>Math.abs(b[2])-Math.abs(a[2])).slice(0,6).map(([k,text,v])=>`<div class="factor ${v>=0?'up':'down'}"><span>${esc(k)}</span><small>${esc(text)}</small><b>${v>=0?'+':'−'}${Math.min(99,Math.abs(v)).toFixed(Math.abs(v)<10?1:0)}</b></div>`).join('')+'<p class="hint">Estimate only. Favoured clubs, recent transfers, budgets and the selling club are not visible. Confirm with an in-game enquiry.</p>':`<p class="hint">${esc(signing.note||'')}</p>`}
    </div>
    <div class="skills"><div>${skillList(p,'Technical')}${skillList(p,'Hidden')}</div><div>${skillList(p,'Mental')}${skillList(p,'Personality')}${skillList(p,'Feet')}</div><div>${skillList(p,'Physical')}${skillList(p,'Goalkeeping')}</div></div>
    </div><div class="detailsGrid">${details.filter(([,v])=>v!=null&&v!==''&&v!==dash).map(([k,v])=>stat(k,v)).join('')}</div>`;
  const controls=view!=='compare'&&index>=0?`<span class="minor">${pretty(index+1)} of ${pretty(rows.length)}</span><button class="icon" id="prev" title="Previous player" ${!index?'disabled':''}>${icon('left')}</button><button class="icon" id="next" title="Next player" ${index>=rows.length-1?'disabled':''}>${icon('right')}</button>`:'';
  dialog('Player profile',body,'','profileDialog',controls);
  if($('#prev'))$('#prev').onclick=()=>profile(rows[index-1]?.id);
  if($('#next'))$('#next').onclick=()=>profile(rows[index+1]?.id);
  $('#detailStar').onclick=()=>{starPlayer(id);profile(id);};
  $('#detailCopy').onclick=()=>copyText(fullName(p));
  $('#detailCompare').onclick=()=>{markCompare(id);profile(id);};
}
function renderComparison(){
  const holder=$('#comparison');if(view!=='compare')return;
  const players=compare.map(id=>db?.idx.get(id)).filter(Boolean);
  const title=`<div class="titleline"><h1>Compare players</h1><span class="minor">${players.length} / 3</span><div class="grow"></div>${players.length?'<button data-cmp="clear">Clear selection</button>':''}<button data-cmp="back" class="primary">${icon('search')} Find players</button></div>`;
  if(!players.length){holder.innerHTML=title+'<div class="blank">'+blank('compare','Choose players to compare','Tick the boxes next to two or three names in the search results or your shortlist. Selections stay with you as you change filters.')+'</div>';return;}
  const compareLine=k=>{
    const vals=players.map(p=>db.get(p,k,f.role)),skills=Scout.attrs.includes(k);
    const numeric=vals.filter(v=>v!=null&&typeof v==='number');
    const best=['InjuryProneness','Dirtiness','Controversy'].includes(k)?Math.min(...numeric):Math.max(...numeric);
    const highlight=(skills||['ca','pa','role','room','growth','sign','rep','world','home'].includes(k))&&new Set(numeric).size>1;
    return `<tr><td>${label(k)}</td>${vals.map(v=>{
      let html=skills?grade(v,k):['value','wage','asking'].includes(k)?money(v):['expires','dob'].includes(k)?formatDate(v):esc(v==null||v===''?dash:v);
      return `<td class="${highlight&&v===best?'winner':''}">${html}</td>`;
    }).join('')}</tr>`;
  };
  const groups={'Profile':['age','club','position','nat','birth','region','ca','pa','room','growth','sign',...(f.role?['role']:[]),'height','foot','wage','value','expires','contract','status','caps','goals'],'Reputation':['rep','world','home','clubRep','divRep'],...Scout.groups};
  holder.innerHTML=title+`<div class="compareScroll flow"><table><thead><tr><th>${players.length===1?'Select another player':'Attribute'}</th>${players.map(p=>`<th><div class="row"><button class="link" data-profile="${p.id}">${esc(p.name)}</button><button class="icon" data-drop="${p.id}" title="Remove">${icon('x')}</button></div></th>`).join('')}</tr></thead><tbody>${Object.entries(groups).map(([heading,keys])=>`<tr class="compareGroup"><td colspan="${players.length+1}">${heading}</td></tr>${keys.map(compareLine).join('')}`).join('')}</tbody></table></div>`;
}
$('#comparison').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.cmp==='back')navigate('search');
  if(b.dataset.cmp==='clear'){compare=[];badges();renderComparison();}
  if(b.dataset.drop)markCompare(+b.dataset.drop);
  if(b.dataset.profile)profile(+b.dataset.profile);
};
$('#help').onclick=helpDialog;$('#version').onclick=helpDialog;$('#date').onclick=dateDialog;
$('#attributes').onclick=attrDialog;$('#columns').onclick=columnDialog;$('#save').onclick=saveDialog;$('#saved').onclick=searchesDialog;
start();

