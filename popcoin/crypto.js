// 👀 REAL crypto (watch only) — moved here from unit-comparison.html. Same code, same saved list key 'uc-watch-v1'.
(function(){
const $=s=>document.querySelector('#v-crypto '+s);
const usd=(n,d=2)=>n==null?'?':'$'+Number(n).toLocaleString('en-GB',{maximumFractionDigits:d});
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let PRICES={},LIST=[],SORT={k:'rank',d:1};
async function getPrices(){
 const r=await fetch('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum&vs_currencies=usd');
 if(!r.ok)throw new Error(r.status);Object.assign(PRICES,await r.json());return PRICES;}
const big=n=>n==null?'?':n>=1e12?usd(n/1e12,2)+' trillion':n>=1e9?usd(n/1e9,1)+' billion':usd(n/1e6,0)+' million';
const pr=n=>n==null?'—':usd(n,n<1?4:2);
function fromStore(){return UC_COINS.slice().sort((a,b)=>a.rank-b.rank).slice(0,20).map((c,i)=>({...c,rank:i+1}));}
function useLive(m){const by=Object.fromEntries(UC_COINS.map(c=>[c.id,c]));
 return m.slice(0,20).map(x=>{const c=by[x.id]||{id:x.id,name:x.name,ticker:x.symbol.toUpperCase(),emoji:'🪙',year:'?',use:'—',speed:'—',what:'A top 20 coin by market value. No plain write-up yet, we will add one soon.',pros:[],cons:[],raw:1};
  if(x.image)c.img=x.image;PRICES[x.id]={usd:x.current_price};return {...c,rank:x.market_cap_rank,price:x.current_price,cap:x.market_cap,ch:x.price_change_percentage_24h};});}
const COLS=[['rank','#',c=>c.rank,1],['name','Coin',c=>`${c.emoji} ${esc(c.name)} <span class="dim">${c.ticker}</span>`],['price','Price',c=>pr(c.price),1],['cap','Market value',c=>big(c.cap),1],['ch','24 hour change',c=>c.ch==null?'—':`<span style="color:${c.ch>=0?'var(--good)':'var(--bad)'}">${c.ch>=0?'▲':'▼'} ${Math.abs(c.ch).toFixed(1)}%</span>`,1],['year','Launched',c=>c.year,1],['use','What it is for',c=>esc(c.use)],['speed','Speed and fees',c=>esc(c.speed)]];
function drawTable(){const k=SORT.k,d=SORT.d;const rows=LIST.slice().sort((a,b)=>{let x=a[k],y=b[k];if(x==null||x==='?')return 1;if(y==null||y==='?')return -1;return (typeof x==='string'?x.localeCompare(y):x-y)*d;});
 $('#coinTable').innerHTML='<tr>'+COLS.map(c=>`<th data-k="${c[0]}">${c[1]}${SORT.k===c[0]?(d>0?' ▲':' ▼'):''}</th>`).join('')+'</tr>'+rows.map(r=>'<tr>'+COLS.map(c=>`<td class="${c[3]?'num':''}">${c[2](r)}</td>`).join('')+'</tr>').join('');}
$('#coinTable').onclick=e=>{const k=e.target.dataset&&e.target.dataset.k;if(!k)return;SORT=SORT.k===k?{k,d:-SORT.d}:{k,d:['cap','price','ch'].includes(k)?-1:1};drawTable();};
function drawCoins(){drawTable();
 $('#coinGrid').innerHTML=LIST.concat([UC_POPCOIN]).map(c=>`<div class="card ${c.soon?'soon':''}"><h3>${c.rank&&!c.soon?`<span class="dim">#${c.rank}</span> `:''}${c.emoji} ${esc(c.name)} ${c.ticker?`<span class="dim">(${c.ticker})</span>`:''}</h3>
 <div class="price">${c.soon?'Coming later':pr(c.price)}</div><p>${esc(c.what)}</p>${c.pros.length?`<b>Good sides</b><ul class="pros">${c.pros.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}${c.cons.length?`<b>Bad sides</b><ul class="cons">${c.cons.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}</div>`).join('');}
LIST=fromStore();drawCoins();
fetch('https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=20&page=1&price_change_percentage=24h')
 .then(r=>{if(!r.ok)throw 0;return r.json()}).then(m=>{LIST=useLive(m);drawCoins();$('#priceMsg').textContent='Live top 20 ✔ updated '+new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});})
 .catch(()=>{$('#priceMsg').textContent='📴 Can\'t reach live prices right now, so this is our saved list (order may be a bit old). Try again later.';});

// 👀 Watch-only wallet
const KEY='uc-watch-v1';let WATCH=[],PASS=null;
function looksSecret(s){const t=s.trim();const words=t.toLowerCase().split(/\s+/);
 if(words.length>=11&&words.every(w=>/^[a-z]{3,8}$/.test(w)))return 'That looks like recovery words';
 if(/^(0x)?[0-9a-fA-F]{64}$/.test(t))return 'That looks like a secret key';
 if(/^[5KL][1-9A-HJ-NP-Za-km-z]{50,51}$/.test(t))return 'That looks like a secret key';
 if(/^[xyz]prv/i.test(t))return 'That looks like a secret key';return null;}
function kind(a){if(/^0x[0-9a-fA-F]{40}$/.test(a))return 'eth';if(/^(bc1[02-9ac-hj-np-z]{11,71}|[13][1-9A-HJ-NP-Za-km-z]{25,34})$/.test(a))return 'btc';return null;}
const enc=new TextEncoder(),dec=new TextDecoder();const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))),unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function dkey(p,salt){const k=await crypto.subtle.importKey('raw',enc.encode(p),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:250000,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);}
async function save(){if(PASS){const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
 const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},await dkey(PASS,salt),enc.encode(JSON.stringify(WATCH)));
 localStorage.setItem(KEY,JSON.stringify({locked:1,salt:b64(salt),iv:b64(iv),ct:b64(ct)}));}else localStorage.setItem(KEY,JSON.stringify({locked:0,list:WATCH}));}
function stored(){try{return JSON.parse(localStorage.getItem(KEY))}catch(e){return null}}
const msg=(t)=>$('#wMsg').textContent=t;
async function bal(w){try{if(w.k==='btc'){const r=await fetch('https://mempool.space/api/address/'+w.a);if(!r.ok)throw 0;const j=await r.json();
  return ((j.chain_stats.funded_txo_sum-j.chain_stats.spent_txo_sum)+(j.mempool_stats.funded_txo_sum-j.mempool_stats.spent_txo_sum))/1e8;}
 for(const u of['https://ethereum-rpc.publicnode.com','https://cloudflare-eth.com']){try{const r=await fetch(u,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'eth_getBalance',params:[w.a,'latest']})});const j=await r.json();if(j.result)return Number(BigInt(j.result))/1e18;}catch(e){}}throw 0;}catch(e){return null}}
async function drawWatch(){const st=stored();
 if(st&&st.locked&&!PASS){$('#watchList').innerHTML='<div class="card">🔒 Your list is locked. Type your passphrase above and tap Unlock.</div>';return;}
 if(!WATCH.length){$('#watchList').innerHTML='<div class="card dim">Nothing watched yet. Paste a public address above 🙂</div>';return;}
 if(!PRICES.bitcoin)try{await getPrices()}catch(e){}
 $('#watchList').innerHTML=WATCH.map((w,i)=>`<div class="card"><h3>${w.k==='btc'?'🟠 Bitcoin':'💎 Ethereum'} ${esc(w.l||'')}</h3><div class="dim" style="word-break:break-all">${esc(w.a)}</div><div class="price" id="b${i}">Checking…</div><button class="btn" data-del="${i}">Stop watching</button></div>`).join('');
 WATCH.forEach(async(w,i)=>{const b=await bal(w);const el=$('#b'+i);if(!el)return;const p=PRICES[w.k==='btc'?'bitcoin':'ethereum'];
  el.innerHTML=b==null?'📴 Balance unavailable right now':`${b.toLocaleString('en-GB',{maximumFractionDigits:8})} ${w.k==='btc'?'BTC':'ETH'}`+(p?` <span class="dim">≈ ${usd(b*p.usd)}</span>`:'');});}
$('#watchList').onclick=e=>{const i=e.target.dataset.del;if(i!=null){WATCH.splice(+i,1);save();drawWatch();}};
$('#addBtn').onclick=()=>{const a=$('#addr').value.trim();const s=looksSecret(a);
 if(s){$('#addr').value='';msg('🛑 '+s+'! Please never paste those anywhere. I cleared it and saved nothing. Use your PUBLIC address instead.');return;}
 const k=kind(a);if(!k){msg('🤔 That doesn\'t look like a Bitcoin or Ethereum public address.');return;}
 if(stored()?.locked&&!PASS){msg('🔒 Unlock your list first.');return;}
 if(WATCH.some(w=>w.a===a)){msg('Already watching that one 👀');return;}
 WATCH.push({a,k,l:$('#label').value.trim().slice(0,40)});save();$('#addr').value=$('#label').value='';msg('✔ Watching it!');drawWatch();};
$('#lockBtn').onclick=async()=>{const p=$('#pass').value;if(p.length<6){msg('Pick a passphrase of at least 6 characters.');return;}if(stored()?.locked&&!PASS){msg('Unlock first.');return;}PASS=p;await save();$('#pass').value='';msg('🔒 Locked and saved on this device.');};
$('#unlockBtn').onclick=async()=>{const st=stored();if(!st||!st.locked){msg('Nothing locked.');return;}const p=$('#pass').value;
 try{const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(st.iv)},await dkey(p,unb64(st.salt)),unb64(st.ct));WATCH=JSON.parse(dec.decode(pt));PASS=p;$('#pass').value='';msg('🔓 Unlocked!');drawWatch();}catch(e){msg('❌ Wrong passphrase.');}};
$('#plainBtn').onclick=async()=>{if(stored()?.locked&&!PASS){msg('Unlock first.');return;}PASS=null;await save();msg('Lock removed. List saved without encryption.');};
{const st=stored();if(st&&!st.locked)WATCH=st.list||[];}drawWatch();

})();
