// Genera /dj/<slug>/index.html y sitemap.xml a partir de los datos de index.html.
// Uso: desde la raíz del repo, con un servidor local en el puerto 8790:  node _tools/generar_paginas_dj.js
// Lee el Sheet de sets (la fuente de verdad). Con SHEET_CSV=archivo.csv usa esa copia en vez de bajarlo. Si no lo puede leer, corta sin tocar nada.
const {chromium}=require('playwright'),fs=require('fs');
const stub=`(function(){function q(){var o={};['select','eq','order','limit','in','neq','gte','lte','not','is','ilike','single','maybeSingle','insert','update','upsert','delete','range','match','filter','or'].forEach(k=>o[k]=()=>o);o.then=(r)=>r({data:[],error:null,count:0});return o}
window.supabase={createClient:()=>({from:q,rpc:q,auth:{getSession:async()=>({data:{session:null}}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}}),getUser:async()=>({data:{user:null}})},functions:{invoke:async()=>({data:null,error:null})},channel:()=>({on(){return this},subscribe(){return this}}),storage:{from:()=>({})}})}})();`;
const esc=t=>String(t||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const slug=t=>String(t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/Ø/gi,'o').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const gen=x=>String(x||'').split(/[·,\/|]/).map(t=>t.trim()).filter(t=>t&&!/^(sin g[eé]nero|por confirmar|—|-)$/i.test(t));
const ytId=u=>(/(?:v=|youtu\.be\/|shorts\/|live\/)([A-Za-z0-9_-]{11})/.exec(u||'')||[])[1]||'';
const OUT='.dj_nuevo';
const hash=t=>[...t].reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,7);
const fecha=f=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(f||'');return m?`${m[3]}.${m[2]}.${m[1]}`:''};
const ORD=['1er','2do','3er','4to','5to','6to','7mo','8vo','9no','10mo'];
const SITE='https://archivosecretodellab.com';
const CSS=`:root{--k:#060606;--b:#1b00e6;--w:#fff;--m:rgba(255,255,255,.7);--l:rgba(255,255,255,.12)}
*{box-sizing:border-box;border-radius:0}html{-webkit-text-size-adjust:100%}body{margin:0;background:var(--k) url('/img/textura-negra.webp') 50% 110px/900px auto;color:var(--w);font-family:"IBM Plex Mono",monospace}
a{color:inherit;text-decoration:none}p,h1,h2{text-wrap:pretty}
.hd{display:flex;justify-content:space-between;align-items:center;height:66px;padding:0 40px}
.brand{font-family:"Space Mono",monospace;font-weight:700;font-size:14px;letter-spacing:.2em;text-transform:uppercase}.brand:hover{opacity:.6}.hr{display:flex;align-items:center;gap:24px}.cnt{font-size:11px;letter-spacing:.24em;color:rgba(255,255,255,.76);text-transform:uppercase}
.lock{display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;background:rgba(10,10,10,.85);border:1px solid rgba(255,255,255,.12)}.lock:hover{background:rgba(27,0,230,.2);border-color:rgba(27,0,230,.5)}
.nav,.sub{display:flex;align-items:center;padding:0 40px;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;font-size:11px;color:rgba(255,255,255,.76);white-space:nowrap;text-transform:uppercase}.nav::-webkit-scrollbar,.sub::-webkit-scrollbar{display:none}
.nav{letter-spacing:.22em}.nav a,.sub a{display:flex;align-items:center;flex:none;border-bottom:2px solid transparent}.nav a{height:44px;padding:0 16px}.nav a:hover,.sub a:hover{color:#fff}.nav .on,.sub .on{color:#fff;border-bottom-color:var(--b)}
.sub{letter-spacing:.18em;position:sticky;top:0;z-index:50;background:rgba(6,6,6,.92)}.sub a{height:38px;padding:0 14px}.sub .on{font-weight:600}
a:focus-visible,button:focus-visible{outline:2px solid #fff;outline-offset:-2px}
main{max-width:1180px;margin:0 auto;padding:clamp(24px,4vw,56px) clamp(16px,3vw,40px)}
.crumb{font-size:12px;letter-spacing:.2em;color:var(--m);text-transform:uppercase;margin-bottom:36px}.crumb b{color:#fff;font-weight:400}
.top{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,7fr);gap:clamp(28px,5vw,72px);align-items:start}
.ph{aspect-ratio:4/5;background:#141414;overflow:hidden}.ph img{width:100%;height:100%;object-fit:cover;object-position:center top;display:block}
.k{font-size:12px;letter-spacing:.24em;color:#fff;background:var(--b);display:inline-block;padding:5px 8px;text-transform:uppercase}
h1{font-family:"Space Mono",monospace;font-weight:700;overflow-wrap:anywhere;font-size:clamp(40px,9vw,104px);line-height:.92;letter-spacing:-.04em;margin:18px 0 12px;text-transform:uppercase}
.g{font-size:12px;letter-spacing:.12em;color:var(--m);text-transform:uppercase;line-height:1.7}
.bio{font-size:16px;line-height:1.75;color:rgba(255,255,255,.88);max-width:54ch;margin:28px 0 30px}
.row{display:flex;justify-content:space-between;gap:16px;padding:14px 0;border-top:1px solid var(--l);font-size:13px;max-width:54ch}.row:last-child{border-bottom:1px solid var(--l)}.row span:first-child{font-size:12px;letter-spacing:.2em;color:var(--m);text-transform:uppercase}.row a{border-bottom:1px solid var(--b)}.hs{display:flex;flex-wrap:wrap;gap:6px 12px;justify-content:flex-end;text-align:right}
.sec{display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px solid var(--l);padding-bottom:14px;margin:clamp(44px,6vw,76px) 0 22px}h2{font-family:"Space Mono",monospace;font-size:13px;letter-spacing:.2em;margin:0;text-transform:uppercase}.sec span{font-size:12px;color:var(--m)}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.tile{position:relative;display:block;aspect-ratio:16/9;overflow:hidden;border:1px solid rgba(27,0,230,.55);background:#10101a}.tile img{width:100%;height:100%;object-fit:cover;display:block}
.play{position:absolute;top:0;left:0;background:var(--b);font-size:12px;padding:8px 11px}.tl{position:absolute;left:0;right:0;bottom:0;padding:26px 14px 11px;font-size:12px;letter-spacing:.12em;text-transform:uppercase;line-height:1.5;background:linear-gradient(transparent,rgba(0,0,0,.85))}.tl b{font-weight:600}
.vid{margin:0 0 12px}.vf{position:relative;aspect-ratio:16/9;background:#10101a;border:1px solid rgba(27,0,230,.55)}.vf iframe{position:absolute;inset:0;width:100%;height:100%;border:0;display:block}.poster{position:absolute;inset:0;width:100%;height:100%;padding:0;border:0;background:#10101a;cursor:pointer;display:block}.poster img{width:100%;height:100%;object-fit:cover;display:block}.poster .play{font-size:16px;padding:12px 16px;color:#fff}.tile iframe{position:absolute;inset:0;width:100%;height:100%;border:0;display:block}.vid figcaption{font-size:12px;letter-spacing:.12em;text-transform:uppercase;line-height:1.5;padding:11px 0 8px;color:rgba(255,255,255,.8)}.vid figcaption b{font-weight:600}.vid figcaption a{color:#fff;border-bottom:2px solid var(--b)}.enc{font-size:15px;line-height:1.7;color:rgba(255,255,255,.82);max-width:70ch;margin:4px 0 16px}.sugs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.sg{display:block;border:1px solid var(--l);padding:18px}.sg:hover{border-color:var(--b)}.sn{display:block;font-family:"Space Mono",monospace;font-weight:700;font-size:17px;margin-bottom:6px;text-transform:uppercase}.sgg{display:block;font-size:12px;letter-spacing:.08em;color:var(--m);text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sa{display:block;font-size:12px;letter-spacing:.18em;margin-top:18px;text-transform:uppercase}
.cta{margin-top:clamp(44px,6vw,76px);background:var(--b);padding:clamp(24px,4vw,44px);display:flex;justify-content:space-between;align-items:center;gap:24px;flex-wrap:wrap}.cta p{font-family:"Space Mono",monospace;font-weight:700;font-size:clamp(20px,3vw,30px);line-height:1.2;margin:0;max-width:22ch}.cta a{background:#fff;color:#0a0a0a;font-size:12px;letter-spacing:.2em;padding:15px 20px;font-weight:600;text-transform:uppercase}
footer{border-top:1px solid var(--l);padding:26px clamp(16px,3vw,40px);font-size:12px;line-height:1.9;color:var(--m)}
@media(max-width:760px){.top,.grid,.sugs{grid-template-columns:1fr}.g{font-size:12px;letter-spacing:.02em}.crumb{letter-spacing:.1em}.crumb a,footer a{display:inline-block;padding:12px 0}.sg{padding:20px 18px}}
@media(max-width:700px){.hd{height:52px;padding:0 16px}.brand{font-size:12px;letter-spacing:.14em}.hr{gap:12px}.cnt{letter-spacing:.16em}.nav{justify-content:space-between;padding:0 12px;font-size:12px;letter-spacing:.04em}.nav a{padding:0 6px}.lg{display:none}.sub{padding:0 12px;letter-spacing:.12em}.sub a{height:44px;padding:0 10px}}
@media(max-width:380px){.brand{font-size:11px}}@media(max-width:360px){.nav{font-size:11px;letter-spacing:0}.nav a{padding:0 4px}}`;
// Encabezado y menús: iguales a los de index.html
const CAB=`<header class="hd"><a class="brand" href="/">Archivo Secreto del Lab</a><div class="hr"><span class="cnt">+200 Sets</span><a class="lock" href="/?panel=1" rel="nofollow" aria-label="Acceso del equipo" title="Acceso del equipo"><svg width="14" height="16" viewBox="0 0 14 16" fill="none"><rect x="1.5" y="7" width="11" height="8.5" rx="1.75" stroke="#1B00E6" stroke-width="1.4"/><path d="M3.75 7V4.5C3.75 2.98 4.98 1.75 6.5 1.75C8.02 1.75 9.25 2.98 9.25 4.5V7" stroke="#1B00E6" stroke-width="1.4" stroke-linecap="round"/><circle cx="6.5" cy="11.2" r="1" fill="#1B00E6"/></svg></a></div></header>
<nav class="nav" aria-label="Principal"><a href="/">Inicio</a><a class="on" href="/djsets">DJ Sets</a><a href="/grabatuset">Grabá tu set</a><a href="/alquilerdeequipos">Alquiler<span class="lg">&nbsp;de equipos</span></a></nav>
<nav class="sub" aria-label="DJ Sets"><a href="/djsets">Todos los Sets</a><a href="/djsets?sub=jams">DJ JAM</a><a href="/djsets?sub=common">Common Livesets</a><a href="/djsets?sub=custom">Custom Livesets</a><a href="/djsets?sub=public">Archivo Público</a><a class="on" href="/djsdelarchivo">Descubrí quiénes han sido parte →</a></nav>
<script>(function(){var a=document.querySelector('.sub .on'),s=a.parentNode;s.scrollLeft=Math.max(0,a.offsetLeft-s.offsetLeft-12)})()</script>`;
const TRACK=`<script async src="https://www.googletagmanager.com/gtag/js?id=G-10WE08DXZN"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-10WE08DXZN');</script>
<script>!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','1133425549194108');fbq('track','PageView');</script>`;
const existe=u=>fs.existsSync(decodeURI(u).replace(/^\//,''));
const mini=u=>{const m=String(u).replace(/\/(covers|perfiles)\/([^\/]+)\.(jpe?g|png)$/i,'/$1/m/$2.webp');return m!==u&&existe(m)?m:u};
function lista(a){return a.length<2?a.join(''):a.slice(0,-1).join(', ')+' y '+a[a.length-1];}
function pagina(d){
 const N=d.artist.toUpperCase(),u=`${SITE}/dj/${d.slug}/`,g=gen(d.genre).slice(0,3);
 const n=String(d.sets.length).padStart(2,'0'),foto=SITE+d.foto;
 const desc=`${N} en el Archivo Secreto del Lab: ${lista(g.map(x=>x.toLowerCase()))}. Mirá ${d.sets.length>1?'sus '+d.sets.length+' sets registrados':'su set registrado'} en Buenos Aires.`;
 const ult=d.sets[d.sets.length-1],ytU=ytId(ult.yt);
 const ld=[...(ytU?[{"@context":"https://schema.org","@type":"VideoObject",name:`${N}: set ${ult.id} | Archivo Secreto del Lab`,description:`Set de ${N} en el Archivo Secreto del Lab, ${ult.etiqueta}. ${g.join(', ')}.`,thumbnailUrl:ult.cover.startsWith('http')?ult.cover:SITE+ult.cover,uploadDate:`${ult.fecha||'2026-01-01'}T12:00:00-03:00`,embedUrl:`https://www.youtube-nocookie.com/embed/${ytU}`,url:`https://www.youtube.com/watch?v=${ytU}`}]:[]),{"@context":"https://schema.org","@type":"ProfilePage",url:u,name:`${N} | Archivo Secreto del Lab`,mainEntity:{"@type":"Person",name:N,description:d.bio,image:foto,genre:g,...(d.ig.length?{sameAs:d.ig.map(h=>'https://www.instagram.com/'+h+'/')}:{})}},{"@context":"https://schema.org","@type":"BreadcrumbList",itemListElement:[{"@type":"ListItem",position:1,name:"Archivo",item:SITE+'/'},{"@type":"ListItem",position:2,name:"DJs",item:SITE+'/djsdelarchivo'},{"@type":"ListItem",position:3,name:N,item:u}]}];
 const tiles=[...d.sets].slice(0,-1).reverse().map(s=>`<a class="tile" data-yt="${ytId(s.yt)}" href="${esc(s.yt)}" target="_blank" rel="noopener"><img src="${esc(mini(s.cover))}" alt="${esc(N)}, set ${esc(s.id)} en el Archivo Secreto del Lab" loading="lazy"><span class="play">▶</span><span class="tl"><b>${esc(s.id)}</b>${s.ord?' · '+esc(s.ord):''}<br>${esc(s.etiqueta)}</span></a>`).join('');
 const sug=d.sug.map(x=>`<a class="sg" href="${esc(x.href)}"><span class="sn">${esc(x.artist)}</span><span class="sgg">${esc(x.g)}</span><span class="sa">Ver ficha →</span></a>`).join('');
 const ig=(d.ig.length?`<div class="row"><span>Instagram</span><span class="hs">${d.ig.map(h=>`<a href="https://www.instagram.com/${h}/" target="_blank" rel="noopener">@${h}</a>`).join(' ')}</span></div>`:'')+(d.yt?`<div class="row"><span>YouTube</span><a href="${esc(d.yt)}" target="_blank" rel="noopener">${esc(d.yt.replace(/^.*youtube\.com\//,''))}</a></div>`:'');
 return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
${TRACK}
<title>${esc(N)}: DJ sets en Buenos Aires | Archivo Secreto del Lab</title>
<meta name="description" content="${esc(desc)}"><link rel="canonical" href="${u}"><meta name="robots" content="index, follow">
<meta property="og:type" content="profile"><meta property="og:title" content="${esc(N)} | Archivo Secreto del Lab"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${u}"><meta property="og:image" content="${esc(foto)}"><meta property="og:locale" content="es_AR">
<link rel="icon" type="image/png" href="/favicon.png"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600&family=Space+Mono:wght@400;700&display=swap" rel="stylesheet">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g,'\\u003c')}</script>
<style>${CSS}</style></head><body>
${CAB}
<main><div class="crumb"><a href="/">Archivo</a> / <a href="/djsdelarchivo">DJs</a> / <b>${esc(d.artist)}</b></div>
<section class="top"><div class="ph">${d.foto?`<img src="${esc(encodeURI(decodeURI(mini(d.foto))))}" alt="${esc(N)}, DJ en el Archivo Secreto del Lab">`:''}</div>
<div><span class="k">Archivo · Buenos Aires</span><h1>${esc(d.artist)}</h1><div class="g">${esc(g.join(' · '))}</div>
<p class="bio">${esc(d.bio)}</p>
<div><div class="row"><span>Primer registro</span><span>${fecha(d.sets[0].fecha)}</span></div><div class="row"><span>Sets en el Archivo</span><span>${n}</span></div>${ig}</div></div></section>
<div class="sec"><h2>Sets en el Archivo</h2><span>${n}</span></div>
${ytU?`<figure class="vid"><div class="vf"><iframe src="https://www.youtube-nocookie.com/embed/${ytU}" title="${esc(N)}, set ${esc(ult.id)} en el Archivo Secreto del Lab" loading="lazy" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe><button type="button" class="poster" data-yt="${ytU}" aria-label="Reproducir el set de ${esc(N)}"><img src="${esc(mini(ult.cover))}" alt="${esc(N)}, set ${esc(ult.id)} en el Archivo Secreto del Lab"><span class="play">▶</span></button></div><figcaption><b>${esc(ult.id)}</b>${ult.ord?' · '+esc(ult.ord):''} · ${ult.etiquetaH||esc(ult.etiqueta)}</figcaption>${ult.txt.length>60?`<p class="enc">${esc(ult.txt)}</p>`:''}</figure>`:''}
${tiles?`<div class="grid">${tiles}</div>`:''}
<div class="sec"><h2>Descubrí otros DJs del Archivo</h2></div><div class="sugs">${sug}</div>
<section class="cta"><p>¿Querés que tu set sea el próximo en el Archivo?</p><a href="/grabatuset">→ Grabá tu set</a></section></main>
<footer>Archivo Secreto del Lab · Buenos Aires · Todos los días, con reserva previa<br><a href="https://www.instagram.com/archivosecretodellab" target="_blank" rel="noopener">@archivosecretodellab</a> · <a href="mailto:produccion@archivosecretodellab.com">produccion@archivosecretodellab.com</a> · <a href="/#privacidad">Política de privacidad</a></footer>
<script>(function(){function src(id){return 'https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&rel=0'}
document.addEventListener('click',function(e){var p=e.target.closest&&e.target.closest('.poster');if(p){var f=p.parentNode.querySelector('iframe');f.src=src(p.dataset.yt);p.remove();return}
var t=e.target.closest&&e.target.closest('.tile[data-yt]');if(t&&t.dataset.yt&&!e.metaKey&&!e.ctrlKey){e.preventDefault();var d=document.createElement('div');d.className=t.className;d.innerHTML='<iframe src="'+src(t.dataset.yt)+'" title="Set en YouTube" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>';t.parentNode.replaceChild(d,t)}})})();</script>
</body></html>`;
}
(async()=>{const b=await chromium.launch();const p=await b.newPage();
await p.route('**/*',r=>{const u=r.request().url();if(u.includes('localhost:8790'))return r.continue();if(u.includes('supabase'))return r.fulfill({contentType:'text/javascript',body:stub});return r.abort()});
const SHEET_URL='https://docs.google.com/spreadsheets/d/1Hlqxx29qXOldpr-CvyXfrTNqq6CsH0DY6K6kekLnnP4/gviz/tq?tqx=out:csv';
const csv=process.env.SHEET_CSV?fs.readFileSync(process.env.SHEET_CSV,'utf8'):await (await fetch(SHEET_URL)).text();
if(!/NOMBRE|ESTADO/i.test(csv.slice(0,400))||!/PUBLICADO/.test(csv))throw new Error('No se pudo leer el Sheet de sets');
await p.goto('http://localhost:8790/',{waitUntil:'domcontentloaded'});await p.waitForTimeout(3000);
await p.evaluate(t=>_aplicarSheet(t),csv);
// Sets ocultos desde el Panel: tampoco salen en las páginas de DJ
const src=fs.readFileSync('index.html','utf8'),url=(src.match(/SUPA_URL\s*=\s*'([^']+)'/)||[])[1],key=(src.match(/SUPA_KEY\s*=\s*'([^']+)'/)||[])[1];
let ocultos=[];if(!process.env.SIN_SUPABASE){const f=await (await fetch(`${url}/rest/v1/config?key=eq.hidden_sets&select=value`,{headers:{apikey:key,Authorization:'Bearer '+key}})).json();if(!Array.isArray(f))throw new Error('No se pudo leer la lista de sets ocultos');ocultos=f[0]?JSON.parse(f[0].value||'[]'):[]}
await p.evaluate(a=>{smSetHidden(a);SM=SM.filter(s=>a.indexOf(s.id)<0)},ocultos);
const data=await p.evaluate(()=>{const up=x=>x.toUpperCase();const pub=new Set();SM.forEach(s=>{if(s.estado==='Publicado'){pub.add(_nomNorm(s.artista));_b2bPartes(s.artista).forEach(a=>pub.add(_nomNorm(a)))}});
 const todos=DJS.filter(d=>d.bio&&d.bio.length>150&&!/ B2B /i.test(d.artist)&&pub.has(_nomNorm(d.artist))).map(d=>({artist:d.artist,genre:d.genre}));
 const ORD=['1er','2do','3er','4to','5to','6to','7mo','8vo','9no','10mo'];
 const plantilla=/^(participante de|archivo p[uú]blico en directo|sin bio)/i;
 const pil=DJS.filter(d=>!/ B2B /i.test(d.artist)&&d.bio&&d.bio.length>=150&&!plantilla.test(d.bio)).map(d=>{const sets=_setsDeArtista(d.artist,d.alias).filter(s=>s.estado==='Publicado'&&s.url_yt);
  if(!sets.length) return null;
  return {alias:d.alias,artist:d.artist,genre:d.genre,bio:d.bio,links:d.links,foto:imgURL('img/perfiles',getPerfilFilename(d.artist)),sets:sets.map((s,i)=>{const con=_b2bPartes(s.artista).filter(q=>_nomNorm(q)!==_nomNorm(d.artist)&&_nomNorm(q)!==_nomNorm(d.alias||'')).map(q=>{const x=_djPorNombre(q);return x?x.artist.toUpperCase():q});return {id:s.id,yt:s.url_yt,fecha:s.fecha,cover:imgURL('img/covers',getCoverFilename(s.artista,smCoverChronoNum(s.artista,s.id))),cat:s.categoria,con:con.length&&_esB2B(s.artista)?con.join(' y '):'',duo:_etiquetaDuo(s,d.artist,d.alias),conL:con,txt:_esB2B(s.artista)?String((DJS.find(x=>_nomNorm(x.artist)===_nomNorm(NAME_ALIAS[s.artista.toUpperCase()]||s.artista))||{}).bio||'').split(/<br><br>/)[0].replace(/<[^>]+>/g,' '):''}})}});
 const ok=new Set(pil.filter(Boolean).map(d=>d.artist));return {duos:[...new Set([...DJS.map(d=>d.artist),...SM.filter(s=>s.estado==='Publicado').map(s=>s.artista)].filter(n=>/ B2B /i.test(n)&&!(NAME_ALIAS[n.toUpperCase()]&&!/ B2B /i.test(NAME_ALIAS[n.toUpperCase()]))))].map(n=>({n,p:_b2bPartes(n)})),pil:pil.filter(Boolean),todos,alias:NAME_ALIAS,fuera:DJS.filter(d=>!ok.has(d.artist)).map(d=>d.artist)}});
const enPiloto=new Set(data.pil.map(d=>d.artist.toUpperCase())),pages=[],usados={},mapa={},avisos=[];
const norm=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9 ]/g,'').replace(/\s+/g,' ').trim();
const conImagen=u=>{if(existe(u))return u;const q=u.replace(/\.jpg$/,'.png');return existe(q)?q:''};
for(const d of data.pil){let g=slug(d.artist),k=g,i=2;while(usados[k]){k=g+'-'+i++}usados[k]=1;d.slug=k;mapa[norm(d.artist)]=k;if(d.alias)mapa[norm(d.alias)]=k}
for(const [a,b] of Object.entries(data.alias)){if(mapa[norm(b)])mapa[norm(a)]=mapa[norm(b)]}
// Direcciones de los B2B: llevan a la ficha de quien abre el dúo
const duos={};data.duos.forEach(d=>{const k=d.p.map(x=>mapa[norm(x)]).find(Boolean);if(k){duos[slug(d.n)]=k;mapa[norm(d.n)]=k}});
// Nombres anteriores o cortos (Deliyus, Matt, Marcos): llevan a la ficha actual
data.pil.forEach(d=>{const a=slug(d.alias||'');if(a&&a!==d.slug&&!usados[a]&&!duos[a])duos[a]=d.slug});
fs.rmSync(OUT,{recursive:true,force:true});
for(const d of data.pil){
 const f=conImagen(d.foto);if(!f)avisos.push('sin foto: '+d.artist);d.foto=f;
 d.sets.forEach(s=>{const c=conImagen(s.cover);if(!c)avisos.push('sin portada: '+d.artist+' '+s.id);s.cover=c||('https://i.ytimg.com/vi/'+ytId(s.yt)+'/hqdefault.jpg')});
 const mine=gen(d.genre).map(x=>x.toLowerCase());
 d.sug=data.todos.filter(x=>x.artist!==d.artist).map(x=>{const gs=gen(x.genre),sh=gs.filter(t=>mine.includes(t.toLowerCase()));return {artist:x.artist,sh,gs}}).sort((a,c)=>c.sh.length-a.sh.length||hash(d.artist+a.artist)-hash(d.artist+c.artist)).slice(0,3).map(x=>{if(!x.sh.length)x.sh=[x.gs[0]||''];const sec=x.gs.find(t=>t!==x.sh[0]);return {artist:x.artist,g:[x.sh[0],sec].filter(Boolean).join(' · '),href:mapa[norm(x.artist)]?`/dj/${mapa[norm(x.artist)]}/`:'/?dj='+encodeURIComponent(x.artist)}});
 d.ig=(String(d.links||'').match(/@[\w.]+/g)||[]).map(h=>h.slice(1).replace(/\.$/,''));
 d.yt=/youtube\.com\/@[\w.-]+/i.test(d.links||'')?(d.links.match(/https?:\/\/\S*youtube\.com\/@[\w.-]+/i)||[''])[0]:'';
 d.sets.forEach((s,i)=>{const cat=/PUBLICO/i.test(s.cat)?'ARCHIVO PÚBLICO':s.cat;s.ord=d.sets.length>1?ORD[i]+' set':'';s.etiquetaH=s.duo||!s.con?'':'B2B con '+s.conL.map(x=>mapa[norm(x)]?`<a href="/dj/${mapa[norm(x)]}/">${esc(x)}</a>`:esc(x)).join(' y ')+(s.fecha?' · '+fecha(s.fecha):'');s.etiqueta=(s.duo||(s.con?'B2B con '+s.con:cat))+(s.fecha?' · '+fecha(s.fecha):'')});
 fs.mkdirSync(`${OUT}/${d.slug}`,{recursive:true});fs.writeFileSync(`${OUT}/${d.slug}/index.html`,pagina(d));pages.push(d.slug)}
const ultima=d=>d.sets.map(x=>x.fecha||'').sort().pop()||'2026-11-05';
const hoy=data.pil.map(ultima).sort().pop();
const cuenta={};data.pil.forEach(d=>gen(d.genre).forEach(g=>{const k=g.toLowerCase();cuenta[k]=cuenta[k]||{n:0,g};cuenta[k].n++}));
const chips=Object.values(cuenta).sort((a,c)=>c.n-a.n).slice(0,10).map(x=>x.g);
const dir=[...data.pil].sort((a,c)=>norm(a.artist).localeCompare(norm(c.artist))).map(d=>{const gs=gen(d.genre);return `<a class="dt" href="/dj/${d.slug}/" data-n="${esc(norm(d.artist))}" data-g="${esc(gs.join('|').toLowerCase())}">${d.foto?`<img src="${esc(encodeURI(decodeURI(mini(d.foto))))}" alt="${esc(d.artist.toUpperCase())}, DJ en el Archivo Secreto del Lab" loading="lazy">`:''}<span class="dc">${String(d.sets.length).padStart(2,'0')}</span><span class="dx"><b>${esc(d.artist)}</b><i>${esc(gs.slice(0,2).join(' · '))}</i></span></a>`}).join('');
const CSSD=`main.dm{max-width:none;padding:26px 40px 56px}.dh{display:flex;align-items:baseline;gap:18px;flex-wrap:wrap;margin-bottom:18px}.dh h1{font-size:22px;line-height:1.3;letter-spacing:-.02em;margin:0}.dh span{font-size:12px;letter-spacing:.08em;color:rgba(255,255,255,.76)}
.dc1{display:flex;align-items:center;flex-wrap:wrap;gap:10px;margin:0 0 20px}.ch{background:none;border:1px solid var(--l);color:rgba(255,255,255,.76);font:inherit;font-size:11px;letter-spacing:.18em;text-transform:uppercase;padding:7px 15px;cursor:pointer}.ch:hover,.ch.on{background:var(--b);border-color:var(--b);color:#fff}
.dq{width:220px;margin-left:auto;background:transparent;border:0;border-bottom:1px solid rgba(255,255,255,.3);color:#fff;font:inherit;font-size:12px;letter-spacing:.06em;padding:6px 0;outline:0}.dq:focus{border-bottom-color:#fff}.dq::placeholder{color:rgba(255,255,255,.6)}
.dg{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px}.dt{position:relative;display:block;aspect-ratio:4/5;overflow:hidden;background:#10101a}.dt[hidden]{display:none}
.dt img{width:100%;height:100%;object-fit:cover;object-position:center top;display:block;filter:grayscale(1) contrast(1.15) brightness(.82);transform:scale(1.01);transition:filter .4s ease,transform .5s ease}
.dt::after{content:"";position:absolute;inset:0;background:linear-gradient(to top,#0a0a0a 2%,rgba(27,0,230,.72) 46%,rgba(27,0,230,.22) 100%);transition:opacity .4s ease;pointer-events:none}
.dt::before{content:"";position:absolute;inset:0;z-index:1;background:linear-gradient(to top,rgba(0,0,0,.88),transparent 42%);pointer-events:none}
.dc{position:absolute;top:0;right:0;z-index:2;background:var(--b);font-size:12px;letter-spacing:.1em;padding:6px 8px}.dx{position:absolute;left:0;right:0;bottom:0;z-index:2;padding:14px}.dx b{display:block;font-family:"Space Mono",monospace;font-size:clamp(14px,1.6vw,20px);line-height:1.1;text-transform:uppercase;overflow-wrap:anywhere}.dx i{display:block;font-style:normal;font-size:12px;letter-spacing:.02em;line-height:1.4;margin-top:6px;color:rgba(255,255,255,.86)}
.dt.on img,.dt:focus-visible img{filter:none;transform:scale(1.04)}.dt.on::after,.dt:focus-visible::after{opacity:0}
@media(hover:hover){.dt:hover img{filter:none;transform:scale(1.04)}.dt:hover::after{opacity:0}}
.dv{display:none;padding:48px 0;color:var(--m);font-size:14px}.dv.on{display:block}
@media(max-width:700px){main.dm{padding:20px 12px 40px}.dh{gap:4px 12px}.dc1{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;gap:6px;margin:0 -12px 6px;padding:0 12px}.dc1::-webkit-scrollbar{display:none}.ch{flex:none;min-height:44px;letter-spacing:.1em}.dh .dq{display:none}.dqm{display:block!important;width:100%;font-size:16px;min-height:44px;margin:0 0 16px}}@media(max-width:900px){.dg{grid-template-columns:repeat(3,minmax(0,1fr))}}@media(max-width:560px){.dg{grid-template-columns:repeat(2,minmax(0,1fr))}.dx{padding:10px}}
@media(prefers-reduced-motion:reduce){.dt img,.dt::after{transition:none}}`;
const JSD=`(function(){var qs=[].slice.call(document.querySelectorAll('.dq')),q=qs[0],dn=document.getElementById('dn'),ts=[].slice.call(document.querySelectorAll('.dt')),cs=[].slice.call(document.querySelectorAll('.ch')),v=document.getElementById('dv'),g='';
function n(t){return String(t||'').normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').replace(/Ø/gi,'O').toUpperCase().trim()}
function f(){var s=n(q.value),c=0;ts.forEach(function(t){var ok=(!s||t.dataset.n.indexOf(s)>-1)&&(!g||t.dataset.g.split('|').indexOf(g)>-1);t.hidden=!ok;if(ok)c++});v.classList.toggle('on',!c);dn.textContent=c+(c===1?' artista':' artistas')}
qs.forEach(function(x){x.addEventListener('input',function(){q=x;f()})});cs.forEach(function(b){b.addEventListener('click',function(){var a=b.classList.contains('on');cs.forEach(function(x){x.classList.remove('on')});if(!a){b.classList.add('on');g=b.dataset.g}else g='';f()})});
if(window.matchMedia&&matchMedia('(hover:none)').matches&&'IntersectionObserver' in window){var o=new IntersectionObserver(function(es){es.forEach(function(e){e.target.classList.toggle('on',e.isIntersecting)})},{rootMargin:'-38% 0px -38% 0px'});ts.forEach(function(t){o.observe(t)})}
})();`;
const DIRECTORIO=`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
${TRACK}
<title>DJs del Archivo: la escena electrónica de Buenos Aires | Archivo Secreto del Lab</title>
<meta name="description" content="Todos los DJs registrados en el Archivo Secreto del Lab, el registro audiovisual de la escena electrónica de Buenos Aires. Conocé a cada artista y sus sets."><link rel="canonical" href="${SITE}/djsdelarchivo">
<meta property="og:title" content="DJs del Archivo | Archivo Secreto del Lab"><meta property="og:url" content="${SITE}/djsdelarchivo"><meta property="og:image" content="${SITE}/img/og-cover.jpg">
<link rel="icon" type="image/png" href="/favicon.png"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600&family=Space+Mono:wght@400;700&display=swap" rel="stylesheet">
<style>${CSS}${CSSD}</style></head><body>
${CAB}
<main class="dm"><section class="dh"><h1>DJS DEL ARCHIVO</h1><span id="dn">${data.pil.length} artistas</span><input class="dq" type="search" placeholder="Buscar artista..." aria-label="Buscar artista"></section>
<div class="dc1">${chips.map(g=>`<button type="button" class="ch" data-g="${esc(g.toLowerCase())}">${esc(g)}</button>`).join('')}</div>
<input class="dq dqm" style="display:none" type="search" placeholder="Buscar artista..." aria-label="Buscar artista">
<div class="dg">${dir}</div><div class="dv" id="dv">No encontramos artistas con esa búsqueda.</div>
<section class="cta"><p>¿Querés que tu set sea el próximo en el Archivo?</p><a href="/grabatuset">→ Grabá tu set</a></section></main>
<footer>Archivo Secreto del Lab · Buenos Aires · Todos los días, con reserva previa<br><a href="https://www.instagram.com/archivosecretodellab" target="_blank" rel="noopener">@archivosecretodellab</a> · <a href="mailto:produccion@archivosecretodellab.com">produccion@archivosecretodellab.com</a> · <a href="/#privacidad">Política de privacidad</a></footer>
<script>${JSD}</script></body></html>`;
// La dirección vieja (/dj/) lleva a la nueva
fs.writeFileSync(`${OUT}/index.html`,`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>DJs del Archivo | Archivo Secreto del Lab</title><link rel="canonical" href="${SITE}/djsdelarchivo"><meta http-equiv="refresh" content="0;url=/djsdelarchivo"></head><body><a href="/djsdelarchivo">DJs del Archivo</a></body></html>`);
for(const [a,b] of Object.entries(duos)){if(usados[a])continue;fs.mkdirSync(`${OUT}/${a}`,{recursive:true});fs.writeFileSync(`${OUT}/${a}/index.html`,`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Archivo Secreto del Lab</title><link rel="canonical" href="${SITE}/dj/${b}/"><meta http-equiv="refresh" content="0;url=/dj/${b}/"></head><body><a href="/dj/${b}/">Ver la ficha</a></body></html>`)}
fs.writeFileSync(`${OUT}/paginas.json`,JSON.stringify(mapa));
if(data.pil.length<100)throw new Error('Muy pocas páginas: no se reemplaza nada');
fs.rmSync('dj',{recursive:true,force:true});fs.renameSync(OUT,'dj');fs.writeFileSync('djsdelarchivo.html',DIRECTORIO);
fs.writeFileSync('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>${SITE}/</loc>\n    <lastmod>${hoy}</lastmod>\n  </url>\n`+['djsets','grabatuset','alquilerdeequipos','djsdelarchivo'].map(u=>`  <url>\n    <loc>${SITE}/${u}</loc>\n    <lastmod>${hoy}</lastmod>\n  </url>\n`).join('')+data.pil.map(d=>`  <url>\n    <loc>${SITE}/dj/${d.slug}/</loc>\n    <lastmod>${ultima(d)}</lastmod>\n  </url>\n`).join('')+`</urlset>\n`);
console.log('PAGINAS',pages.length,'DJS sin pagina',data.fuera);console.log(avisos.join('\n'));
await b.close()})()
