// 📅 Planet dates: compare two start dates up to an end date, and the planet birthday calculator.
// Uses the planet data from planets.js (window.UC_PLANETS). Saved in localStorage under uc-planet-dates-v1.
(function(){
const P=window.UC_PLANETS, DAY=86400000, KEY='uc-planet-dates-v1';
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let S={aLabel:'',aDate:'',aTime:'',bLabel:'',bDate:'',bTime:'',endNow:true,endDate:'',endTime:'',bdLabel:'',bdDate:'',bdTime:'',unit:'years'};
try{Object.assign(S,JSON.parse(localStorage.getItem(KEY)||'{}'));}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}};
const pad=n=>String(n).padStart(2,'0');
const dStr=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const tStr=d=>pad(d.getHours())+':'+pad(d.getMinutes());
// a date text like 1990-05-17 plus an optional time like 14:30, read in the time zone of this device
function parse(date,time){
 const m=/^(-?\d{1,6})-(\d{2})-(\d{2})$/.exec(date||'');if(!m)return null;
 const t=/^(\d{2}):(\d{2})$/.exec(time||'')||[0,'00','00'];
 const d=new Date(2000,0,1,0,0,0,0);d.setFullYear(+m[1],+m[2]-1,+m[3]);d.setHours(+t[1],+t[2],0,0);
 return isNaN(d)?null:d;}
const fmtDate=d=>d.toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'});
const fmtDateTime=d=>fmtDate(d)+', '+tStr(d);
const num=(v,max)=>v.toLocaleString('en-GB',{maximumFractionDigits:max});
const numMin=(v,d)=>v.toLocaleString('en-GB',{minimumFractionDigits:d,maximumFractionDigits:d});
function fmtYears(v){return v>=1000?num(v,0):v>=1?numMin(v,1):numMin(v,2);}
function fmtDays(v){return v>=1000?num(v,0):v>=100?num(v,1):num(v,2);}
const dayHours=p=>Math.abs(p.solar); // retrograde planets have a negative spin, so use the size of the solar day
// Earth uses real calendar anniversaries, so an Earth birthday lands on the true calendar date
function anniv(s,k){const d=new Date(s);d.setFullYear(s.getFullYear()+k);return d;}
function yearsBetween(p,s,e){
 if(p.id==='earth'){let y=e.getFullYear()-s.getFullYear();if(anniv(s,y)>e)y--;
  const a=anniv(s,y),b=anniv(s,y+1);return y+(e-a)/(b-a);}
 return (e-s)/(p.year*DAY);}
function daysBetween(p,s,e){return (e-s)/(dayHours(p)*3600000);}
function nextBirthday(p,s,e){
 const age=yearsBetween(p,s,e),k=Math.floor(age)+1;
 const when=p.id==='earth'?anniv(s,k):new Date(s.getTime()+k*p.year*DAY);
 return {age,k,when,daysAway:(when-e)/DAY,sinceLast:(age-Math.floor(age))*p.year};}
const unitY=(p,v)=>{const one=fmtYears(v)==='1.0';return p.id==='moon'?(one?'Moon month':'Moon months'):p.name+(one?' year':' years');};
const unitD=(p,v)=>{const one=fmtDays(v)==='1.00'||fmtDays(v)==='1';return p.name+(one?' day':' days');};
const unitYplain=p=>p.id==='moon'?'Moon month':p.name+' year';

function endDateObj(){
 if(S.endNow)return new Date();
 return parse(S.endDate,S.endTime||'00:00');}
const nameA=()=>S.aLabel.trim()||'Person A', nameB=()=>S.bLabel.trim()||'Person B';

function paintForm(){
 const set=(id,v)=>{const el=$('#'+id);if(el&&el.value!==v)el.value=v;};
 set('pdALabel',S.aLabel);set('pdADate',S.aDate);set('pdATime',S.aTime);
 set('pdBLabel',S.bLabel);set('pdBDate',S.bDate);set('pdBTime',S.bTime);
 if(S.endNow){const n=new Date();set('pdEndDate',dStr(n));set('pdEndTime',tStr(n));}
 else{set('pdEndDate',S.endDate);set('pdEndTime',S.endTime);}
 set('bdLabel',S.bdLabel);set('bdDate',S.bdDate);set('bdTime',S.bdTime);
 $('#pdEndNote').textContent=S.endNow?'Following the clock: today and now':'Fixed end date';
 [...$('#pdUnitSeg').children].forEach(b=>b.classList.toggle('on',b.dataset.u===S.unit));
}

function renderCompare(){
 const out=$('#pdOut'),a=parse(S.aDate,S.aTime),b=parse(S.bDate,S.bTime),e=endDateObj();
 if(!e){out.innerHTML='<p class="msg">📅 Please pick an end date, or press the "Now" button.</p>';return;}
 if(!a&&!b){out.innerHTML='<p class="msg">👆 Pick Start date A (and Start date B if you like) to see how much time passed on every planet. Not sure what to try? Press "Try an example".</p>';return;}
 const starts=[{k:'A',d:a,name:nameA(),cls:'pa'},{k:'B',d:b,name:nameB(),cls:'pb'}];
 const msgs=[];
 starts.forEach(s=>{if(s.d&&s.d>e){msgs.push('⏳ '+esc(s.name)+' starts on '+esc(fmtDate(s.d))+', which is after the end date ('+esc(fmtDate(e))+'). Move the end date later, or the start date earlier, and the bars will appear.');s.bad=true;}});
 const ok=starts.filter(s=>s.d&&!s.bad);
 const both=ok.length===2;
 let html=msgs.map(m=>'<p class="msg pdwarn">'+m+'</p>').join('');
 if(!a||!b)html+='<p class="dim">'+(a?'Add Start date B':'Add Start date A')+' to compare two people side by side. 🙂</p>';
 if(!ok.length){out.innerHTML=html;return;}
 const earth=P.find(p=>p.id==='earth');
 const spanTxt=s=>fmtYears(yearsBetween(earth,s.d,e))+' Earth years';
 html+='<p class="dim">Counting from '+ok.map(s=>'<b>'+esc(s.name)+'</b> ('+esc(fmtDateTime(s.d))+')').join(' and ')+' up to <b>'+esc(fmtDateTime(e))+'</b>.</p>';
 if(both){const [x,y]=ok;const dd=Math.abs(x.d-y.d)/DAY;
  html+='<p>🌍 On Earth, <b>'+esc(x.d<y.d?x.name:y.name)+'</b> started '+(dd<1?'less than one Earth day':num(dd,0)+' Earth days')+' earlier than <b>'+esc(x.d<y.d?y.name:x.name)+'</b>'+(dd>=365?' (about '+fmtYears(dd/365.2425)+' Earth years)':'')+'.</p>';}
 const useDays=S.unit==='days';
 html+=P.map(p=>{
  const rows=ok.map(s=>({s,y:yearsBetween(p,s.d,e),d:daysBetween(p,s.d,e)}));
  const val=r=>useDays?r.d:r.y;
  const max=Math.max(...rows.map(val),1e-12);
  const lines=rows.map(r=>'<div class="pdline"><span class="pdwho '+r.s.cls+'" title="'+esc(r.s.name)+'">'+esc(r.s.name)+'</span>'+
   '<span class="track"><span class="b '+r.s.cls+'" style="width:'+Math.max(1.5,val(r)/max*100).toFixed(1)+'%"></span></span>'+
   '<span class="v"><b>'+fmtYears(r.y)+'</b> '+unitY(p,r.y)+' · <b>'+fmtDays(r.d)+'</b> '+unitD(p,r.d)+'</span></div>').join('');
  let diff='';
  if(rows.length===2){const dy=rows[0].y-rows[1].y,dd=rows[0].d-rows[1].d,big=dy>=0?rows[0]:rows[1],sm=dy>=0?rows[1]:rows[0];
   diff='<div class="pddiff">↔️ Difference: <b>'+fmtYears(Math.abs(dy))+'</b> '+unitY(p,Math.abs(dy))+' and <b>'+fmtDays(Math.abs(dd))+'</b> '+unitD(p,Math.abs(dd))+(Math.abs(dy)>0?' ('+esc(big.s.name)+' has more)':'')+'</div>';}
  return '<div class="pdrow"><div class="pdh">'+p.emoji+' '+p.name+(p.retro?' <span class="ptag retro" title="Spins backwards">↺ spins backwards</span>':'')+'</div>'+lines+diff+'</div>';}).join('');
 html+='<p class="dim">Dates and times are read in the time zone of this device. Days are solar days (noon to noon). Backwards spinners (Venus, Uranus and Pluto) still count one day per Sun-to-Sun cycle, so their day lengths are used as plain positive numbers. Earth years follow the calendar; other worlds use the NASA year lengths above.</p>';
 out.innerHTML=html;
}

function renderBirthday(){
 const out=$('#bdOut'),s=parse(S.bdDate,S.bdTime),e=endDateObj();
 if(!e){out.innerHTML='<p class="msg">📅 Please pick an end date above, or press "Now".</p>';return;}
 if(!s){out.innerHTML='<p class="msg">🎂 Pick a birth date to see your age on every planet. Try the "Use date A" or "Use date B" buttons.</p>';return;}
 const who=S.bdLabel.trim()||'You';
 if(s>e){out.innerHTML='<p class="msg pdwarn">⏳ That birth date is after the end date ('+esc(fmtDate(e))+'), so nobody is born yet! Move the end date later, or pick an earlier birth date.</p>';return;}
 const rows=P.map(p=>({p,n:nextBirthday(p,s,e)}));
 const soon=rows.filter(r=>r.p.id!=='moon'&&r.n.daysAway<=30).sort((x,y)=>x.n.daysAway-y.n.daysAway);
 let html='<p class="dim">Counting from <b>'+esc(fmtDateTime(s))+'</b> up to <b>'+esc(fmtDateTime(e))+'</b>.</p>';
 html+=soon.length?'<div class="note bdsoon">'+soon.map(r=>'🎂 <b>Planet birthday!</b> '+(who==='You'?'Your':esc(who)+"'s")+' '+r.p.emoji+' '+r.p.name+' birthday is '+(r.n.daysAway<1?'today or tomorrow':'in '+Math.ceil(r.n.daysAway)+' Earth days')+' ('+esc(fmtDate(r.n.when))+').').join('<br>')+'</div>'
  :'<p class="dim">No planet birthdays in the next 30 days. Scroll down to see them all. 🪐</p>';
 html+='<div class="bdgrid">'+rows.map(r=>{const p=r.p,n=r.n,hot=p.id!=='moon'&&n.daysAway<=30;
  return '<div class="bdcard'+(hot?' hot':'')+'" style="border-left:4px solid '+p.color+'">'+
   '<h4>'+p.emoji+' '+p.name+(hot?' <span class="bdtag">planet birthday 🎂</span>':'')+'</h4>'+
   '<div class="bdage">'+(who==='You'?'You are':esc(who)+' is')+' <b>'+fmtYears(n.age)+'</b> '+unitY(p,n.age)+' old</div>'+
   '<div class="dim">'+(p.id==='moon'?'Next Moon month mark: ':'Next '+p.name+' birthday: ')+'<b>'+esc(fmtDate(n.when))+'</b> ('+(who==='You'?"you'll":'age')+(who==='You'?' be ':' ')+n.k+')</div>'+
   '<div class="dim">In '+(n.daysAway<1?'less than one Earth day':Math.ceil(n.daysAway).toLocaleString('en-GB')+' Earth days')+(p.id==='earth'?' · Earth birthdays follow the calendar':'')+'</div></div>';}).join('')+'</div>';
 out.innerHTML=html;
}
function render(){paintForm();renderCompare();renderBirthday();}

// inputs
const bind=(id,key,extra)=>{const el=$('#'+id);el.addEventListener('input',()=>{S[key]=el.value;if(extra)extra();save();renderCompare();renderBirthday();});};
bind('pdALabel','aLabel');bind('pdADate','aDate');bind('pdATime','aTime');
bind('pdBLabel','bLabel');bind('pdBDate','bDate');bind('pdBTime','bTime');
bind('pdEndDate','endDate',()=>{S.endNow=false;S.endTime=$('#pdEndTime').value;$('#pdEndNote').textContent='Fixed end date';});
bind('pdEndTime','endTime',()=>{S.endNow=false;S.endDate=$('#pdEndDate').value;$('#pdEndNote').textContent='Fixed end date';});
bind('bdLabel','bdLabel');bind('bdDate','bdDate');bind('bdTime','bdTime');
$('#pdNowBtn').onclick=()=>{S.endNow=true;save();render();};
$('#pdUnitSeg').onclick=e=>{const u=e.target.dataset.u;if(!u)return;S.unit=u;save();render();};
$('#pdExample').onclick=()=>{Object.assign(S,{aLabel:'Person A',aDate:'1990-05-17',aTime:'',bLabel:'Person B',bDate:'1995-11-03',bTime:''});save();render();};
$('#pdClear').onclick=()=>{Object.assign(S,{aLabel:'',aDate:'',aTime:'',bLabel:'',bDate:'',bTime:'',bdLabel:'',bdDate:'',bdTime:'',endNow:true,endDate:'',endTime:''});save();render();};
$('#bdUseA').onclick=()=>{S.bdDate=S.aDate;S.bdTime=S.aTime;S.bdLabel=S.aLabel;save();render();};
$('#bdUseB').onclick=()=>{S.bdDate=S.bDate;S.bdTime=S.bTime;S.bdLabel=S.bLabel;save();render();};
render();
setInterval(()=>{if(S.endNow&&!document.hidden&&!(document.activeElement&&/^(pd|bd)/.test(document.activeElement.id||''))){render();}},30000);
window.UC_PLANET_DATES={yearsBetween,daysBetween,nextBirthday,state:()=>S};
})();
