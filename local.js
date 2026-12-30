// Visor de carpetas del dispositivo. Solo LEE: no copia, no cambia, no mueve y no borra archivos.
// Lo único que guarda es qué carpetas elegiste, tus favoritos y tus emblemas.
window.Local=(()=>{
const ROOT='este-dispositivo',L={get:k=>{try{return localStorage.getItem('ma-'+k)||''}catch{return''}},set:(k,v)=>{try{v?localStorage.setItem('ma-'+k,v):localStorage.removeItem('ma-'+k)}catch{}}},P=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}),
MIME={pdf:'application/pdf',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',gif:'image/gif',webp:'image/webp',svg:'image/svg+xml',bmp:'image/bmp',heic:'image/heic',mp4:'video/mp4',webm:'video/webm',mov:'video/quicktime',mp3:'audio/mpeg',m4a:'audio/mp4',ogg:'audio/ogg',txt:'text/plain',csv:'text/csv',md:'text/markdown'};
let db,M=new Map(),H=new Map(),W=new Map(),live=!!window.showDirectoryPicker;
const hidden=n=>n[0]==='.'||/^(thumbs\.db|desktop\.ini|\$recycle\.bin|system volume information)$/i.test(n),ext=n=>(/\.([a-z0-9]{1,8})$/i.exec(n)?.[1]||'').toLowerCase(),
st=(n,m='readonly')=>db.transaction(n,m).objectStore(n),dir=(id,name,parent,h,at)=>{H.set(id,h);M.set(id,{id,name,dir:true,p:parent,at:at||0})};
const open=async()=>{if(db)return;const r=indexedDB.open('mi-biblioteca-visor',1);r.onupgradeneeded=()=>{r.result.createObjectStore('carpetas',{keyPath:'id'});r.result.createObjectStore('gustos',{keyPath:'id'})};db=await P(r);for(const g of await P(st('gustos').getAll()))W.set(g.id,g);if(live)for(const c of await P(st('carpetas').getAll()))dir(c.id,c.h.name,ROOT,c.h,c.at)};
const rootOf=id=>id.split('/')[0],granted=async(id,ask)=>{const h=H.get(rootOf(id));if(!h)return false;if(!h.queryPermission)return true;const o={mode:'read'};if(await h.queryPermission(o)==='granted')return true;return ask?await h.requestPermission(o)==='granted':false};
const bad=e=>{throw{say:e?.name==='NotFoundError'?'Esa carpeta ya no está o ha cambiado de sitio.':e?.name==='NotAllowedError'?'Falta tu permiso para ver esa carpeta. Toca el cajón otra vez.':'No se pudo leer esa carpeta.'}};
// lee una carpeta tal y como está ahora
const scan=async(id,light)=>{const h=H.get(id);if(!h)return 0;const seen=new Set(),fs=[];let n=0;try{for await(const[name,x]of h.entries()){if(hidden(name))continue;const k=id+'/'+name;seen.add(k);if(x.kind==='directory'){if(!M.has(k))dir(k,name,id,x);else H.set(k,x)}else{n++;if(!light)fs.push([k,name,x])}}}catch(e){bad(e)}
 for(const[k,f]of M)if(f.p===id&&!seen.has(k)){M.delete(k);H.delete(k)}
 for(let i=0;i<fs.length;i+=40)await Promise.all(fs.slice(i,i+40).map(async([k,name,x])=>{try{const f=await x.getFile(),g=W.get(k)||{};H.set(k,x);M.set(k,{id:k,name,p:id,type:f.type||MIME[ext(name)]||'',size:f.size,at:f.lastModified||0,fav:!!g.f,ic:g.ic||''})}catch{}}));return n};
const deep=async()=>{const Q=[...M.values()].filter(f=>f.p===ROOT).map(f=>f.id);let n=0;while(Q.length&&n++<800){const id=Q.shift();if(!await granted(id))continue;try{await scan(id)}catch{continue}for(const f of M.values())if(f.dir&&f.p===id)Q.push(f.id)}};
const blob=async id=>{try{return await H.get(id).getFile()}catch(e){throw{say:e?.name==='NotAllowedError'?'Falta tu permiso para leer ese archivo.':'Ese archivo ya no está en la carpeta.'}}};
// navegadores sin acceso directo: la carpeta se ve mientras la app está abierta
const tree=list=>{const mk=name=>({kind:'directory',name,c:new Map(),async*entries(){yield*this.c}}),root=mk(list[0].webkitRelativePath.split('/')[0]||'Archivos');for(const f of list){const p=(f.webkitRelativePath||'/'+f.name).split('/').slice(1);let d=root;for(const n of p.slice(0,-1)){if(!d.c.has(n))d.c.set(n,mk(n));d=d.c.get(n)}d.c.set(p.at(-1),{kind:'file',name:f.name,getFile:async()=>f})}return root};
const join=async h=>{for(const[k,f]of M)if(f.p===ROOT){const o=H.get(k);if(o.isSameEntry&&h.isSameEntry?await o.isSameEntry(h):o.name===h.name&&!h.isSameEntry){H.set(k,h);return k}}const id='c'+crypto.randomUUID(),at=Date.now();dir(id,h.name,ROOT,h,at);if(h.isSameEntry)await P(st('carpetas','readwrite').put({id,h,at})).catch(()=>{});return id};
return{ROOT,L,MIME,dirs:()=>[...M.values()].filter(f=>f.dir),files:id=>[...M.values()].filter(f=>!f.dir&&(!id||f.p===id)),live,open,blob,scan,deep,allow:id=>granted(id,true),can:id=>granted(id),
 choose:async()=>{let h;try{h=await showDirectoryPicker({mode:'read',id:'biblioteca'})}catch(e){if(e?.name==='AbortError')return null;throw{say:'Android no deja abrir esa carpeta. Elige otra, por ejemplo una dentro de Documentos o de DCIM.'}}return join(h)},
 fromList:list=>join(tree(list)),
 forget:async id=>{for(const k of[...M.keys()])if(k===id||k.startsWith(id+'/')){M.delete(k);H.delete(k)}await P(st('carpetas','readwrite').delete(id)).catch(()=>{})},
 mark:async(id,v)=>{const f=M.get(id),g=W.get(id)||{id};if('fav'in v)g.f=v.fav;if('ic'in v)g.ic=v.ic;f.fav=!!g.f;f.ic=g.ic||'';W.set(id,g);await P(st('gustos','readwrite').put(g)).catch(()=>{});return{...f}},
 thumb:async(f,size)=>{const m=await createImageBitmap(await blob(f.id)),k=Math.min(1,size/Math.max(m.width,m.height)),c=document.createElement('canvas');c.width=Math.max(1,m.width*k);c.height=Math.max(1,m.height*k);c.getContext('2d').drawImage(m,0,0,c.width,c.height);m.close();return new Promise(r=>c.toBlob(r,'image/jpeg',.85))},
 // copias que hizo la versión anterior
 old:async()=>{const l=await indexedDB.databases?.()||[];return l.some(d=>d.name==='mi-biblioteca')},clean:()=>P(indexedDB.deleteDatabase('mi-biblioteca'))}
})();
