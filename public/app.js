const API_BASE = ''; // Leave blank for same-origin Express backend.

const places = [
  {name:'Sodepur Traffic More, Sodepur', lat:22.7006, lon:88.3842},
  {name:'Sodepur Station, Sodepur', lat:22.7000, lon:88.3910},
  {name:'Baranagar Metro Station', lat:22.6321, lon:88.3777},
  {name:'Esplanade Metro Station', lat:22.5645, lon:88.3514},
  {name:'Bengal Chemical Metro Station', lat:22.5836, lon:88.4105},
  {name:'Mani Square Mall, Kankurgachi', lat:22.5773, lon:88.4008},
  {name:'Howrah Railway Station', lat:22.5839, lon:88.3426},
  {name:'Netaji Subhas Chandra Bose Airport', lat:22.6547, lon:88.4467},
  {name:'Sealdah Railway Station', lat:22.5677, lon:88.3706},
  {name:'Victoria Memorial', lat:22.5448, lon:88.3426},
  {name:'New Garia Metro Station', lat:22.4663, lon:88.4058},
  {name:'Sector V, Salt Lake', lat:22.5762, lon:88.4335},
  {name:'Dum Dum Metro Station', lat:22.6213, lon:88.3924},
  {name:'Shyambazar, North Kolkata', lat:22.6010, lon:88.3732}
];

const demoRoutes = {
  'Sodepur Traffic More, Sodepur|Mani Square Mall, Kankurgachi': [
    {label:'Fastest', duration:58, fare:50, transfers:2, legs:[
      leg('AUTO','Auto to Baranagar Metro',12,15,places[0],places[2]),
      leg('METRO','Blue Line to Esplanade',28,20,places[2],places[3]),
      leg('METRO','East-West Line to Bengal Chemical',12,15,places[3],places[4]),
      leg('WALK','Walk to Mani Square',6,0,places[4],places[5])
    ]},
    {label:'Cheapest', duration:72, fare:35, transfers:2, legs:[
      leg('AUTO','Shared auto to Sodepur Station',5,10,places[0],places[1]),
      leg('TRAIN','Local train to Sealdah',34,10,places[1],places[8]),
      leg('AUTO','Auto to Kankurgachi',25,15,places[8],places[5]),
      leg('WALK','Walk to Mani Square',8,0,places[5],places[5])
    ]}
  ]
};
function leg(mode,title,minutes,fare,from,to){return {mode,title,minutes,fare,from,to};}

const $ = id => document.getElementById(id);
const state = { routes:[], selected:null, activeInput:null };
const popular = [
 ['Sodepur Traffic More, Sodepur','Mani Square Mall, Kankurgachi'],
 ['Howrah Railway Station','Sector V, Salt Lake'],
 ['Netaji Subhas Chandra Bose Airport','Esplanade Metro Station'],
 ['Dum Dum Metro Station','New Garia Metro Station'],
 ['Sealdah Railway Station','Victoria Memorial']
];

function showView(id){document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));$(id).classList.add('active');window.scrollTo({top:0,behavior:'smooth'});}
function init(){
  $('popularRoutes').innerHTML=popular.map(([a,b])=>`<button class="chip" data-from="${a}" data-to="${b}">${short(a)} → ${short(b)}</button>`).join('');
  renderRecent();
  ['fromInput','toInput'].forEach(id=>{$(id).addEventListener('input',e=>showSuggestions(e.target));$(id).addEventListener('focus',e=>showSuggestions(e.target));});
  document.addEventListener('click',e=>{if(!e.target.closest('.field')&&!e.target.closest('.suggestions'))$('suggestions').classList.add('hidden');});
  $('findRouteBtn').onclick=findRoutes;
  $('swapBtn').onclick=()=>{const a=$('fromInput').value;$('fromInput').value=$('toInput').value;$('toInput').value=a;};
  document.querySelectorAll('.clear-input').forEach(b=>b.onclick=()=>{$(b.dataset.target).value='';$(b.dataset.target).focus();});
  document.querySelectorAll('.back-btn').forEach(b=>b.onclick=()=>showView(b.dataset.back));
  $('clearRecent').onclick=()=>{localStorage.removeItem('goanywhere-recents');renderRecent();};
  $('themeBtn').onclick=()=>document.body.classList.toggle('light');
  $('popularRoutes').onclick=e=>{const b=e.target.closest('.chip');if(!b)return;$('fromInput').value=b.dataset.from;$('toInput').value=b.dataset.to;findRoutes();};
  $('recentRoutes').onclick=e=>{const row=e.target.closest('.recent-item');if(!row)return;$('fromInput').value=row.dataset.from;$('toInput').value=row.dataset.to;findRoutes();};
}
function short(s){return s.split(',')[0].replace(' Traffic More','').replace(' Railway Station','').replace(' Metro Station','');}
function showSuggestions(input){
 state.activeInput=input;const q=input.value.trim().toLowerCase();const matches=places.filter(p=>!q||p.name.toLowerCase().includes(q)).slice(0,7);
 $('suggestions').innerHTML=matches.map(p=>`<div class="suggestion" data-name="${p.name}">${p.name}</div>`).join('');$('suggestions').classList.toggle('hidden',!matches.length);
 $('suggestions').onclick=e=>{const s=e.target.closest('.suggestion');if(!s)return;state.activeInput.value=s.dataset.name;$('suggestions').classList.add('hidden');};
}
async function findRoutes(){
 const from=$('fromInput').value.trim(),to=$('toInput').value.trim();if(!from||!to)return alert('Enter both starting point and destination.');
 const btn=$('findRouteBtn');btn.disabled=true;btn.textContent='Finding routes…';
 try{state.routes=await fetchRoutes(from,to);renderRoutes(from,to);saveRecent(from,to);showView('routesView');}catch(err){alert(err.message||'Could not find a route.');}finally{btn.disabled=false;btn.textContent='Find route';}
}
async function fetchRoutes(from,to){
 const fromP=findPlace(from),toP=findPlace(to);
 try{
   const r=await fetch(`${API_BASE}/api/plan?from=${encodeURIComponent(fromP.lat+','+fromP.lon)}&to=${encodeURIComponent(toP.lat+','+toP.lon)}`);
   if(r.ok){const data=await r.json();if(data.routes?.length)return data.routes;}
 }catch(_){ }
 const exact=demoRoutes[`${from}|${to}`]||demoRoutes[`${to}|${from}`];if(exact)return exact;
 return generateFallback(fromP,toP);
}
function findPlace(name){return places.find(p=>p.name===name)||places.find(p=>p.name.toLowerCase().includes(name.toLowerCase()))||{name,lat:22.5726,lon:88.3639};}
function generateFallback(a,b){
 const km=haversine(a,b),minutes=Math.max(18,Math.round(km*4.4));
 return [
  {label:'Recommended',duration:minutes,fare:Math.max(20,Math.round(km*4/5)*5),transfers:1,legs:[leg('AUTO',`Auto/bus from ${short(a.name)} to nearest rapid-transit stop`,Math.round(minutes*.25),15,a,{...a,name:'Nearest transit stop'}),leg('METRO',`Rapid transit towards ${short(b.name)}`,Math.round(minutes*.55),20,{...a,name:'Transit stop'},{...b,name:'Destination transit stop'}),leg('WALK',`Walk to ${short(b.name)}`,Math.round(minutes*.2),0,{...b,name:'Destination transit stop'},b)]},
  {label:'Fewer transfers',duration:minutes+14,fare:Math.max(25,Math.round(km*5/5)*5),transfers:0,legs:[leg('AUTO',`Direct bus/auto corridor towards ${short(b.name)}`,minutes+8,Math.max(25,Math.round(km*5/5)*5),a,b),leg('WALK',`Walk to ${short(b.name)}`,6,0,b,b)]}
 ];
}
function haversine(a,b){const R=6371,dLat=(b.lat-a.lat)*Math.PI/180,dLon=(b.lon-a.lon)*Math.PI/180;const x=Math.sin(dLat/2)**2+Math.cos(a.lat*Math.PI/180)*Math.cos(b.lat*Math.PI/180)*Math.sin(dLon/2)**2;return 2*R*Math.asin(Math.sqrt(x));}
function renderRoutes(from,to){
 $('routeSummary').textContent=`${from} → ${to}`;
 $('routeCards').innerHTML='';
 state.routes.forEach((route,i)=>{
  const node=$('routeCardTemplate').content.cloneNode(true);node.querySelector('.badge').textContent=route.label;node.querySelector('.route-metrics').innerHTML=`<span>◷ ${route.duration} min</span><span>₹ ${route.fare}</span>`;
  node.querySelector('.legs').innerHTML=route.legs.map((l,j)=>`${j?'<span class="leg-sep">›</span>':''}<span class="leg-pill ${l.mode.toLowerCase()}">${icon(l.mode)} ${l.minutes}m</span>`).join('');
  node.querySelector('.transfers').textContent=`↪ ${route.transfers} transfer${route.transfers===1?'':'s'}`;node.querySelector('.view-route').onclick=()=>openDetails(i);$('routeCards').appendChild(node);
 });
}
function icon(mode){return ({AUTO:'▣',METRO:'▤',TRAIN:'▦',BUS:'▰',WALK:'↝'})[mode]||'•';}
function openDetails(i){state.selected=state.routes[i];const from=$('fromInput').value,to=$('toInput').value;$('detailsSummary').textContent=`${short(from)} → ${short(to)}`;
 const r=state.selected;$('tripHero').innerHTML=`<span class="badge">${r.label}</span><h3>${from} → ${to}</h3><div class="trip-meta"><span>◷ ${r.duration} min</span><span>₹ ${r.fare}</span><span>↪ ${r.transfers} transfers</span></div>`;
 $('stepsTimeline').innerHTML=r.legs.map(l=>`<article class="step ${l.mode.toLowerCase()}"><h3>${l.from.name}</h3><div class="step-card"><strong>${icon(l.mode)} ${l.title}</strong><p>${l.minutes} min · ${l.fare?`₹${l.fare}`:'No fare'}</p></div></article>`).join('')+`<article class="step"><h3>${r.legs.at(-1).to.name}</h3></article>`;showView('detailsView');
}

function saveRecent(from,to){const items=JSON.parse(localStorage.getItem('goanywhere-recents')||'[]').filter(x=>x.from!==from||x.to!==to);items.unshift({from,to,date:Date.now()});localStorage.setItem('goanywhere-recents',JSON.stringify(items.slice(0,4)));renderRecent();}
function renderRecent(){const items=JSON.parse(localStorage.getItem('goanywhere-recents')||'[]');const defaults=items.length?items:[{from:'Sodepur Traffic More, Sodepur',to:'Netaji Subhas Chandra Bose Airport'},{from:'Sodepur Traffic More, Sodepur',to:'Shyambazar, North Kolkata'}];$('recentRoutes').innerHTML=defaults.map(x=>`<div class="recent-item" data-from="${x.from}" data-to="${x.to}"><div class="recent-icon">◴</div><div><strong>${short(x.from)} → ${short(x.to)}</strong><span>${x.from.split(',').at(-1).trim()} · ${x.to.split(',').at(-1).trim()}</span></div><b>→</b></div>`).join('');}
init();
