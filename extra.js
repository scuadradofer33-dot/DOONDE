'use strict';
const today=()=>new Date().toLocaleDateString('sv');
const at=d=>new Date(d+'T00:00');
const count=d=>{let s=Math.max(0,(at(d)-Date.now())/1000|0);return`<b>${s/86400|0}</b>d <b>${s/3600%24|0}</b>h <b>${s/60%60|0}</b>m <b>${s%60}</b>s`};
setInterval(()=>document.querySelectorAll('[data-cd]').forEach(e=>e.innerHTML=count(e.dataset.cd)),1000);
const tname=t=>`${CC[t.cc]?.f||''} ${esc(t.dest||CC[t.cc]?.n)}`;
const tripPhotos=t=>[...(t.photos||[]),...Object.values(t.days||{}).flatMap(d=>d.photos||[])];

/* Viajes: planes, cuenta atrás y recuerdo del día */
const oldTrips=views.trips,oldStats=views.stats;
views.trips=()=>{if(yr!==null)return oldTrips();
 const plan=S.trips.filter(t=>t.planned).sort((a,b)=>a.from.localeCompare(b.from)),now=today();
 const cards=plan.map(t=>{const end=t.to||t.from;return`<div class="card gl hero"><b class="big-t">${tname(t)}</b>${t.from>now?`<div class="cd" data-cd="${esc(t.from)}">${count(t.from)}</div>`:`<div class="mut">${end>=now?'Estás de viaje. Escribe tu diario.':'¿Cómo fue? Confirma para guardarlo en tus recuerdos.'}</div>`}
 <div class="row"><button class="btn on" data-a="diary" data-id="${esc(t.id)}">Plan y diario</button>${t.from>now?`<button class="btn" data-a="ics" data-id="${esc(t.id)}">Recordatorio</button>`:`<button class="btn" data-a="went" data-id="${esc(t.id)}">He ido</button>`}<button class="btn" data-a="trip" data-id="${esc(t.id)}">Editar</button></div></div>`}).join('');
 const memo=entries().find(e=>e.date&&e.date.slice(5)===now.slice(5)&&e.date<now);
 return oldTrips().replace('>Añadir viaje<','>Añadir o planear<').replace('</h2>','</h2>'+cards+(memo?`<h3>Tal día como hoy</h3>${banner(memo,'',when(memo),'open',memo.id)}`:''))};
views.stats=()=>`<div class="tiles"><button class="tile t1" data-a="globe"><i>🌍</i>Globo 3D</button><button class="tile t2" data-a="route"><i>✈️</i>Mi ruta</button><button class="tile t3" data-a="poster"><i>✨</i>Mi póster</button><button class="tile t4" data-a="pass"><i>🛂</i>Pasaporte</button></div>`+oldStats();

function diary(id){const t=S.trips.find(x=>x.id===id);if(!t)return;t.days||={};t.check||=[];
 const days=[];for(let d=at(t.from||today()),n=0;n<60&&(n===0||d.toLocaleDateString('sv')<=(t.to||''));d.setDate(d.getDate()+1),n++)days.push(d.toLocaleDateString('sv'));
 open(head(tname(t))+`<h3>Maleta y pendientes</h3>${t.check.map((c,i)=>`<div class="row"><button class="btn grow left" data-a="chk" data-id="${esc(id)}" data-s="${i}">${c.d?'✅':'⚪️'} ${esc(c.t)}</button><button class="btn" data-a="delchk" data-id="${esc(id)}" data-s="${i}" aria-label="Quitar">×</button></div>`).join('')}
 <div class="row"><input class="grow" id="ck" placeholder="Pasaporte, cargador…" style="width:auto"><button class="btn" data-a="addchk" data-id="${esc(id)}">Añadir</button></div>`+
 days.map((d,n)=>{const x=t.days[d]||{};return`<div class="card gl"><b>Día ${n+1}</b> <span class="mut">${date(d)}</span>
 <label>Plan<textarea rows="2" data-day="${d}" data-f="plan" data-t="${esc(id)}">${esc(x.plan)}</textarea></label><label>Diario<textarea rows="3" data-day="${d}" data-f="text" data-t="${esc(id)}">${esc(x.text)}</textarea></label>
 ${thumbs(x.photos)}<label class="btn row">Añadir fotos<input type="file" accept="image/*" multiple hidden data-day="${d}" data-t="${esc(id)}"></label></div>`}).join(''))}
const dayOf=(el)=>{const t=S.trips.find(x=>x.id===el.dataset.t);t.days||={};return t.days[el.dataset.day]||={plan:'',text:'',photos:[]}};
let deb;
document.addEventListener('input',e=>{const el=e.target;if(!el.dataset.f)return;dayOf(el)[el.dataset.f]=el.value;clearTimeout(deb);deb=setTimeout(save,600)});
document.addEventListener('change',async e=>{const el=e.target;if(el.type!=='file'||!el.dataset.day)return;const x=dayOf(el);for(const f of el.files)try{x.photos.push(await shrink(f))}catch{toast('No se pudo leer una foto')}await save();const y=$('#box').scrollTop;diary(el.dataset.t);$('#box').scrollTop=y});

function download(file){const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=file.name;a.click()}
function ics(t){const d=s=>s.replace(/-/g,''),x=s=>s.replace(/[\\;,]/g,'\\$&'),end=at(t.to||t.from);end.setDate(end.getDate()+1);
 const al=p=>['BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:DOONDE',`TRIGGER:-${p}`,'END:VALARM'];
 download(new File([['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//DOONDE//ES','BEGIN:VEVENT',`UID:${t.id}@doonde`,`DTSTAMP:${d(today())}T000000Z`,`DTSTART;VALUE=DATE:${d(t.from)}`,`DTEND;VALUE=DATE:${d(end.toLocaleDateString('sv'))}`,`SUMMARY:${x('Viaje a '+(t.dest||CC[t.cc].n))}`,...al('P7D'),...al('P1D'),'END:VEVENT','END:VCALENDAR'].join('\r\n')],'viaje.ics',{type:'text/calendar'}))}

/* Globo */
const R2=Math.PI/180;
function proj(lon,lat,g){const l=(lon-g.lon)*R2,f=lat*R2,p=g.lat*R2;let x=Math.cos(f)*Math.sin(l),y=Math.cos(p)*Math.sin(f)-Math.sin(p)*Math.cos(f)*Math.cos(l);
 const z=Math.sin(p)*Math.sin(f)+Math.cos(p)*Math.cos(f)*Math.cos(l);if(z<0){const m=Math.hypot(x,y)||1;x/=m;y/=m}return[g.x+g.r*x,g.y-g.r*y,z]}
function sphere(c,g){const st=getComputedStyle(document.documentElement),col=n=>st.getPropertyValue(n).trim();
 let gr=c.createRadialGradient(g.x,g.y,g.r*.9,g.x,g.y,g.r*1.18);gr.addColorStop(0,'#6fc3ff66');gr.addColorStop(1,'#6fc3ff00');c.fillStyle=gr;c.beginPath();c.arc(g.x,g.y,g.r*1.18,0,7);c.fill();
 c.fillStyle='#0c2038';c.beginPath();c.arc(g.x,g.y,g.r,0,7);c.fill();c.strokeStyle='#0c2038';c.lineWidth=.6;
 for(const[cc,rings]of Object.entries(GEO)){const s=S.places[cc]?.s;c.fillStyle=s?col('--'+s):'#3c5675';
  for(const r of rings){const q=[];let seen=false;for(let i=0;i<r.length;i+=2){const p=proj(r[i],r[i+1],g);q.push(p);if(p[2]>0)seen=true}
   if(!seen)continue;c.beginPath();q.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.fill();c.stroke()}}
 for(const q of Object.values(S.places))if(q.name&&q.ll){const p=proj(q.ll[0],q.ll[1],g);if(p[2]>0){c.fillStyle='#fff';c.beginPath();c.arc(p[0],p[1],g.r/110,0,7);c.fill()}}
 gr=c.createRadialGradient(g.x-g.r*.4,g.y-g.r*.45,g.r*.1,g.x,g.y,g.r);gr.addColorStop(0,'#ffffff30');gr.addColorStop(.6,'#0000');gr.addColorStop(1,'#000a');c.fillStyle=gr;c.beginPath();c.arc(g.x,g.y,g.r,0,7);c.fill()}
function stops(){const out=[];for(const e of entries()){if(!e.date)continue;const q=e.id[0]==='p'?S.places[e.id.slice(1)]:null;
 const city=CITIES.find(c=>c[1]===e.cc&&norm(c[0])===norm(e.title));const ll=q?.ll||(city?[city[2],city[3]]:CC[e.cc]?.ll);if(ll)out.push({ll,date:e.date,title:e.title,f:CC[e.cc].f})}
 return out.sort((a,b)=>a.date.localeCompare(b.date))}
const vec=([o,a])=>[Math.cos(a*R2)*Math.cos(o*R2),Math.cos(a*R2)*Math.sin(o*R2),Math.sin(a*R2)];
function between(a,b,t){const u=vec(a),v=vec(b),w=Math.acos(Math.max(-1,Math.min(1,u[0]*v[0]+u[1]*v[1]+u[2]*v[2])))||1e-6;
 const m=u.map((x,i)=>(Math.sin((1-t)*w)*x+Math.sin(t*w)*v[i])/Math.sin(w));return[Math.atan2(m[1],m[0])/R2,Math.asin(Math.max(-1,Math.min(1,m[2])))/R2]}
function fx(html){let o=$('#fx');if(!o){o=document.createElement('div');o.id='fx';document.body.append(o)}o.innerHTML=html+'<button class="gl x" data-a="gx" aria-label="Cerrar">×</button>';o.hidden=false;return o}
let run=0;
function globe(route){const path=route?stops():null;if(route&&path.length<2)return toast('Pon fecha a dos lugares o viajes para ver tu ruta');
 fx(`<canvas id="gc"></canvas><div id="cap" class="info gl">${route?'':'<b>Tu mundo</b><small>Gira, pellizca y toca un país</small>'}</div>${route?'<button class="btn gl again" data-a="route">Repetir</button>':''}`);
 const cv2=$('#gc'),c=cv2.getContext('2d'),d=Math.min(2,devicePixelRatio),W2=innerWidth,H2=innerHeight;cv2.width=W2*d;cv2.height=H2*d;
 const g={x:W2/2,y:H2*.46,r:W2*.43,lon:path?path[0].ll[0]:-3,lat:25},me=++run,start=performance.now(),ptr=new Map();let idle=true,move=0,shown=-1;
 cv2.onpointerdown=e=>{cv2.setPointerCapture(e.pointerId);if(!ptr.size)move=0;ptr.set(e.pointerId,[e.clientX,e.clientY]);idle=false};
 cv2.onpointermove=e=>{const o=ptr.get(e.pointerId);if(!o)return;const n=[e.clientX,e.clientY];move+=Math.hypot(n[0]-o[0],n[1]-o[1]);
  if(ptr.size===1){g.lon-=(n[0]-o[0])*60/g.r;g.lat=Math.max(-80,Math.min(80,g.lat+(n[1]-o[1])*60/g.r))}
  else{const p=[...ptr].find(a=>a[0]!==e.pointerId)[1],a=Math.hypot(o[0]-p[0],o[1]-p[1]);if(a)g.r=Math.max(W2*.3,Math.min(W2*2,g.r*Math.hypot(n[0]-p[0],n[1]-p[1])/a));move=99}ptr.set(e.pointerId,n)};
 cv2.onpointercancel=e=>ptr.delete(e.pointerId);
 cv2.onpointerup=e=>{ptr.delete(e.pointerId);if(route||move>8)return;const x=(e.clientX-g.x)/g.r,y=(g.y-e.clientY)/g.r,q=Math.hypot(x,y);if(q>1||!q)return;
  const k2=Math.asin(q),p=g.lat*R2,lat=Math.asin(Math.cos(k2)*Math.sin(p)+y*Math.sin(k2)*Math.cos(p)/q)/R2;
  let lon=g.lon+Math.atan2(x*Math.sin(k2),q*Math.cos(p)*Math.cos(k2)-y*Math.sin(p)*Math.sin(k2))/R2;lon=((lon+540)%360+360)%360-180;
  ctx.setTransform(1,0,0,1,0,0);const hit=[...paths].reverse().find(a=>ctx.isPointInPath(a.p,px(lon),py(lat),'evenodd'));draw();if(hit){countrySheet(hit.c)}};
 const frame=now=>{if(me!==run)return;const n=path?path.length-1:0,T=Math.min(n,(now-start)/2500),i=Math.min(n-1,T|0),t=T-i;let pos;
  if(path){const e=t<.5?2*t*t:1-2*(1-t)**2;pos=between(path[i].ll,path[i+1].ll,e);g.lon=pos[0];g.lat=pos[1]*.8}else if(idle)g.lon+=.12;
  c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,W2,H2);sphere(c,g);
  if(path){c.strokeStyle='#ffd76a';c.lineWidth=2.5;c.shadowColor='#ffd76a';c.shadowBlur=10;
   for(let s=0;s<=i;s++){c.beginPath();let on=false;const lim=s<i?1:(t<.5?2*t*t:1-2*(1-t)**2);for(let j=0;j<=30;j++){const p=proj(...between(path[s].ll,path[s+1].ll,lim*j/30),g);if(p[2]<0){on=false;continue}on?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]);on=true}c.stroke()}
   const p=proj(...pos,g);c.fillStyle='#fff';c.beginPath();c.arc(p[0],p[1],6,0,7);c.fill();c.shadowBlur=0;
   const k3=T>=n?n:i;if(k3!==shown){shown=k3;const s=path[k3];$('#cap').innerHTML=`<b>${s.f} ${esc(s.title)}</b><small>${date(s.date)} · ${k3+1} de ${path.length}</small>`}}
  requestAnimationFrame(frame)};requestAnimationFrame(frame)}

/* Póster y pasaporte */
const STY=[['#0b1026','#4b2a7b','#fff'],['#062b2b','#1f8a70','#fff'],['#f6e7d3','#e9a98a','#2b1b17'],['#050505','#2a2a2a','#fff']];
let kind='poster',sty=0,bg=null,page=0,out=null;
function card(){const pass=kind==='pass',w=1080,h=pass?1350:1920,cv3=document.createElement('canvas');cv3.width=w;cv3.height=h;const c=cv3.getContext('2d'),[a,b,fg]=bg?['','','#fff']:STY[sty];
 if(bg){const f=Math.max(w/bg.width,h/bg.height);c.drawImage(bg,(w-bg.width*f)/2,(h-bg.height*f)/2,bg.width*f,bg.height*f);c.fillStyle='#0007';c.fillRect(0,0,w,h)}
 else{const gr=c.createLinearGradient(0,0,w,h);gr.addColorStop(0,a);gr.addColorStop(1,b);c.fillStyle=gr;c.fillRect(0,0,w,h)}
 const text=(s,x,y,size,weight=400,max=960)=>{c.font=`${weight} ${size}px -apple-system,system-ui`;c.fillText(s,x,y,max)};
 const glass=(x,y,W3,H3,r=44)=>{c.fillStyle='#ffffff24';c.strokeStyle='#ffffff66';c.lineWidth=2;c.beginPath();c.roundRect(x,y,W3,H3,r);c.fill();c.stroke()};
 const v=Object.values(S.places).filter(q=>q.s==='v'),cs=v.filter(q=>!q.name),n=cs.filter(q=>CC[q.cc]?.u).length;c.textAlign='center';
 if(!pass){c.fillStyle=fg;text('D O O N D E',540,130,40,800);text('Mi mundo',540,260,120,200);
  const first=cs[0]?CC[cs[0].cc].ll:[-3,25];sphere(c,{x:540,y:780,r:400,lon:first[0],lat:Math.max(-35,Math.min(35,first[1]))});
  glass(70,1280,940,300);c.fillStyle=fg;[[cs.length,'países'],[v.length-cs.length,'ciudades'],[new Set(cs.map(q=>CC[q.cc].k)).size,'continentes']].forEach(([num,l],i)=>{const x=227+i*313;text(num,x,1435,130,200,280);text(l,x,1510,38)});
  text(`${(n/195*100).toFixed(1).replace('.',',')} % del mundo recorrido`,540,1670,48,600);text(cs.slice(0,12).map(q=>CC[q.cc].f).join(' '),540,1780,56)}
 else{glass(45,45,990,1260);c.fillStyle=fg;text('Pasaporte',540,170,96,200);text(`DOONDE · página ${page+1}`,540,225,30,600);
  cs.slice(page*9,page*9+9).forEach((q,i)=>{const C=CC[q.cc],seed=q.cc.charCodeAt(0)*7+q.cc.charCodeAt(1);
   const ds=[q.date,...S.trips.filter(t=>!t.planned&&t.cc===q.cc).map(t=>t.from)].filter(Boolean).sort();
   c.save();c.translate(225+i%3*315,420+(i/3|0)*325);c.rotate((seed%25-12)/70);
   const ink=(bg||fg==='#fff')?['#ff9db0','#8fe3ff','#ffe08a','#a8f0b8'][seed%4]:['#a3243b','#1d4e89','#2f6b45','#6b2d7a'][seed%4];c.strokeStyle=c.fillStyle=ink;
   for(const [o,lw] of [[0,7],[14,2]]){c.lineWidth=lw;c.beginPath();seed%2?c.arc(0,0,142-o,0,7):c.roundRect(-142+o,-115+o,284-o*2,230-o*2,26);c.stroke()}
   text(C.f,0,-35,62);text(C.n.toUpperCase(),0,30,30,800,225);text(ds[0]?date(ds[0]):'VISITADO',0,75,26,600,200);c.restore()});
  if(!cs.length)text('Marca un país como visitado para sellarlo',540,680,40)}
 return cv3}
function studio(){const cv3=card(),total=Math.max(1,Math.ceil(Object.values(S.places).filter(q=>q.s==='v'&&!q.name).length/9));
 fx(`<div class="studio"><img src="${cv3.toDataURL('image/jpeg',.9)}" alt="Vista previa"><div class="row"><button class="btn" data-a="sty">Estilo</button><label class="btn" style="margin:0;color:#fff;font-size:16px">Mi foto<input type="file" id="bgf" accept="image/*" hidden></label>${kind==='pass'&&total>1?'<button class="btn" data-a="page">Página</button>':''}<button class="btn on" data-a="sharec">Compartir</button></div></div>`);
 out=null;cv3.toBlob(b=>out=new File([b],`doonde-${kind}.jpg`,{type:'image/jpeg'}),'image/jpeg',.92)}
document.addEventListener('change',async e=>{if(e.target.id!=='bgf'||!e.target.files[0])return;try{const i=new Image();i.src=await shrink(e.target.files[0]);await i.decode();bg=i;studio()}catch{toast('No se pudo leer la foto')}});

addEventListener('click',async e=>{const el=e.target.closest('[data-a]');if(!el)return;const{a,id,s}=el.dataset,t=S.trips.find(x=>x.id===id);
 if(a==='diary')diary(id);
 else if(a==='ics')ics(t);
 else if(a==='went'){t.planned=false;setStatus(t.cc,{cc:t.cc},'v');render()}
 else if(a==='addchk'){const v=$('#ck').value.trim();if(v){t.check.push({t:v,d:0});save();diary(id)}}
 else if(a==='chk'||a==='delchk'){a==='chk'?t.check[s].d^=1:t.check.splice(s,1);save();const y=$('#box').scrollTop;diary(id);$('#box').scrollTop=y}
 else if(a==='globe')globe();else if(a==='route')globe(true);
 else if(a==='poster'||a==='pass'){kind=a;page=0;bg=null;studio()}
 else if(a==='sty'){bg=null;sty=(sty+1)%STY.length;studio()}
 else if(a==='page'){page=(page+1)%Math.ceil(Object.values(S.places).filter(q=>q.s==='v'&&!q.name).length/9);studio()}
 else if(a==='sharec'){if(!out)return;try{if(navigator.canShare?.({files:[out]}))await navigator.share({files:[out]});else download(out)}catch(x){if(x.name!=='AbortError')download(out)}}
 else if(a==='gx'){run++;$('#fx').hidden=true;$('#fx').innerHTML='';render();draw()}});
$('#top').querySelector('button').insertAdjacentHTML('beforebegin','<button class="btn" data-a="globe" style="margin-left:auto;margin-right:8px">Globo 3D</button>');
