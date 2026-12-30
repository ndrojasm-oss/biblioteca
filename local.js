// Modo «este dispositivo»: los archivos se copian dentro del navegador y no salen de él.
// Tiene las mismas funciones que drive.js. Tampoco aquí se borra nada.
window.Local=(()=>{
let db,M=new Map();const ROOT='este-dispositivo',P=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const fail=e=>{throw{say:e?.name==='QuotaExceededError'?'No queda espacio en este dispositivo para la biblioteca.':'No se pudo guardar en este dispositivo.'}};
const open=async()=>{if(db)return;const r=indexedDB.open('mi-biblioteca',1);r.onupgradeneeded=()=>{r.result.createObjectStore('ficha',{keyPath:'id'});r.result.createObjectStore('datos')};db=await P(r);for(const f of await P(db.transaction('ficha').objectStore('ficha').getAll()))M.set(f.id,f);try{await navigator.storage?.persist?.()}catch{}};
const put=(f,blob)=>new Promise((ok,no)=>{const t=db.transaction(['ficha','datos'],'readwrite');t.objectStore('ficha').put(f);if(blob)t.objectStore('datos').put(blob,f.id);t.oncomplete=()=>{M.set(f.id,f);ok({...f})};t.onerror=t.onabort=()=>no(t.error)}).catch(fail);
const add=(name,mimeType,parent,blob,props)=>{const n=new Date().toISOString();return put({id:'l'+crypto.randomUUID(),name,mimeType,size:String(blob?.size||0),createdTime:n,modifiedTime:n,parents:[parent],starred:false,description:'',appProperties:props||{}},blob)};
const un=s=>s.replace(/\\(.)/g,'$1'),low=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
// entiende las mismas búsquedas que la app le hace a Google
const test=(f,c)=>{let m;c=c.trim();if(c[0]==='('&&c.endsWith(')'))return c.slice(1,-1).split(' or ').some(x=>test(f,x));if(c==='trashed=false')return true;if(c==='starred=true')return f.starred;
 if(m=/^'(.*)' in parents$/s.exec(c))return f.parents.includes(un(m[1]));if(m=/^mimeType(!?=)'(.*)'$/.exec(c))return(f.mimeType===m[2])===(m[1]==='=');if(m=/^mimeType contains '(.*)'$/.exec(c))return f.mimeType.includes(m[1]);if(m=/^name contains '(.*)'$/s.exec(c))return low(f.name).includes(low(un(m[1])));return false};
const parts=q=>{const o=[];let d=0,s=false,a=0;for(let i=0;i<q.length;i++){const c=q[i];if(c==='\\'){i++;continue}if(c==="'")s=!s;if(s)continue;if(c==='(')d++;if(c===')')d--;if(!d&&q.startsWith(' and ',i)){o.push(q.slice(a,i));a=i+5;i+=4}}o.push(q.slice(a));return o};
const blob=async id=>{const b=await P(db.transaction('datos').objectStore('datos').get(id));if(!b)throw{say:'Ese archivo ya no está en este dispositivo.'};return b};
return{...Drive,local:true,ROOT,open,blob,
 all:async q=>{const c=parts(q);return[...M.values()].filter(f=>c.every(x=>test(f,x))).map(f=>({...f}))},
 patch:async(id,b)=>{const f=structuredClone(M.get(id));if(!f)throw{say:'Ese archivo ya no está.'};for(const[k,v]of Object.entries(b))if(k==='appProperties'){for(const[a,z]of Object.entries(v))if(z===null)delete f.appProperties[a];else f.appProperties[a]=z}else f[k]=v;return put(f)},
 move:async(id,from,to)=>{const f=structuredClone(M.get(id));f.parents=[to];return put(f)},
 folder:(name,parent,props)=>add(name,Drive.DIR,parent,null,props),
 upload:async(file,name,parent,on)=>{const b=new Blob([await file.arrayBuffer()],{type:file.type});const f=await add(name,file.type||'application/octet-stream',parent,b);on?.(1);return f},
 thumb:async(f,size)=>{if(!f.mimeType.startsWith('image/'))return null;const m=await createImageBitmap(await blob(f.id)),k=Math.min(1,size/Math.max(m.width,m.height)),c=document.createElement('canvas');c.width=Math.max(1,m.width*k);c.height=Math.max(1,m.height*k);c.getContext('2d').drawImage(m,0,0,c.width,c.height);return new Promise(r=>c.toBlob(r,'image/jpeg',.85))}}
})();
