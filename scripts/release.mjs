import {readFileSync,writeFileSync,readdirSync,existsSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const read=f=>readFileSync(f,'utf8');
const check=process.argv.includes('--check');
const stamp=new Intl.DateTimeFormat('en-GB',{timeZone:'America/Santiago',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());
const parts=Object.fromEntries(stamp.map(p=>[p.type,p.value]));
const time=['year','month','day','hour','minute'].map(k=>parts[k]).join('.');
const html=['index.html','parque-ohiggins.html'];
const tags=html.map(f=>{
 const old=read(f).match(/-version" content="V-([\d.]+)"/)[1];
 return check?old:(Number(old.split('.')[0])+(process.argv.includes('--refresh')?0:1))+'.'+time;
});
const files=[...html,...['src','styles'].flatMap(dir=>readdirSync(dir,{recursive:true}).filter(f=>/\.(js|css)$/.test(f)).map(f=>join(dir,f)))].sort();
const tag=f=>tags[+(f.startsWith('src/ohiggins/')||f==='styles/ohiggins.css'||f===html[1])];
const hash=createHash('sha256');
function update(f,data){
 if(existsSync(f)&&read(f)===data)return;
 if(check)throw Error('Release out of date: '+f);
 writeFileSync(f,data);
}
for(const f of files){
 let data=read(f);
 if(html.includes(f)||f.endsWith('/config.js'))data=data.replace(/V-\d+(?:\.\d+){5}/g,'V-'+tag(f));
 data=data.replace(/(['"])((?:\.\.?\/|styles\/|src\/)[\w.\/-]+\.(?:css|js))(?:\?v=[^'"]*)?\1/g,(_,q,path)=>{
  const dest=join(dirname(f),path);
  if(!files.includes(dest))throw Error(f+' missing '+dest);
  return q+path+'?v='+tag(dest)+q;
 });
 update(f,data);hash.update(f+'\0'+data+'\0');
}
const info={sanhattan:'V-'+tags[0],park:'V-'+tags[1],zone:'America/Santiago',sha256:hash.digest('hex')};
update('release.json',JSON.stringify(info,null,2)+'\n');
console.log(info);
