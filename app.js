'use strict';
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const CC=Object.fromEntries(COUNTRIES.map(c=>[c.c,c]));
let S={places:{},trips:[],theme:'negro',favs:[],v:'#34d3a6',w:'#ffb547',backup:''},db,tab='map',filter='';

/* Datos */
const idb=()=>new Promise((ok,no)=>{const r=indexedDB.open('doonde',1);r.onupgradeneeded=()=>r.result.createObjectStore('s');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
function save(){return new Promise(ok=>{const fail=()=>{toast('No se pudo guardar. Revisa el espacio libre.');ok(false)};
 if(!db)return fail();const t=db.transaction('s','readwrite');t.objectStore('s').put(S,'state');t.oncomplete=()=>ok(true);t.onabort=fail})}
function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(t.h);t.h=setTimeout(()=>t.hidden=true,3000)}
function theme(){const r=document.documentElement;r.dataset.t=S.theme;r.style.setProperty('--v',S.v);r.style.setProperty('--w',S.w);draw()}

/* Mapa */
const cv=$('#map'),ctx=cv.getContext('2d'),D=180/Math.PI;
const mil=l=>1.25*Math.log(Math.tan(Math.PI/4+.4*l/D))*D,TOP=mil(84),H=TOP-mil(-58);
const px=lon=>lon+180,py=lat=>TOP-mil(lat);
const paths=Object.entries(GEO).map(([c,rings])=>{const p=new Path2D();let a=1e9,b=-1e9,y0=1e9,y1=-1e9;
 for(const r of rings){let lo=1e9,hi=-1e9;for(let i=0;i<r.length;i+=2){lo=Math.min(lo,r[i]);hi=Math.max(hi,r[i])}
  for(const o of [0,hi>180?-360:lo<-180?360:null]){if(o===null)continue;
   for(let i=0;i<r.length;i+=2){const x=px(r[i]+o),y=py(r[i+1]);i?p.lineTo(x,y):p.moveTo(x,y);a=Math.min(a,x);b=Math.max(b,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}p.closePath()}}
 return{c,p,area:(b-a)*(y1-y0)}}).sort((a,b)=>b.area-a.area);
let k=1,tx=0,ty=0,W=0,h=0,raf=0;
function clamp(){const min=W/360;k=Math.max(min,Math.min(k,min*80));
 const c=(t,size,view)=>size<view?(view-size)/2:Math.min(0,Math.max(view-size,t));tx=c(tx,360*k,W);ty=c(ty,H*k,h)}
function fit(){k=W/360;tx=ty=0;clamp();draw()}
function resize(){const d=devicePixelRatio||1,first=!W;W=innerWidth;h=innerHeight;cv.width=W*d;cv.height=h*d;
 if(first){k=Math.max(W/360,h*.55/H);tx=W/2-px(10)*k;ty=0}clamp();draw()}
function zoom(f,x=W/2,y=h/2){const o=k;k*=f;const min=W/360;k=Math.max(min,Math.min(k,min*80));tx=x-(x-tx)*k/o;ty=y-(y-ty)*k/o;clamp();draw()}
function draw(){if(!raf)raf=requestAnimationFrame(paint)}
function paint(){raf=0;const d=devicePixelRatio||1,st=getComputedStyle(document.documentElement),col=n=>st.getPropertyValue(n).trim();
 ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cv.width,cv.height);ctx.setTransform(d*k,0,0,d*k,d*tx,d*ty);
 ctx.save();ctx.beginPath();ctx.rect(0,0,360,H);ctx.clip();ctx.lineWidth=.6/k;ctx.lineJoin='round';ctx.strokeStyle=col('--sea');
 for(const{c,p}of paths){const s=S.places[c]?.s;ctx.fillStyle=col(s?'--'+s:'--land');ctx.fill(p,'evenodd');ctx.stroke(p)}
 ctx.restore();ctx.setTransform(d,0,0,d,0,0);ctx.font='600 12px system-ui';ctx.lineWidth=3;
 for(const q of Object.values(S.places)){if(!q.name||!q.ll)continue;const x=px(q.ll[0])*k+tx,y=py(q.ll[1])*k+ty;
  ctx.beginPath();ctx.arc(x,y,6,0,7);ctx.fillStyle=col('--'+q.s);ctx.strokeStyle=col('--fg');ctx.lineWidth=2;ctx.fill();ctx.stroke();
  if(k>W/360*6){ctx.lineWidth=3;ctx.strokeStyle=col('--bg');ctx.strokeText(q.name,x+10,y+4);ctx.fillStyle=col('--fg');ctx.fillText(q.name,x+10,y+4)}}}
function tap(x,y){const hit=Object.entries(S.places).find(([,q])=>q.name&&q.ll&&Math.hypot(px(q.ll[0])*k+tx-x,py(q.ll[1])*k+ty-y)<18);
 if(hit)return placeSheet(hit[0]);
 const mx=(x-tx)/k,my=(y-ty)/k;ctx.setTransform(1,0,0,1,0,0);
 for(let i=paths.length-1;i>=0;i--)if(ctx.isPointInPath(paths[i].p,mx,my,'evenodd')){draw();return countrySheet(paths[i].c)}}
const pts=new Map();let moved=0,start,multi=false;
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);if(!pts.size){moved=0;multi=false;start=[e.clientX,e.clientY]}else multi=true;pts.set(e.pointerId,[e.clientX,e.clientY])};
cv.onpointermove=e=>{const old=pts.get(e.pointerId);if(!old)return;const now=[e.clientX,e.clientY];
 if(pts.size===1){tx+=now[0]-old[0];ty+=now[1]-old[1];moved=Math.max(moved,Math.hypot(now[0]-start[0],now[1]-start[1]));clamp();draw()}
 else{const o=[...pts].find(([id])=>id!==e.pointerId)[1],a=Math.hypot(old[0]-o[0],old[1]-o[1]),b=Math.hypot(now[0]-o[0],now[1]-o[1]);
  tx+=(now[0]-old[0])/2;ty+=(now[1]-old[1])/2;if(a)zoom(b/a,(now[0]+o[0])/2,(now[1]+o[1])/2)}
 pts.set(e.pointerId,now)};
cv.onpointerup=e=>{pts.delete(e.pointerId);if(!pts.size&&!multi&&moved<8)tap(e.clientX,e.clientY)};
cv.onpointercancel=e=>pts.delete(e.pointerId);
cv.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY/300),e.clientX,e.clientY)};
function focusOn(ll,z){k=W/360*z;tx=W/2-px(ll[0])*k;ty=h/3-py(ll[1])*k;clamp();draw()}

/* Paneles */
function open(html){$('#box').innerHTML=html;$('#sheet').hidden=false;$('#box').scrollTop=0}
function close(){$('#sheet').hidden=true}
const head=t=>`<div class="row" style="margin:0"><h3 class="grow" style="margin:0">${t}</h3><button class="btn" data-a="close">Cerrar</button></div>`;
const label=q=>`${CC[q.cc]?.f||''} ${esc(q.name||CC[q.cc]?.n)}`;
const item=([key,q])=>`<button class="card gl" data-a="place" data-id="${esc(key)}"><span class="dot ${q.s}"></span>${label(q)}
<div class="mut">${q.name?esc(CC[q.cc]?.n)+'. ':''}${q.s==='v'?'Visitado':'Prioridad '+['baja','media','alta'][q.prio??1]}${q.note?'\n'+esc(q.note):''}</div>${thumbs(q.photos)}</button>`;
const thumbs=p=>p?.length?`<div class="ph">${p.map(s=>`<div><img src="${esc(s)}" alt="Foto"></div>`).join('')}</div>`:'';

function setStatus(key,base,s){const q=S.places[key]||{...base,note:'',prio:1,photos:[]};
 if(!s){if((q.note||q.photos.length)&&!confirm('Se borrarán sus notas y fotos. ¿Continuar?'))return false;delete S.places[key]}
 else{q.s=s;S.places[key]=q;if(s==='v'&&q.name&&S.places[q.cc]?.s!=='v')setStatus(q.cc,{cc:q.cc},'v')}
 save();draw();render();return true}
const states=(key,q)=>`<div class="row">${[['v','Visitado'],['w','Quiero ir'],['','Sin marcar']].map(([s,t])=>`<button class="btn grow ${(S.places[key]?.s||'')===s?'on':''}" data-a="state" data-id="${esc(key)}" data-s="${s}">${t}</button>`).join('')}</div>`;

let cur;
function countrySheet(cc){cur=cc;const c=CC[cc];if(!c)return;
 const mine=Object.entries(S.places).filter(([,q])=>q.cc===cc&&q.name);
 open(head(c.f+' '+esc(c.n))+states(cc)+(S.places[cc]?`<button class="btn row" data-a="place" data-id="${cc}">Fecha, notas y fotos</button>`:'')+
 `<h3>Ciudades</h3>${mine.map(item).join('')}<label>Buscar o escribir una ciudad<input id="cq" autocomplete="off"></label><div id="cr"></div>`);cities('')}
function cities(t){const n=norm(t.trim()),found=CITIES.filter(c=>c[1]===cur&&norm(c[0]).includes(n)).slice(0,8);
 $('#cr').innerHTML=found.map(c=>`<button class="card gl" data-a="city" data-id="${esc(c[0])}" data-lon="${c[2]}" data-lat="${c[3]}">${esc(c[0])}</button>`).join('')+
 (n&&!found.some(c=>norm(c[0])===n)?`<button class="card gl" data-a="city" data-id="${esc(t.trim())}">Añadir «${esc(t.trim())}» (sin punto en el mapa)</button>`:'')}
function searchSheet(){open(head('Elige un país')+'<label>Nombre<input id="sq" autocomplete="off"></label><div id="sr"></div>');countries('')}
function countries(t){$('#sr').innerHTML=COUNTRIES.filter(c=>norm(c.n).includes(norm(t))).sort((a,b)=>a.n.localeCompare(b.n,'es')).map(c=>`<button class="card gl" data-a="country" data-id="${c.c}">${c.f} ${esc(c.n)}</button>`).join('')}

/* Fotos */
let ph=[];
const editor=()=>`<label>Fotos<input type="file" id="files" accept="image/*" multiple></label><div id="thumbs"></div>`;
function showPh(){$('#thumbs').innerHTML=`<div class="ph">${ph.map((s,i)=>`<div><img src="${esc(s)}" alt="Usar de portada" data-a="cover" data-id="${i}">${i?'':'<span class="tag">Portada</span>'}<button data-a="delph" data-id="${i}" aria-label="Quitar foto">×</button></div>`).join('')}</div>`}
async function shrink(file){const url=URL.createObjectURL(file),img=new Image();img.src=url;await img.decode();
 const f=Math.min(1,1400/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=img.width*f;c.height=img.height*f;
 c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);return c.toDataURL('image/jpeg',.8)}

function placeSheet(key){const q=S.places[key];if(!q)return;ph=[...q.photos];
 open(head(label(q))+states(key)+`<label>Notas<textarea id="note" rows="4">${esc(q.note)}</textarea></label>
 ${q.s==='v'?`<label>Fecha en la que fui<input type="date" id="pd" value="${esc(q.date)}"></label>`:''}<label>Prioridad<select id="prio">${['Baja','Media','Alta'].map((t,i)=>`<option value="${i}" ${i===(q.prio??1)?'selected':''}>${t}</option>`).join('')}</select></label>${editor()}
 <button class="btn on row" data-a="savePlace" data-id="${esc(key)}">Guardar cambios</button>`);showPh()}
function tripSheet(id){const t=S.trips.find(x=>x.id===id)||{};ph=[...(t.photos||[])];
 open(head(id?'Editar viaje':'Nuevo viaje')+`<label>País<select id="tc"><option value="">Elige un país</option>${COUNTRIES.slice().sort((a,b)=>a.n.localeCompare(b.n,'es')).map(c=>`<option value="${c.c}" ${c.c===t.cc?'selected':''}>${esc(c.n)}</option>`).join('')}</select></label>
 <label>Destino o ciudad (opcional)<input id="td" value="${esc(t.dest)}"></label>
 <label>Desde<input type="date" id="tf" value="${esc(t.from)}"></label><label>Hasta<input type="date" id="tt" value="${esc(t.to)}"></label>
 <label>Recuerdos<textarea id="tm" rows="4">${esc(t.memo)}</textarea></label>${editor()}
 ${id?'':'<label><input type="checkbox" id="tv" style="width:auto" checked> Marcar el país como visitado</label>'}
 <div class="row"><button class="btn on grow" data-a="saveTrip" data-id="${id||''}">Guardar viaje</button>${id?`<button class="btn" data-a="delTrip" data-id="${id}">Eliminar</button>`:''}</div>`);showPh()}

/* Vistas */
const empty=t=>`<p class="card gl mut">${t}</p>`;
const date=s=>s?new Date(s+'T12:00').toLocaleDateString('es'):'';
function stats(){const v=Object.values(S.places).filter(q=>q.s==='v'),cs=v.filter(q=>!q.name),n=cs.filter(q=>CC[q.cc]?.u).length;
 const conts=['África','Asia','Europa','Norteamérica','Sudamérica','Oceanía','Antártida'],seen=new Set(cs.map(q=>CC[q.cc]?.k));
 return`<h2>Estadísticas</h2><div class="card gl"><div class="big">${(n/195*100).toFixed(1).replace('.',',')} %</div>del mundo recorrido (${n} de 195 países)<div class="bar"><i style="width:${n/1.95}%"></i></div></div>
 <div class="row"><div class="card gl grow" style="width:auto"><div class="big">${cs.length}</div>Países y territorios</div><div class="card gl grow" style="width:auto"><div class="big">${v.length-cs.length}</div>Ciudades</div></div>
 <h3>${seen.size} de 7 continentes explorados</h3>${conts.map(c=>{const all=COUNTRIES.filter(x=>x.k===c&&(x.u||c==='Antártida')).length,m=cs.filter(q=>CC[q.cc]?.k===c&&(CC[q.cc].u||c==='Antártida')).length;return`<div class="card gl">${c}<span class="mut"> ${m} de ${all}</span><div class="bar"><i style="width:${m/all*100}%"></i></div></div>`}).join('')}`}
const views={
 trips:()=>`<h2>Mis viajes</h2><button class="btn on" data-a="trip">Añadir viaje</button>${S.trips.length?[...S.trips].sort((a,b)=>(b.from||'').localeCompare(a.from||'')).map(t=>`<button class="card gl" data-a="trip" data-id="${esc(t.id)}">${CC[t.cc]?.f||''} ${esc(t.dest||CC[t.cc]?.n)}<div class="mut">${date(t.from)}${t.to?' a '+date(t.to):''}${t.memo?'\n'+esc(t.memo):''}</div>${thumbs(t.photos)}</button>`).join(''):empty('Aún no hay viajes. Añade el primero.')}`,
 wish:()=>{const l=Object.entries(S.places).filter(([,q])=>q.s==='w').sort((a,b)=>b[1].prio-a[1].prio);return`<h2>Quiero visitar</h2><button class="btn on" data-a="search">Añadir destino</button>${l.map(([key,q])=>item([key,q])+`<button class="btn row" data-a="state" data-s="v" data-id="${esc(key)}">Ya lo he visitado</button>`).join('')||empty('Tu lista está vacía. Elige un país y márcalo como «Quiero ir».')}`},
 stats,
 set:()=>`<h2>Ajustes</h2><h3>Tema</h3><div class="row">${['negro','azul','amarillo','blanco','rosa','bosque'].map(t=>`<button class="btn ${S.theme===t?'on':''}" data-a="theme" data-id="${t}">${t[0].toUpperCase()+t.slice(1)}</button>`).join('')}</div>
 <h3>Colores del mapa</h3><div class="row"><span class="grow">Visitado</span><input type="color" id="cv" value="${esc(S.v)}"></div><div class="row"><span class="grow">Quiero ir</span><input type="color" id="cw" value="${esc(S.w)}"></div>
 <h3>Copia de seguridad</h3><p class="mut">Incluye viajes, lugares, fotos y ajustes. Guárdala en Archivos o iCloud Drive.\nÚltima copia: ${S.backup?date(S.backup):'ninguna'}</p>
 <div class="row"><button class="btn on" data-a="export">Exportar copia</button><label class="btn" style="margin:0;color:inherit;font-size:16px">Importar copia<input type="file" id="imp" accept=".json,application/json" hidden></label></div>`};
function render(){const m=tab==='map';$('#view').hidden=m;$('#top').hidden=$('#zoom').hidden=!m;if(!m)$('#view').innerHTML=views[tab]();
 $('#nav').innerHTML=[['map','◍','Mapa'],['trips','✈︎','Viajes'],['wish','♡','Quiero ir'],['stats','◔','Cifras'],['set','⚙︎','Ajustes']].map(([id,i,t])=>`<button data-a="tab" data-id="${id}" class="${tab===id?'on':''}"><b>${i}</b>${t}</button>`).join('')}

async function exportData(){const day=new Date().toISOString().slice(0,10),file=new File([JSON.stringify({app:'DOONDE',version:1,data:S})],`doonde-${day}.json`,{type:'application/json'});
 try{if(navigator.canShare?.({files:[file]}))await navigator.share({files:[file]});else{const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=file.name;a.click()}
  S.backup=day;await save();render()}catch(e){if(e.name!=='AbortError')toast('No se pudo exportar')}}
async function importData(file){try{const j=JSON.parse(await file.text()),d=j.data;
  const okPh=p=>Array.isArray(p)&&p.every(s=>typeof s==='string'&&s.startsWith('data:image/'));
  if(j.app!=='DOONDE'||!d||!Array.isArray(d.trips)||!Object.values(d.places).every(q=>CC[q.cc]&&['v','w'].includes(q.s)&&okPh(q.photos))||!d.trips.every(t=>okPh(t.photos)&&Object.values(t.days||{}).every(x=>okPh(x.photos))))throw 0;
  if(!confirm('La copia sustituirá todos los datos actuales. ¿Continuar?'))return;S={...S,...d};await save();theme();render();toast('Copia importada')}
 catch{toast('Ese archivo no es una copia válida de DOONDE')}}

document.addEventListener('click',async e=>{if(e.target.id==='sheet')return close();const b=e.target.closest('[data-a]');if(!b)return;const{a,id,s}=b.dataset;
 if(a==='tab'){tab=id;close();render();$('#view').scrollTop=0;draw()}
 else if(a==='close')close();else if(a==='in')zoom(1.6);else if(a==='out')zoom(1/1.6);else if(a==='fit')fit();
 else if(a==='search')searchSheet();
 else if(a==='country'){countrySheet(id);if(tab==='map')focusOn(CC[id].ll,4)}
 else if(a==='place')placeSheet(id);
 else if(a==='city'){const key=cur+'|'+id;if(!S.places[key])setStatus(key,{cc:cur,name:id,ll:b.dataset.lon?[+b.dataset.lon,+b.dataset.lat]:null},'w');placeSheet(key)}
 else if(a==='state'){const inSheet=!!b.closest('#sheet'),q=S.places[id];if(!setStatus(id,{cc:id},s))return;
  if(inSheet){if(s==='v')return placeSheet(id);if(id.includes('|')){s?placeSheet(id):countrySheet(q.cc)}else countrySheet(id)}else toast('Movido a visitados')}
 else if(a==='savePlace'){const q=S.places[id];Object.assign(q,{date:$('#pd')?$('#pd').value:q.date,note:$('#note').value.trim(),prio:+$('#prio').value,photos:ph});if(await save()){close();render();toast('Guardado')}}
 else if(a==='delph'){ph.splice(+id,1);showPh()}
 else if(a==='trip')tripSheet(id);
 else if(a==='saveTrip'){const cc=$('#tc').value,from=$('#tf').value,to=$('#tt').value;if(!cc)return toast('Elige un país');if(from&&to&&to<from)return toast('La fecha final es anterior a la inicial');
  const old=S.trips.find(x=>x.id===id),fut=from>today(),mark=!fut&&$('#tv')?.checked,t={...old,planned:fut||!!(from&&old?.planned),id:id||String(Date.now()),cc,dest:$('#td').value.trim(),from,to,memo:$('#tm').value.trim(),photos:ph};
  S.trips=[...S.trips.filter(x=>x.id!==t.id),t];if(mark)setStatus(cc,{cc},'v');if(fut&&!S.places[cc])setStatus(cc,{cc},'w');if(await save()){close();render();toast('Viaje guardado');if(fut)diary(t.id)}}
 else if(a==='delTrip'){if(confirm('¿Eliminar este viaje y sus fotos?')){S.trips=S.trips.filter(x=>x.id!==id);await save();close();render()}}
 else if(a==='theme'){S.theme=id;theme();save();render()}
 else if(a==='export')exportData()});
document.addEventListener('input',e=>{const t=e.target;if(t.id==='cq')cities(t.value);if(t.id==='sq')countries(t.value);if(t.id==='cv'||t.id==='cw'){S[t.id[1]]=t.value;theme();save()}});
document.addEventListener('change',async e=>{const t=e.target;if(t.id==='imp'&&t.files[0])importData(t.files[0]);
 if(t.id==='files'){const list=ph,fs=[...t.files];t.value='';for(const f of fs)try{list.push(await shrink(f))}catch{toast('No se pudo leer una foto')}if(list===ph&&$('#thumbs'))showPh()}});
addEventListener('resize',resize);
/* Años y memorias */
let yr=null,list=[],timer=0;
const fk=s=>s.length+s.slice(-24);
const when=e=>e.date?date(e.date)+(e.to&&e.to!==e.date?' a '+date(e.to):''):'Sin fecha';
function entries(){const out=S.trips.filter(t=>!t.planned).map(t=>({id:'t'+t.id,cc:t.cc,date:t.from||t.to,to:t.to,title:t.dest||CC[t.cc]?.n,memo:t.memo,photos:tripPhotos(t)}));
 const P=Object.entries(S.places).filter(([,q])=>q.s==='v');
 for(const[key,q]of P){const y=(q.date||'').slice(0,4),name=q.name||CC[q.cc]?.n;
  const inTrip=S.trips.some(t=>!t.planned&&t.cc===q.cc&&(!y||(t.from||t.to||'').startsWith(y))&&(!q.name||norm(t.dest||'')===norm(q.name)));
  const byCity=!q.name&&!q.date&&P.some(([,c])=>c.name&&c.cc===q.cc);
  if(!byCity&&(!inTrip||q.photos.length||q.note))out.push({id:'p'+key,cc:q.cc,date:q.date,title:name,memo:q.note,photos:q.photos})}
 return out.sort((a,b)=>(b.date||'').localeCompare(a.date||''))}
const ofYear=y=>entries().filter(e=>(e.date||'').slice(0,4)===y);
const banner=(e,big,sub,act,id)=>`<button class="banner ${big?'big-b':''}" data-a="${act}" data-id="${esc(id)}">${e?.photos[0]?`<img src="${esc(e.photos[0])}" alt="" loading="lazy">`:`<i>${CC[e?.cc]?.f||'🌍'}</i>`}<span class="cap gl"><b>${esc(big||e.title)}</b><small>${esc(sub)}</small></span></button>`;
views.trips=()=>{const all=entries(),has=all.some(e=>e.photos.length);
 if(yr!==null){const l=ofYear(yr);return`<button class="btn" data-a="years">‹ Años</button><h2 class="yh">${yr||'Sin fecha'}</h2>${l.some(e=>e.photos.length)?'<button class="btn on" data-a="reel" data-id="y">▶ Revivir este año</button>':''}${l.map(e=>banner(e,'',(CC[e.cc]?.f||'')+' '+when(e),'open',e.id)).join('')||empty('No queda nada en este año.')}`}
 const years=[...new Set(all.map(e=>(e.date||'').slice(0,4)))];
 return`<h2>Mis viajes</h2><div class="row"><button class="btn on" data-a="trip">Añadir viaje</button>${has?'<button class="btn" data-a="reel" data-id="all">▶ Memorias</button><button class="btn" data-a="reel" data-id="mix">Aleatorio</button>':''}${S.favs.length?'<button class="btn" data-a="reel" data-id="fav">♥ Favoritas</button>':''}</div>
 ${years.map(y=>{const l=ofYear(y),n=new Set(l.map(e=>e.cc)).size;return banner(l.find(e=>e.photos.length)||l[0],y||'Sin fecha',`${l.length} ${l.length===1?'recuerdo':'recuerdos'}, ${n} ${n===1?'país':'países'}`,'year',y)}).join('')||empty('Añade un viaje o pon fecha a un lugar visitado y aparecerá aquí su año.')}`};
function detail(id){const e=entries().find(x=>x.id===id);if(!e)return;
 open(head((CC[e.cc]?.f||'')+' '+esc(e.title))+banner(e,'',when(e),e.photos.length?'reel':'edit',id)+(e.memo?`<p class="card gl mut">${esc(e.memo)}</p>`:'')+
 `<div class="grid">${e.photos.map((s,i)=>`<img src="${esc(s)}" alt="Foto" data-a="reel" data-id="${esc(id)}" data-s="${i}">`).join('')}</div><button class="btn row" data-a="edit" data-id="${esc(id)}">Editar fecha, texto y fotos</button>`)}
function slides(src){const all=entries();let l=src==='y'?ofYear(yr):src==='all'||src==='mix'||src==='fav'?all:all.filter(e=>e.id===src);
 l=[...l].flatMap(e=>e.photos.map(s=>({s,e})));
 if(src==='fav')l=l.filter(x=>S.favs.includes(fk(x.s)));
 if(src==='mix')for(let i=l.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[l[i],l[j]]=[l[j],l[i]]}return l}
function reel(src,at=0){list=slides(src);if(!list.length)return toast('Añade fotos para ver memorias');stop();
 let r=$('#reel');if(!r){r=document.createElement('div');r.id='reel';document.body.append(r)}
 r.innerHTML=`<div id="feed">${list.map((x,i)=>`<section data-i="${i}"><img class="back" src="${esc(x.s)}" alt="" loading="lazy"><img class="front" src="${esc(x.s)}" alt="Foto" loading="lazy">
 <div class="side"><button class="gl ${S.favs.includes(fk(x.s))?'loved':''}" data-a="fav" data-id="${i}" aria-label="Favorita">♥</button><button class="gl" data-a="share" data-id="${i}" aria-label="Compartir">↗</button><button class="gl" data-a="play" aria-label="Reproducir o pausar">▶</button></div>
 <div class="info gl"><b>${CC[x.e.cc]?.f||''} ${esc(x.e.title)}</b><small>${esc(when(x.e))}  ${i+1}/${list.length}</small>${x.e.memo?`<p>${esc(x.e.memo)}</p>`:''}</div></section>`).join('')}</div><button class="gl x" data-a="exit" aria-label="Cerrar">×</button>`;
 r.hidden=false;const f=$('#feed');
 const io=new IntersectionObserver(a=>a.forEach(n=>n.target.classList.toggle('live',n.isIntersecting)),{root:f,threshold:.6});
 [...f.children].forEach(c=>io.observe(c));f.scrollTop=at*f.clientHeight;
 f.ontouchstart=f.onwheel=stop;let last=0;
 f.onclick=e=>{if(e.target.closest('button'))return;const s=e.target.closest('section'),now=Date.now();if(s&&now-last<320)love(+s.dataset.i,s,true);last=now}}
function love(i,sec,only){const k=fk(list[i].s),on=S.favs.includes(k);
 if(on&&!only)S.favs=S.favs.filter(x=>x!==k);else if(!on)S.favs.push(k);
 sec.querySelector('[data-a=fav]').classList.toggle('loved',S.favs.includes(k));
 if(only){const h=document.createElement('span');h.className='heart';h.textContent='♥';sec.append(h);setTimeout(()=>h.remove(),800)}save()}
function stop(){clearInterval(timer);timer=0;$('#reel')?.classList.remove('playing')}
function play(){if(timer)return stop();$('#reel').classList.add('playing');timer=setInterval(()=>{const f=$('#feed'),end=f.scrollTop+f.clientHeight*1.5>f.scrollHeight;f.scrollTo({top:end?0:f.scrollTop+f.clientHeight,behavior:'smooth'})},4000)}
async function share(i){try{const b=await(await fetch(list[i].s)).blob(),file=new File([b],'recuerdo.jpg',{type:b.type});
 if(navigator.canShare?.({files:[file]}))await navigator.share({files:[file]});else toast('Este dispositivo no permite compartir la foto')}catch(e){if(e.name!=='AbortError')toast('No se pudo compartir')}}
addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const{a,id,s}=b.dataset;
 if(a==='tab')yr=null;
 else if(a==='year'){yr=id;render();$('#view').scrollTop=0}
 else if(a==='years'){yr=null;render()}
 else if(a==='open')detail(id);
 else if(a==='edit')id[0]==='t'?tripSheet(id.slice(1)):placeSheet(id.slice(1));
 else if(a==='cover'){ph.unshift(...ph.splice(+id,1));showPh()}
 else if(a==='reel')reel(id,+s||0);
 else if(a==='exit'){stop();$('#reel').hidden=true;$('#reel').innerHTML='';render()}
 else if(a==='fav')love(+id,b.closest('section'));
 else if(a==='share')share(+id);
 else if(a==='play')play()},true);
(async()=>{try{db=await idb();const d=await new Promise((ok,no)=>{const r=db.transaction('s').objectStore('s').get('state');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});if(d)S={...S,...d}}catch{db=null;toast('No se pueden leer tus datos. Cierra y vuelve a abrir.')}
 resize();theme();render();navigator.storage?.persist?.();if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js')})();
