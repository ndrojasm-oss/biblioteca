// Conexión con Google. La app solo habla con www.googleapis.com y con las miniaturas de Google.
// No hay ninguna función de borrar ni de papelera. Un archivo solo sale si la persona pulsa WhatsApp o Enviar correo.
window.Drive=(()=>{
const API='https://www.googleapis.com/drive/v3/files',UP='https://www.googleapis.com/upload/drive/v3/files',DIR='application/vnd.google-apps.folder',
SCOPES='https://www.googleapis.com/auth/drive https://www.googleapis.com/auth/gmail.send',
FIELDS='id,name,mimeType,size,modifiedTime,createdTime,parents,starred,description,appProperties,thumbnailLink,webViewLink';
const L={get:k=>{try{return localStorage.getItem('ma-'+k)||''}catch{return''}},set:(k,v)=>{try{v?localStorage.setItem('ma-'+k,v):localStorage.removeItem('ma-'+k)}catch{}}},
SS={get:k=>{try{return sessionStorage.getItem('ma-'+k)||''}catch{return''}},set:(k,v)=>{try{v?sessionStorage.setItem('ma-'+k,v):sessionStorage.removeItem('ma-'+k)}catch{}}};
const client=()=>window.ID_CLIENTE||L.get('cliente'),here=()=>location.origin+location.pathname,left=()=>(+L.get('hasta')||0)-Date.now(),token=()=>left()>30000?L.get('llave'):'';
const login=silent=>{const st=[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join('');SS.set('estado',st);SS.set('callado',silent?'1':'');const q=new URLSearchParams({client_id:client(),redirect_uri:here(),response_type:'token',scope:SCOPES,state:st,include_granted_scopes:'true',prompt:silent?'none':L.get('correo')?'':'select_account'});if(!q.get('prompt'))q.delete('prompt');if(L.get('correo'))q.set('login_hint',L.get('correo'));location.assign('https://accounts.google.com/o/oauth2/v2/auth?'+q);return new Promise(()=>{})};
// Al volver de Google la llave viene en la dirección: se guarda y se quita de ahí
const back=()=>{const h=new URLSearchParams(location.hash.slice(1));if(!h.get('state'))return'';history.replaceState(null,'',here());const ok=h.get('state')===SS.get('estado');SS.set('estado','');if(!ok)return'estado';if(h.get('error'))return SS.get('callado')?'callado':h.get('error');L.set('llave',h.get('access_token'));L.set('hasta',String(Date.now()+(+h.get('expires_in')||3600)*1000));SS.set('probado','');if(!(h.get('scope')||'').includes('auth/drive'))return'permiso';return''};
const renew=()=>{if(SS.get('probado')){L.set('llave','');throw{say:'Vuelve a entrar con Google.',login:1}}SS.set('probado','1');return login(true)};
const err=async r=>{let m='';try{m=(await r.json()).error}catch{}const w=m?.errors?.[0]?.reason||m?.status||'';return{status:r.status,why:w,say:r.status===404?'Ese archivo ya no está en Google Drive.':w==='storageQuotaExceeded'?'No queda espacio en tu Google Drive.':w==='accessNotConfigured'||w==='SERVICE_DISABLED'?'Falta activar esta función en tu proyecto de Google Cloud.':r.status===403?'Google no permite hacer ese cambio.':'Google no respondió bien. Prueba otra vez.'}};
const call=async(url,o={},n=0)=>{const t=token();if(!t)return renew();let r;try{r=await fetch(url,{...o,headers:{Authorization:'Bearer '+t,...(o.body&&typeof o.body==='string'?{'Content-Type':'application/json; charset=UTF-8'}:{}),...o.headers}})}catch{throw{say:'No hay conexión con Google. Revisa internet.'}}
 if(r.status===401){L.set('hasta','0');return renew()}if((r.status===429||r.status>=500||r.status===403&&/rateLimit/i.test(await r.clone().text()))&&n<3&&(!o.method||o.method==='GET'||o.method==='PATCH')){await new Promise(z=>setTimeout(z,800*2**n+Math.random()*400));return call(url,o,n+1)}
 if(!r.ok)throw await err(r);return r};
const J=async(u,o)=>(await call(u,o)).json(),q=s=>String(s).replace(/\\/g,'\\\\').replace(/'/g,"\\'");
const all=async(query,fields=FIELDS,max=5,order='')=>{let out=[],p='',n=0;do{const u=new URLSearchParams({q:query,fields:`nextPageToken,files(${fields})`,pageSize:'1000',spaces:'drive'});if(order)u.set('orderBy',order);if(p)u.set('pageToken',p);const d=await J(API+'?'+u);out=out.concat(d.files||[]);p=d.nextPageToken}while(p&&++n<max);out.more=!!p;return out};
const patch=(id,body,extra='')=>J(`${API}/${encodeURIComponent(id)}?fields=${FIELDS}${extra}`,{method:'PATCH',body:JSON.stringify(body)});
const upload=async(file,name,parent,on)=>{if(left()<300000&&left()>0&&!SS.get('probado'))await renew();const type=file.type||'application/octet-stream';
 const r=await call(UP+'?uploadType=resumable&fields='+FIELDS,{method:'POST',body:JSON.stringify({name,parents:[parent],modifiedTime:file.lastModified?new Date(file.lastModified).toISOString():undefined}),headers:{'X-Upload-Content-Type':type,'X-Upload-Content-Length':String(file.size)}}),to=r.headers.get('Location');
 if(!to||new URL(to).origin!=='https://www.googleapis.com')throw{say:'Google no aceptó el archivo.'};
 return new Promise((ok,no)=>{const x=new XMLHttpRequest();x.open('PUT',to);x.setRequestHeader('Content-Type',type);x.upload.onprogress=e=>on?.(e.loaded/Math.max(1,e.total));x.onload=()=>{if(x.status<300)ok(JSON.parse(x.responseText));else no({say:/storageQuota/.test(x.responseText)?'No queda espacio en tu Google Drive.':'No se pudo guardar.'})};x.onerror=()=>no({say:'Se cortó la conexión.'});x.send(file)})};
const google=u=>{try{const x=new URL(u);return x.protocol==='https:'&&x.hostname.endsWith('.googleusercontent.com')}catch{return false}};
const thumb=async(f,size)=>{if(google(f.thumbnailLink)){const u=f.thumbnailLink.replace(/=s\d+$/,'=s'+size);for(const o of[{},{headers:{Authorization:'Bearer '+token()}}])try{const r=await fetch(u,o);if(r.ok)return await r.blob()}catch{}}
 if(/^image\/(jpeg|png|webp|gif)$/.test(f.mimeType)&&+f.size<15e6){const b=await blob(f.id),m=await createImageBitmap(b),k=Math.min(1,size/Math.max(m.width,m.height)),c=document.createElement('canvas');c.width=m.width*k;c.height=m.height*k;c.getContext('2d').drawImage(m,0,0,c.width,c.height);return new Promise(r=>c.toBlob(r,'image/jpeg',.85))}return null};
const blob=async id=>(await call(`${API}/${encodeURIComponent(id)}?alt=media`)).blob();
// Correo con el archivo adjunto, desde el Gmail de la misma cuenta
const b64=b=>new Promise((r,j)=>{const x=new FileReader();x.onload=()=>r(String(x.result).split(',')[1]||'');x.onerror=j;x.readAsDataURL(b)}),line=s=>String(s).replace(/[\r\n]+/g,' '),
word=async s=>`=?UTF-8?B?${await b64(new Blob([s.slice(0,200)]))}?=`;
const mail=async(to,subject,text,file)=>{const k='ma'+crypto.randomUUID().replace(/-/g,''),w=s=>s.replace(/.{76}/g,'$&\r\n'),ascii=line(file.name).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\x20-\x7e]|["\\]/g,'_');
 const m=[`To: ${line(to)}`,`Subject: ${await word(line(subject))}`,'MIME-Version: 1.0',`Content-Type: multipart/mixed; boundary="${k}"`,'',`--${k}`,'Content-Type: text/plain; charset=UTF-8','Content-Transfer-Encoding: base64','',w(await b64(new Blob([text]))),`--${k}`,`Content-Type: ${line(file.type||'application/octet-stream')}`,'Content-Transfer-Encoding: base64',`Content-Disposition: attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(line(file.name))}`,'',w(await b64(file)),`--${k}--`,''].join('\r\n');
 return J('https://gmail.googleapis.com/upload/gmail/v1/users/me/messages/send?uploadType=media',{method:'POST',body:new Blob([m]),headers:{'Content-Type':'message/rfc822'}})};
return{mail,exportPdf:async id=>(await call(`${API}/${encodeURIComponent(id)}/export?mimeType=application/pdf`)).blob(),DIR,L,SS,client,token,login,back,all,q,patch,upload,thumb,blob,
 me:async()=>(await J('https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)')).user.emailAddress,
 get:id=>J(`${API}/${encodeURIComponent(id)}?fields=${FIELDS}`),
 folder:(name,parent,props)=>J(API+'?fields='+FIELDS,{method:'POST',body:JSON.stringify({name,mimeType:DIR,parents:[parent],appProperties:props})}),
 move:(id,from,to)=>patch(id,{},`&addParents=${encodeURIComponent(to)}&removeParents=${encodeURIComponent(from)}`)}
})();
