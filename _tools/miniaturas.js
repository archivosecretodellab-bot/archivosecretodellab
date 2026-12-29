// Arma versiones livianas (webp) de las portadas y los perfiles: img/covers/NOMBRE.jpg → img/covers/m/NOMBRE.webp
// La corre GitHub sola cada vez que se sube una foto. Solo rehace las que cambiaron. Nunca toca los originales.
const fs=require('fs'),crypto=require('crypto'),sharp=require('sharp');
const ANCHO={covers:800,perfiles:720};
(async()=>{let n=0,b=0;
for(const c of Object.keys(ANCHO)){
 const dir='img/'+c,out=dir+'/m',lista=out+'/lista.json';fs.mkdirSync(out,{recursive:true});
 let antes={};try{antes=JSON.parse(fs.readFileSync(lista,'utf8'))}catch(e){}
 const orig={};
 for(const f of fs.readdirSync(dir).sort()){const m=/^(.+)\.(jpe?g|png)$/i.exec(f);if(m&&(!orig[m[1]]||/\.jpg$/i.test(f)))orig[m[1]]=f}
 const ahora={};
 for(const [k,f] of Object.entries(orig)){const d=fs.readFileSync(dir+'/'+f),h=crypto.createHash('sha1').update(d).digest('hex').slice(0,12),o=`${out}/${k}.webp`;
  if(antes[k]!==h||!fs.existsSync(o)){try{await sharp(d).rotate().resize({width:ANCHO[c],withoutEnlargement:true}).webp({quality:74}).toFile(o);n++}catch(e){console.log('No pude con '+f+': '+e.message);continue}}
  ahora[k]=h}
 for(const f of fs.readdirSync(out)){const k=f.replace(/\.webp$/,'');if(f.endsWith('.webp')&&!ahora[k]){fs.unlinkSync(out+'/'+f);b++}}
 fs.writeFileSync(lista,JSON.stringify(ahora,null,1)+'\n')}
console.log('Miniaturas nuevas:',n,'· borradas:',b)})();
