// Arma las direcciones propias de cada sección a partir de index.html: /djsets, /grabatuset y /alquilerdeequipos.
// Son copias de index.html con su título y su descripción para Google. No se editan a mano: se edita index.html y esto las rehace.
// Uso, desde la raíz del repo:  node _tools/rutas.js
const fs=require('fs'),SITE='https://archivosecretodellab.com',src=fs.readFileSync('index.html','utf8');
const R=[
 ['djsets','djsets','DJ sets grabados en Buenos Aires | Archivo Secreto del Lab','Más de 200 DJ sets de la escena electrónica de Buenos Aires: DJ JAM, Common Livesets, Custom Livesets y Archivo Público. Mirá los sets y conocé a cada artista.'],
 ['grabatuset','agenda','Grabá tu DJ set en Buenos Aires | Archivo Secreto del Lab','Grabá tu DJ set en Buenos Aires con video editado, audio masterizado, fotos y clips. Mirá los valores, elegí tu fecha y reservá online.'],
 ['alquilerdeequipos','renta','Alquiler de equipos para DJ en Buenos Aires | Archivo Secreto del Lab','Alquiler de equipos para DJ en Buenos Aires: controladora, monitores y sonido para tu fecha. Consultá valores y disponibilidad.']];
const e=t=>t.replace(/&/g,'&amp;').replace(/"/g,'&quot;');
for(const [ruta,pg,tit,desc] of R){
 let s=src;const c=(re,b)=>{if(!re.test(s))throw new Error('No encontré '+re+' en index.html');s=s.replace(re,b)};
 c(/<title>[^<]*<\/title>/,`<title>${e(tit)}</title>`);
 c(/<meta name="description" content="[^"]*">/,`<meta name="description" content="${e(desc)}">`);
 c(/<link rel="canonical" href="[^"]*">/,`<link rel="canonical" href="${SITE}/${ruta}">`);
 for(const k of ['property="og:','name="twitter:']){c(new RegExp(`<meta ${k}title" content="[^"]*">`),`<meta ${k}title" content="${e(tit)}">`);c(new RegExp(`<meta ${k}description" content="[^"]*">`),`<meta ${k}description" content="${e(desc)}">`)}
 c(/<meta property="og:url" content="[^"]*">/,`<meta property="og:url" content="${SITE}/${ruta}">`);
 // La sección ya viene marcada en el menú y el inicio no aparece de golpe mientras carga
 c(/<div id="pg-home" class="pg on">/,'<div id="pg-home" class="pg">');
 c(/<a class="nt on" data-pg="home"([^>]*?) aria-current="page">/,'<a class="nt" data-pg="home"$1>');
 c(new RegExp(`<a class="nt" data-pg="${pg}"([^>]*)>`),`<a class="nt on" data-pg="${pg}"$1 aria-current="page">`);
 fs.writeFileSync(ruta+'.html',s);
}
console.log('Direcciones listas:',R.map(x=>'/'+x[0]).join(' '));
