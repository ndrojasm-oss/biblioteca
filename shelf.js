// Mueble en 3D: libros (archivos) y cajones (carpetas).
// Uso: Shelf.start(canvas, {hover, tap, ready}) y Shelf.set({files, folders, open, page})
window.Shelf=(()=>{
const T=window.THREE,PITCH=3.02,BOARD=.2,DH=1.42,S=300,TAU=Math.PI*2;
let R,scene,cam,sun,glow,cv,cb,tex={},world,items=[],drawers=[],rows=[],M={},act=null,opened=null,raf=0,last=0,VW=7,VH=16,D=20,data={files:[],folders:[],open:'',page:0,demo:true},env,mott,holes,looks=[],calm=false,sway=0,swayT=0,junk=[];
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},
hash=s=>[...String(s)].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261),
mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.round(w);c.height=Math.round(h);return[c,c.getContext('2d')]};
const GOLD='#d9a94e';
// base, rótulo, nervios, adorno, cantidad de oro
const LOOK={
 doc:['#1b2f5c','#1b0c0a'],xls:['#23451f','#1b0c0a'],zip:['#5a3417','#1d0f08'],cad:['#35383c','#5a1719'],pdf:['#5c1518','#1b0c0a'],img:['#1c3a28','#4d1416'],ref:['#6b3d1b','#1d0f08'],vid:['#1f1c1b','#5a1719'],txt:['#1b2947','#51181a']},
FILL=[
 {b:'#7c4c18',l:['#5b1416','#1a100b'],n:[.12,.3,.48,.66,.84],o:'leaf',g:1,w:.44,h:2.42},
 {b:'#211d1a',l:[],n:[],o:'shield',g:.7,w:.45,h:2.2},
 {b:'#4f1216',l:[],n:[.14,.32,.68,.86],o:'dia',g:.6,w:.6,h:2.34},
 {b:'#43170b',l:[],n:[],o:'crest',g:.55,w:.46,h:2.3},
 {b:'#a48d64',l:['#3b2a1c'],n:[],o:'',g:.2,w:.33,h:2.05},
 {b:'#16321f',l:[],n:[.2,.8],o:'leaf',g:.7,w:.52,h:2.25},
 {b:'#4b2916',l:['#22120b','#5b1416'],n:[.13,.31,.5,.69,.87],o:'dia',g:.7,w:.4,h:2.02},
 {b:'#18233c',l:[],n:[.15,.85],o:'crest',g:.7,w:.48,h:2.4}];
const orn=(g,k,x,y,r)=>{g.save();g.translate(x,y);g.lineWidth=Math.max(1.6,r*.09);
 if(k==='leaf'){for(let i=0;i<6;i++){g.rotate(TAU/6);g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(r*.42,-r*.45,0,-r);g.quadraticCurveTo(-r*.42,-r*.45,0,0);g.fill()}g.beginPath();g.arc(0,0,r*.17,0,TAU);g.fill()}
 else if(k==='dia'){g.beginPath();g.moveTo(0,-r*.62);g.lineTo(r,0);g.lineTo(0,r*.62);g.lineTo(-r,0);g.closePath();g.stroke();g.beginPath();g.arc(0,0,r*.24,0,TAU);g.fill();for(const s of[-1,1]){g.beginPath();g.arc(s*r*.55,0,r*.09,0,TAU);g.fill()}}
 else if(k==='shield'){g.beginPath();g.moveTo(-r*.7,-r*.8);g.lineTo(r*.7,-r*.8);g.lineTo(r*.7,0);g.quadraticCurveTo(r*.6,r*.75,0,r);g.quadraticCurveTo(-r*.6,r*.75,-r*.7,0);g.closePath();g.stroke();g.fillRect(-r*.42,-r*.45,r*.84,r*.13);g.fillRect(-r*.42,-r*.14,r*.84,r*.13);g.fillRect(-r*.3,r*.17,r*.6,r*.13)}
 else if(k==='crest'){for(let i=0;i<16;i++){const a=i/16*TAU;g.save();g.translate(Math.cos(a)*r*.8,Math.sin(a)*r*.8);g.rotate(a+.5);g.beginPath();g.ellipse(0,0,r*.09,r*.24,0,0,TAU);g.fill();g.restore()}g.beginPath();g.arc(0,0,r*.28,0,TAU);g.stroke()}
 g.restore()};
// Cuero envejecido + oro gastado: devuelve mapa de color y mapa de rugosidad/metal
const leather=(W,H,base,seed,gold,panels=[],shape=true,wear=.8,extra)=>{const r=rng(seed),[c,g]=mk(W,H),ox=r()*200,oy=r()*200;
 g.fillStyle=base;g.fillRect(0,0,W,H);
 g.globalCompositeOperation='multiply';g.globalAlpha=.62;for(let y=-oy;y<H;y+=420)for(let x=-ox;x<W;x+=420)g.drawImage(mott,x,y,421,421);
 g.globalCompositeOperation='overlay';g.globalAlpha=.55;for(let y=-ox;y<H;y+=900)for(let x=-oy*2;x<W;x+=900)g.drawImage(mott,x,y,901,901);
 g.globalAlpha=1;g.globalCompositeOperation='source-over';
 for(const[p,x,y,w,h]of panels){g.fillStyle=p;g.globalAlpha=.93;g.fillRect(x,y,w,h);g.globalAlpha=1}
 if(extra)extra(g);
 for(let i=0;i<W*H/900;i++){const e=r()<.55,y=e?(r()<.5?r()*r()*H*.07:H-r()*r()*H*.07):r()*H,x=r()*W;g.strokeStyle=r()<.6?`rgba(214,160,104,${.05+r()*.16})`:`rgba(10,4,2,${.1+r()*.25})`;g.lineWidth=.6+r()*1.6;g.beginPath();g.moveTo(x,y);g.lineTo(x+(r()-.5)*9,y+(r()-.5)*26);g.stroke()}
 const[o,m]=mk(W/2,H/2);m.fillStyle='rgb(0,150,0)';m.fillRect(0,0,W/2,H/2);
 if(gold){const[k,q]=mk(W,H);q.fillStyle=q.strokeStyle=GOLD;gold(q);q.globalCompositeOperation='destination-out';q.globalAlpha=wear;q.drawImage(holes,-ox,-oy,W+ox+60,Math.max(W,H)+oy+60);
  g.shadowColor='#000c';g.shadowOffsetY=-1.5;g.shadowBlur=1;g.drawImage(k,0,0);g.shadowColor='#0000';
  q.globalCompositeOperation='source-in';q.globalAlpha=1;q.fillStyle='rgb(0,78,235)';q.fillRect(0,0,W,H);m.drawImage(k,0,0,W/2,H/2)}
 if(shape){const e=g.createLinearGradient(0,0,W,0);e.addColorStop(0,'#000c');e.addColorStop(.13,'#0000');e.addColorStop(.87,'#0000');e.addColorStop(1,'#000c');g.fillStyle=e;g.fillRect(0,0,W,H)}
 return[c,o]};
const tx=(c,srgb)=>{const t=new T.CanvasTexture(c);if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t},
skin=([c,o])=>{const orm=tx(o);return new T.MeshStandardMaterial({map:tx(c,1),roughnessMap:orm,metalnessMap:orm,roughness:1,metalness:1,normalMap:tex.ln,normalScale:new T.Vector2(.5,.5),envMapIntensity:.8})};
const fit=(g,s,len,wid)=>{const f=n=>g.font=`700 ${n}px "Cormorant Garamond",Georgia,serif`,W=t=>g.measureText(t).width;let n=wid*.62;
 for(;n>wid*.42;n-=2){f(n);if(W(s)<=len)return[[s],n]}
 const w=s.split(/(?<=[\s_\-.])/);for(n=wid*.4;n>=wid*.27;n-=2){f(n);for(let i=1;i<w.length;i++){const a=w.slice(0,i).join('').trim(),b=w.slice(i).join('').trim();if(W(a)<=len&&W(b)<=len)return[[a,b],n]}}
 for(n=wid*.42;n>=wid*.26;n-=2){f(n);if(W(s)<=len)return[[s],n]}
 n=wid*.3;f(n);while(s.length>2&&W(s+'…')>len)s=s.slice(0,-1);return[[s.trim()+'…'],n]};
const NB=[.085,.2,.735,.93];
const titled=(b,w,h,pic)=>{const W=w*S,H=h*S,k=LOOK[b.look]||LOOK.txt,y=v=>H*(1-v);
 return skin(leather(W,H,k[0],hash(b.id),g=>{g.fillStyle=g.strokeStyle='#f6d489';g.lineWidth=3;for(const v of NB)for(const d of[-15,15])g.fillRect(0,y(v)+d-1.5,W,3);
  const a=y(.715),z=y(.215),t=y(.915),m=(t+y(.75))/2,ph=y(.75)-t;
  if(pic){g.lineWidth=5;g.strokeRect(W*.13,t+4,W*.74,ph-8)}else if(b.icon){const q=Math.min(W*.68,ph*.92);g.save();g.translate(W/2-q/2,m-q/2);g.scale(q/24,q/24);g.lineWidth=2.3;g.lineCap=g.lineJoin='round';for(const d of ICONS.path(b.icon).split('|'))g.stroke(new Path2D(d));g.restore();g.lineWidth=3}
  g.lineWidth=3;g.strokeRect(W*.13,a+6,W*.74,z-a-12);g.lineWidth=1.5;g.strokeRect(W*.13+6,a+12,W*.74-12,z-a-24);
  g.save();g.translate(W/2,(a+z)/2);g.rotate(-Math.PI/2);g.textAlign='center';g.textBaseline='middle';const[l,n]=fit(g,b.name,z-a-40,W*.92);l.forEach((s,i)=>g.fillText(s,0,(i-(l.length-1)/2)*n*.92+n*.04));g.restore();
  g.textAlign='center';g.textBaseline='middle';g.font=`700 ${Math.min(46,W*.29)}px "Alegreya Sans",sans-serif`;g.fillText(b.tag,W/2,(y(.2)+y(.085))/2+2);orn(g,'dia',W/2,y(.966),W*.17)},
  [[k[1],W*.09,y(.715),W*.82,y(.215)-y(.715)],[k[1],W*.09,y(.915),W*.82,y(.75)-y(.915)]],true,.12,pic&&(g=>{const x=W*.15,Y=y(.915)+7,bw=W*.7,bh=y(.75)-y(.915)-14,s=Math.max(bw/pic.width,bh/pic.height),sw=bw/s,sh=bh/s;g.drawImage(pic,(pic.width-sw)/2,(pic.height-sh)/2,sw,sh,x,Y,bw,bh)})))};
const filler=(f,seed)=>{const W=f.w*S,H=f.h*S,y=v=>H*(1-v);const cells=f.n.length?[0,...f.n,1]:[];const pan=[];
 if(cells.length>4)f.l.forEach((c,i)=>{const a=cells.length-2-1-i*2;if(a>0)pan.push([c,W*.06,y(cells[a+1])+12,W*.88,y(cells[a])-y(cells[a+1])-24])});else if(f.l[0])pan.push([f.l[0],W*.1,y(.86),W*.8,H*.14]);
 return skin(leather(W,H,f.b,seed,g=>{g.globalAlpha=.35+f.g*.65;
  for(const v of f.n)for(const d of[-17,17])g.fillRect(0,y(v)+d-1.6,W,3.2);
  if(cells.length>3)for(let i=0;i<cells.length-1;i++){const m=(y(cells[i])+y(cells[i+1]))/2,sz=y(cells[i])-y(cells[i+1]);if(pan.some(p=>m>p[2]&&m<p[2]+p[4])){for(let q=0;q<3;q++)g.fillRect(W*(.22+q%2*.08),m-16+q*14,W*(.56-q%2*.16),4)}else orn(g,f.o,W/2,m,Math.min(W*.3,sz*.36))}
  else if(f.o){for(const v of[.03,.05,.17,.62,.8,.95,.97])g.fillRect(W*.06,y(v),W*.88,3);orn(g,f.o,W/2,y(.71),W*.27);for(let q=0;q<3;q++)g.fillRect(W*(.2+q%2*.1),y(.9)+q*15,W*(.6-q%2*.2),4);for(let q=0;q<2;q++)g.fillRect(W*(.25+q*.08),y(.46)+q*14,W*(.5-q*.16),3)}
  else for(let q=0;q<2;q++)g.fillRect(W*.24,y(.8)+q*14,W*.52,3)},pan))};
const coverMat=(b,h,d,img)=>{const W=d*S,H=h*S,k=LOOK[b.look]||LOOK.txt;const L=leather(W,H,k[0],hash(b.id)+1,g=>{g.lineWidth=5;g.strokeRect(24,24,W-48,H-48);g.lineWidth=2;g.strokeRect(36,36,W-72,H-72);
  if(!img){g.textAlign='center';g.textBaseline='middle';const[l,n]=fit(g,b.name,W-110,120);l.forEach((s,i)=>g.fillText(s,W/2,H*.3+i*n));orn(g,'crest',W/2,H*.64,W*.17)}
  for(const[x,y]of[[62,62],[W-62,62],[62,H-62],[W-62,H-62]])orn(g,'leaf',x,y,20)},[],false,.4);
 if(img){const g=L[0].getContext('2d'),bw=W-150,bh=H-190,s=Math.max(bw/img.width,bh/img.height),sw=bw/s,sh=bh/s;g.fillStyle='#e9dcc0';g.fillRect(67,87,W-134,H-174);g.drawImage(img,(img.width-sw)/2,(img.height-sh)/2,sw,sh,75,95,bw,bh)}
 return skin(L)};
const spine=(w,h,bands)=>{const nu=14,nv=bands.length?92:30,p=[],uv=[],ix=[],B=Math.min(.17,w*.3),A=1.32;
 for(let j=0;j<=nv;j++){const v=j/nv,e=Math.min(v,1-v)*h,c=e<.07?(1-e/.07)**2*.05:0;let r=0;for(const b of bands)r+=.036*Math.exp(-(((v-b)*h/.034)**2));
  for(let i=0;i<=nu;i++){const t=-1+2*i/nu,a=t*A;p.push(Math.sin(a)/Math.sin(A)*w/2,v*h,(Math.cos(a)-Math.cos(A))/(1-Math.cos(A))*(B-c)+r*Math.cos(a));uv.push(i/nu,v)}}
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+nu+1;ix.push(a,a+1,b,b,a+1,b+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
 return g};
const capG=(w,h)=>{const s=new T.Shape(),B=Math.min(.17,w*.3)-.04;s.moveTo(-w/2,0);s.quadraticCurveTo(-w/2,B,0,B);s.quadraticCurveTo(w/2,B,w/2,0);const g=new T.ShapeGeometry(s,6);g.rotateX(Math.PI/2);g.scale(1,1,1);return g};
const box=(w,h,d,m,x=0,y=0,z=0)=>{const b=new T.Mesh(M.box,m);b.scale.set(w,h,d);b.position.set(x,y,z);b.castShadow=b.receiveShadow=true;return b};
const geo={};
const book=(w,h,mat,leatherM,bands,key)=>{const G=new T.Group(),d=1.62,k=key||Math.random();const sg=geo[k]||(geo[k]=[spine(w,h,bands),capG(w,h)]);
 const s=new T.Mesh(sg[0],mat);s.castShadow=s.receiveShadow=true;const c=new T.Mesh(sg[1],leatherM);c.material.side=T.DoubleSide;c.position.y=h-.012;
 const L=box(.04,h,d,leatherM,-w/2+.02,h/2,-d/2),Q=box(.04,h,d,leatherM,w/2-.02,h/2,-d/2),P=box(w-.07,h-.1,d-.07,M.page,0,h/2,-d/2+.02);
 G.add(s,c,L,Q,P);G.userData={d,Q,P};return G};
const plain=c=>M['p'+c]||(M['p'+c]=new T.MeshStandardMaterial({color:new T.Color(c).multiplyScalar(.75),roughness:.62,normalMap:tex.ln,normalScale:new T.Vector2(.45,.45),envMapIntensity:.6}));
const drop=o=>{o.traverse(m=>{if(m.isMesh&&m.material.userData.own){for(const k of['map','roughnessMap'])m.material[k]?.dispose();m.material.dispose()}})};
const own=m=>{m.userData.own=1;return m};
const drawer=(f,W0,H0,n)=>{const K=H0/DH,w=W0/K,G=new T.Group(),h=DH-.14,z=.3,big=K>1.45,S=big?620:300;G.scale.setScalar(K);G.userData.k=K;
 G.add(box(w-.08,h,.14,M.front,0,h/2,z-.07));const rim=.07;
 for(const[a,b,x,y]of[[w-.22,rim,0,h-.13],[w-.22,rim,0,.13],[rim,h-.2,-w/2+.15,h/2],[rim,h-.2,w/2-.15,h/2]])G.add(box(a,b,.05,M.wood2,x,y,z+.015));
 const lw=Math.min(w-.6,big?1.9:1.62),lh=big?.6:.46,W=lw*S,H=lh*S,[c,g]=mk(W,H);g.fillStyle='#e6d6b2';g.fillRect(0,0,W,H);g.globalCompositeOperation='multiply';g.globalAlpha=.3;g.drawImage(mott,0,0,W*1.4,W*1.4);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.fillStyle='#2a1509';g.textAlign='center';g.textBaseline='middle';
 let s=big?170:96,t=f.n;do{g.font=`700 ${s-=3}px "Cormorant Garamond",Georgia,serif`}while(s>(big?90:48)&&g.measureText(t).width>W-50);while(t.length>2&&g.measureText(t+(t===f.n?'':'…')).width>W-40)t=t.slice(0,-1);g.fillText(t===f.n?t:t.trim()+'…',W/2,H*(big?.4:.53));if(big&&f.info){g.font='400 62px "Alegreya Sans",sans-serif';g.fillText(f.info,W/2,H*.76)}
 const lab=new T.Mesh(M.plane,own(new T.MeshStandardMaterial({map:tx(c,1),roughness:.9,envMapIntensity:.3})));lab.scale.set(lw,lh,1);lab.position.set(0,h*.66,z+.012);lab.receiveShadow=true;G.add(lab);
 for(const[a,b,x,y]of[[lw+.12,.06,0,lh/2+.02],[lw+.12,.06,0,-lh/2-.02],[.06,lh+.08,-lw/2-.02,0],[.06,lh+.08,lw/2+.02,0]])G.add(box(a,b,.05,M.brass,x,h*.66+y,z+.025));
 for(const kx of w>3?[-w*.3,w*.3]:[0]){const kn=new T.Mesh(M.knob,M.brass);kn.position.set(kx,h*(w>3?.5:.24),z);kn.castShadow=true;G.add(kn)}
 for(const x of[-1,1])G.add(box(.06,h*.72,1.9,M.wood2,x*(w/2-.12),h*.38,z-1.05));G.add(box(w-.24,.05,1.9,M.wood2,0,.05,z-1.05));
 const r=rng(hash(f.id));for(let i=0;i<Math.min(n,14);i++){const m=box(w-.36,h*(.6+r()*.14),.045,i%3?M.page:M.manila,(r()-.5)*.05,h*.36,z-.3-i*.115);m.rotation.x=-.12-r()*.06;G.add(m)}
 return G};
const layout=()=>{const asp=cv.clientWidth/cv.clientHeight,tall=asp<.8,N=data.files.length,nd=Math.min(12,data.folders.length),GAP=.03,
 // tamaño del libro según lo que pesa el archivo, comparado con los demás de su carpeta (0 = el más ligero, 1 = el más pesado)
 lg=b=>Math.log10(2e3+(b.size||0)),Q=data.files.map(lg),lo=Math.min(...Q),hi=Math.max(...Q),span=Math.max(1.3,hi-lo),big=b=>Math.max(0,Math.min(1,.5+(lg(b)-(lo+hi)/2)/span)),wOf=b=>.6+big(b)*.38,hOf=b=>1.62+big(b)*1;
 // Solo cajones: grandes, ocupan la pantalla. Con archivos: un libro por archivo, tan grandes como quepan
 const only=!N&&nd>0&&!data.demo,cols=!nd?1:only?(tall?(nd<4?1:nd<9?2:3):Math.min(nd,nd<5?2:nd<10?3:4)):Math.min(nd,tall?3:6),dr=Math.ceil(nd/cols);
 let br=0,dh=DH,top=1.2,dz=0,rowsOf=null,cap=0;
 const plan=(vw,part)=>{const vh=vw/asp,t=vh*(tall?.105:.13),h=nd?Math.min(vw/cols*.62,vw*(tall?.27:.15)):0,z=nd?dr*h+.36:.12,n=Math.max(1,Math.floor((vh-t-z+.35)/PITCH)),L=vw-.3,R=[[]];let x=0;for(const b of part){const w=wOf(b)+GAP;if(x+w>L){R.push([]);x=0}R[R.length-1].push(b);x+=w}return{vw,vh,t,h,z,n,L,R,ok:R.length<=n&&vh-t-z>=PITCH*n-.4,cap:Math.floor(n*Math.floor(L/1.02))}};
 let P;if(only){VW=tall?7:7*Math.min(2.2,asp*1.25);VH=VW/asp;top=VH*(tall?.1:.12);const free=VH-top-.5;dh=Math.min(free/dr-.12,(VW-.5)/cols*(nd===1?.86:cols===1?.56:.6))}
 else{const c=tall?[4.4,5,5.8,6.6,7.4,8.4,9.4]:[7,8.5,10,12,14,16.5,19];if(data.demo){P=plan(tall?7.4:12,[])}else for(const w of c){P=plan(w,data.files);if(P.ok&&P.n>0)break}
  cap=Math.max(1,P.cap);if(!P.ok||P.R.length>P.n){P=plan(c[c.length-1],[]);cap=Math.max(1,P.cap)}else cap=Math.max(cap,N);VW=P.vw;VH=P.vh;top=P.t;dh=P.h;dz=P.z;br=P.n}
 cam.aspect=asp;cam.fov=36;D=VH/2/Math.tan(18*Math.PI/180);cam.far=D+20;cam.near=1;cam.updateProjectionMatrix();cam.userData.y=VH/2-.12;
 if(world){scene.remove(world);drop(world)}world=new T.Group();scene.add(world);items=[];drawers=[];act=null;opened=null;held=over=null;fresh=true;
 const WW=VW+6,ledge=y=>{world.add(box(WW,BOARD,2.6,M.wood,0,y-BOARD/2,-.95));const n=new T.Mesh(M.nose,M.wood);n.scale.set(1,WW,1);n.rotation.z=Math.PI/2;n.position.set(0,y-BOARD/2,.35);n.castShadow=n.receiveShadow=true;world.add(n)};
 const pages=Math.max(1,only||!N?1:Math.ceil(N/cap));data.page=Math.min(data.page,pages-1);
 const put=(f,x,y,w,h,row)=>{const G=drawer(f,w,h,(f.count||0)+(f.subs||0));G.position.set(x,y,0);world.add(G);const k=h/DH;drawers.push({kind:'drawer',f,G,x0:x-w/2,x1:x+w/2,y0:y,y1:y+h,x,y,h:h-.14*k,p:0,v:0,row})};
 if(only){world.add(box(WW,VH+8,.2,M.panel,0,VH/2,-.12));const g=.12,H=dr*(dh+g),y1=(VH-top)/2+H/2,cw=Math.min((VW-.5)/cols,dh*2.6);ledge(y1+.32);ledge(y1-H-.02);
  for(let i=0;i<nd;i++){const q=i%cols,rw=Math.floor(i/cols),inRow=Math.min(cols,nd-rw*cols);put(data.folders[i],(q-(inRow-1)/2)*cw,y1-(rw+1)*(dh+g)+g+.02,cw-.08,dh,rw)}}
 else{const back=new T.Mesh(M.plane,M.back);back.scale.set(WW,VH+6,1);back.position.set(0,VH/2,-2.15);back.receiveShadow=true;world.add(back);
  const pt=(VH-top-dz)/br>PITCH+.5?PITCH+Math.min(.5,((VH-top-dz)/br-PITCH)*.6):PITCH;state.pitch=pt;
  for(let i=0;i<=br;i++){const y=dz+i*pt;ledge(y);if(i){const k=new T.Mesh(M.plane,M.dark||(M.dark=new T.MeshBasicMaterial({color:'#020100'})));k.scale.set(WW,1,1);k.position.set(0,y-.7,-2.1);world.add(k)}}
  if(nd){const uw=VW-.1,cw=uw/cols;world.add(box(WW,dz,.1,M.panel,0,dz/2-.2,.02));for(let i=0;i<nd;i++){const rw=Math.floor(i/cols);put(data.folders[i],-uw/2+cw*(i%cols+.5),dz-BOARD-(rw+1)*dh-.08,cw-.06,dh-.04,br+rw)}}
  const X0=-VW/2+.15,L=VW-.3,r=rng(hash(data.open)+data.page*77+5),rowY=i=>dz+(br-1-i)*pt;
  const set=(b,x,row,w,h,G)=>{const it={kind:b?'book':'free',b,G,w,h,x0:x,x1:x+w,y:rowY(row),row,z:-.04-r()*.05,tw:(r()-.5)*.025,p:0,v:0,o:0,lean:0,in:calm?0:.9+r()*.5};world.add(G);items.push(it);if(b&&b.mini&&b.img)pic(b.id,b.img);return it};
  if(data.demo)for(let row=0;row<br;row++){let x=X0,run=0,st=0;while(1){if(!run){st=Math.floor(r()*FILL.length);run=2+Math.floor(r()*6)}const w=FILL[st].w;if(x+w>-X0)break;run--;set(null,x,row,w,FILL[st].h,book(w,FILL[st].h,looks[st][run%looks[st].length],plain(FILL[st].b),FILL[st].n,'f'+st));x+=w+.012}}
  else{const F=data.files.slice(data.page*cap,(data.page+1)*cap);let row=0,x=0,last=null;const lean=()=>{if(last&&L-x>.55&&items.filter(i=>i.row===last.row).length>1){const a=.12;last.lean=a;last.x0+=last.h*Math.sin(a)+.02;last.x1=last.x0+last.w}};
   for(const b of F){const w=wOf(b),h=hOf(b);if(x+w>L){lean();row++;x=0}last=set(b,X0+x,row,w,h,book(w,h,own(titled(b,w,h)),plain((LOOK[b.look]||LOOK.txt)[0]),NB));x+=w+GAP}lean()}}
 for(const it of items){it.x=(it.x0+it.x1)/2}
 sun.position.set(VW*.3,VH*.5+D*.62,D*.8);sun.target.position.set(0,VH*.46,-.6);sun.angle=Math.atan(Math.max(VW,VH)*.62/D/1.0)+.06;sun.shadow.camera.near=D*.45;sun.shadow.camera.far=D*1.7;sun.shadow.camera.updateProjectionMatrix();sun.shadow.map?.dispose();sun.shadow.map=null;
 Object.assign(state,{pages,page:data.page});cb.pages?.(pages,data.page);wake()};
const state={};
const pic=(id,url)=>{const i=new Image();i.onload=()=>{const it=items.find(k=>k.b?.id===id);if(!it)return;const m=it.G.children[0],o=m.material;m.material=own(titled(it.b,it.w,it.h,i));for(const k of['map','roughnessMap'])o[k]?.dispose();o.dispose();it.b.img=url;it.b.mini=true;wake()};i.src=url};
// arrastrar: mantener pulsado un libro y llevarlo a un cajón
let held=null,over=null,hp=null,lite=false,fresh=true,slow=0,seen=0;
const at=(cx,cy,z)=>{const r=cv.getBoundingClientRect(),v=new T.Vector3((cx-r.left)/r.width*2-1,1-(cy-r.top)/r.height*2,.5).unproject(cam).sub(cam.position),k=(z-cam.position.z)/v.z;return new T.Vector3(cam.position.x+v.x*k,cam.position.y+v.y*k,z)},
drag=e=>{hp=at(e.clientX,e.clientY,3.4);const q=at(e.clientX,e.clientY,.2),d=drawers.find(d=>!d.f.act&&q.x>=d.x0&&q.x<d.x1&&q.y>=d.y0&&q.y<d.y1);over=d||(data.open&&e.clientY<84?'out':null);cb.drag?.(held,over,e.clientX,e.clientY);wake()};
const all=()=>items.concat(drawers);
const place=dt=>{let busy=false;const A=act;
 for(const it of all()){let t=0;if(it.kind==='drawer'){t=it===A?.45:0;if(it.f&&it.f.id===data.open)t=1;if(it===opened)t=1;if(it===over)t=.75}
  else if(A&&A.kind!=='drawer'&&A.row===it.row){const k=Math.abs(items.indexOf(it)-items.indexOf(A));t=[1,.4,.13][k]||0}
  if(calm)it.p=t;else{it.v+=((t-it.p)*210-it.v*21)*dt;it.p+=it.v*dt}
  if(it.in>0){it.in=Math.max(0,it.in-dt*2.6);busy=true}
  const ot=it===opened&&it.kind!=='drawer'?1:0;if((it.o||0)!==ot){const s=calm?1:dt/.6;it.o=ot?Math.min(1,it.o+s):Math.max(0,it.o-s*1.3);busy=true}
  if(Math.abs(t-it.p)>.002||Math.abs(it.v)>.01)busy=true;
  const G=it.G,p=it.p;
  if(it.kind==='drawer'){G.position.z=p*Math.min(1.9,1.2*G.userData.k);continue}
  if(it===held&&hp){const g=new T.Vector3(hp.x,hp.y-it.h*.55,hp.z);G.position.lerp(g,calm?1:Math.min(1,dt*16));G.rotation.set(.12,-.3,.05);G.userData.P.visible=true;it.rel=1;it.from=G.position.clone();if(G.position.distanceTo(g)>.01)busy=true;continue}
  const e=it.o*it.o*(3-2*it.o),inn=Math.min(1,it.in);
  const px=it.lean?it.x0+it.w/2*Math.cos(it.lean):it.x,py=it.y+(it.lean?Math.sin(it.lean)*it.w/2:0),pz=it.z+p*1.35-inn*inn*1.1;
  const tz=D*.42,ty=cam.userData.y-it.h/2+VH*.03;
  G.position.set(px+(.35-px)*e,py+(ty-py)*e,pz+(tz-pz)*e);if(it.rel>0){it.rel=calm?0:Math.max(0,it.rel-dt*3.2);G.position.lerp(it.from,it.rel*it.rel*(3-2*it.rel));busy=true}G.rotation.set(p*.15*(1-e),(it.tw*(1-Math.min(1,p)))*(1-e)-1.12*e,it.lean*(1-Math.min(1,p*.7))*(1-e));
  G.userData.P.visible=p>.02||e>0||it.lean>0}
 if(Math.abs(swayT-sway)>.004&&!calm){sway+=(swayT-sway)*Math.min(1,dt*5);busy=true}
 cam.position.set(sway,cam.userData.y,D);cam.lookAt(sway*.25,cam.userData.y,0);
 const gi=A?2.6:0;glow.intensity+=(gi-glow.intensity)*Math.min(1,dt*9);if(A){glow.position.lerp(new T.Vector3(A.x,A.y+A.h*.62,3.4),calm?1:Math.min(1,dt*12))}if(Math.abs(gi-glow.intensity)>.03)busy=true;
 return busy};
const plateAt=()=>{if(held)return;if(!act){cb.hover(null);return}const it=act,v=new T.Vector3(it.x,it.y+it.h,it.kind==='drawer'?1.2:1.7).project(cam);cb.hover(it,(v.x+1)/2*cv.clientWidth,(1-v.y)/2*cv.clientHeight)};
const tick=t=>{raf=0;const dt=Math.min(.034,(t-last)/1000||.016);last=t;const b=place(dt);R.shadowMap.needsUpdate=!lite||!b||fresh;fresh=false;if(dt>=.034){slow++}seen++;if(seen>=60){if(!lite&&slow>45)cb.slow?.();seen=slow=0}R.render(scene,cam);if(act)plateAt();if(b)raf=requestAnimationFrame(tick);else last=0};
const wake=()=>{if(!raf&&R){last=performance.now();raf=requestAnimationFrame(tick)}};
const pick=(cx,cy)=>{const r=cv.getBoundingClientRect(),v=new T.Vector3((cx-r.left)/r.width*2-1,1-(cy-r.top)/r.height*2,.5).unproject(cam).sub(cam.position);const k=(.15-cam.position.z)/v.z,x=cam.position.x+v.x*k,y=cam.position.y+v.y*k;swayT=Math.max(-.9,Math.min(.9,x*.16));
 const d=drawers.find(d=>x>=d.x0&&x<d.x1&&y>=d.y0&&y<d.y1);if(d)return d;let best=null,bd=9;for(const i of items)if(y>=i.y-BOARD&&y<i.y+(state.pitch||PITCH)-BOARD){const q=x<i.x0?i.x0-x:x>i.x1?x-i.x1:0;if(q<bd){bd=q;best=i}}return bd<.3?best:null};
const focus=(it,quiet)=>{if(it===act)return;act=it;if(it&&!quiet)try{navigator.vibrate?.(7)}catch{}if(!it)cb.hover(null);wake()};
const events=()=>{let dn=null,mv=false,lp;
 cv.addEventListener('pointerdown',e=>{if(opened)return;dn={x:e.clientX,y:e.clientY};mv=false;try{cv.setPointerCapture(e.pointerId)}catch{}focus(pick(e.clientX,e.clientY),true);clearTimeout(lp);const it=act;if(it?.b&&cb.drop&&cb.canDrag?.()!==false)lp=setTimeout(()=>{if(dn&&!mv&&act===it&&!opened){held=it;try{navigator.vibrate?.(25)}catch{}drag(e)}},e.pointerType==='mouse'?260:430)});
 cv.addEventListener('pointermove',e=>{if(held){drag(e);return}if(opened||(!dn&&e.pointerType==='touch'))return;if(dn&&Math.hypot(e.clientX-dn.x,e.clientY-dn.y)>9){mv=true;clearTimeout(lp)}focus(pick(e.clientX,e.clientY),!dn);wake()});
 const end=()=>{const h=held,o=over;held=over=null;dn=null;focus(null);cb.drop(h,o);wake()};
 cv.addEventListener('contextmenu',e=>e.preventDefault());
 cv.addEventListener('pointerup',()=>{clearTimeout(lp);if(held)return end();if(dn&&!mv&&act)cb.tap(act);dn=null});cv.addEventListener('pointercancel',()=>{clearTimeout(lp);dn=null;if(held){over=null;end()}});
 cv.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&!dn&&!opened)focus(null)});
 cv.addEventListener('keydown',e=>{const k=e.key,o=[...items,...drawers];if(k==='Enter'||k===' '){if(act){e.preventDefault();cb.tap(act)}return}if(k==='Escape'){focus(null);return}
  let n=null;if(!act&&k.startsWith('Arrow'))n=o.find(i=>i.b)||drawers[0];else if(k==='ArrowRight')n=o[o.indexOf(act)+1];else if(k==='ArrowLeft')n=o[o.indexOf(act)-1];else if(k==='ArrowUp'||k==='ArrowDown'){const w=act.row+(k==='ArrowUp'?-1:1);n=o.filter(i=>i.row===w).sort((a,b)=>Math.abs(a.x-act.x)-Math.abs(b.x-act.x))[0]}
  if(n){e.preventDefault();focus(n)}})};
const start=async(canvas,c)=>{cv=canvas;cb=c;calm=matchMedia('(prefers-reduced-motion:reduce)').matches;if(!T)throw Error('sin 3D');
 R=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});R.setPixelRatio(lite?1:Math.min(2,devicePixelRatio||1));R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1;
 const img=u=>new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=j;i.src=u});
 const[ln,mo,wo,wn]=await Promise.all(['leather-n.jpg','mottle.jpg','wood.jpg','wood-n.jpg'].map(img).concat([Promise.race([Promise.all([document.fonts.load('700 40px "Cormorant Garamond"','Añ'),document.fonts.load('700 40px "Alegreya Sans"','Añ')]).catch(()=>{}),new Promise(r=>setTimeout(r,3500))])]));
 mott=mo;{const[c,g]=mk(512,512);g.drawImage(mo,0,0,512,512);const d=g.getImageData(0,0,512,512);for(let i=0;i<d.data.length;i+=4){const v=d.data[i];d.data[i+3]=v<92?Math.min(255,(92-v)*5):v>236?90:18}g.putImageData(d,0,0);holes=c}
 const map=(i,srgb,x,y)=>{const t=new T.Texture(i);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(x,y);t.anisotropy=8;if(srgb)t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t};
 tex.ln=map(ln,0,.5,2.1);
 const wood=(x,y,col,rot)=>{const a=map(wo,1,x,y),b=map(wn,0,x,y);if(rot)for(const t of[a,b])t.rotation=Math.PI/2;return new T.MeshStandardMaterial({map:a,normalMap:b,color:col,roughness:.48,normalScale:new T.Vector2(.22,.22),envMapIntensity:.55})};
 M={box:new T.BoxGeometry(1,1,1),plane:new T.PlaneGeometry(1,1),nose:new T.CylinderGeometry(BOARD/2,BOARD/2,1,14,1),page:new T.MeshStandardMaterial({color:'#d8c49a',roughness:.95,envMapIntensity:.3}),manila:new T.MeshStandardMaterial({color:'#b98f4e',roughness:.9,envMapIntensity:.3}),brass:new T.MeshStandardMaterial({color:'#c9973f',metalness:1,roughness:.3,envMapIntensity:1.5}),
  wood:wood(1.6,.5,'#a89880'),front:wood(.45,.42,'#94836e'),wood2:wood(.4,.06,'#7d6c58'),panel:wood(1.1,1.5,'#40372e'),back:wood(2,2,'#0b0705',1)};
 M.wood.map.wrapS=T.MirroredRepeatWrapping;
 {const pts=[[0,.19],[.06,.185],[.105,.15],[.11,.11],[.07,.07],[.05,.04],[.06,.015],[.1,0]].reverse().map(a=>new T.Vector2(a[0]*1.25,a[1]*1.25));M.knob=new T.LatheGeometry(pts,24);M.knob.rotateX(Math.PI/2)}
 M.panel.normalScale.set(.08,.08);M.panel.roughness=.7;scene=new T.Scene();scene.background=new T.Color('#060302');cam=new T.PerspectiveCamera();
 {const e=new T.Scene();e.background=new T.Color('#0a0503');const q=(w,h,x,y,z,c,i)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);e.add(m)};q(5,3,3,6,5,'#ffd59a',11);q(2,6,-7,1,4,'#ff9d4d',2.6);q(9,2,0,-5,6,'#5a2a12',1.6);q(1.2,5,6,0,7,'#ffe6c0',4);const g=new T.PMREMGenerator(R);env=g.fromScene(e,.03).texture;scene.environment=env}
 scene.add(new T.HemisphereLight('#ffdcae','#1a0c06',.38));
 sun=new T.SpotLight('#ffdcb4',6.6,0,.6,.75,0);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.012;sun.shadow.radius=3;scene.add(sun,sun.target);
 glow=new T.PointLight('#ffbf73',0,7,1.2);scene.add(glow);
 looks=FILL.map((f,i)=>[1,2].map(k=>filler(f,i*31+k)));
 events();let rs;new ResizeObserver(()=>{clearTimeout(rs);rs=setTimeout(size,60)}).observe(cv);size();
 cv.addEventListener('webglcontextlost',e=>{e.preventDefault();cb.fail?.()})};
const size=()=>{const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h||(state.w===w&&state.h===h))return;state.w=w;state.h=h;R.setSize(w,h,false);layout()};
return{pic,lite(v){lite=v;fresh=true;if(R){R.setPixelRatio(v?1:Math.min(2,devicePixelRatio||1));if(state.w)R.setSize(state.w,state.h,false);wake()}},holding:()=>!!held,start,set(d){Object.assign(data,d);if(R&&state.w)layout()},focus,wake,
 open(it){opened=it;act=it;cb.hover(null);if(it.b){const u=it.G.userData,go=i=>{if(u.cov)return;const m=own(coverMat(it.b,it.h,u.d,i));u.cov=m;const f=new T.Mesh(M.plane,m);f.scale.set(u.d,it.h,1);f.rotation.y=Math.PI/2;f.position.set(it.w/2+.003,it.h/2,-u.d/2);it.G.add(f);wake()};if(it.b.img){const i=new Image();i.onload=()=>go(i);i.onerror=()=>go();i.src=it.b.img;setTimeout(go,900)}else go()}wake();return new Promise(r=>setTimeout(r,calm?0:640))},
 close(){opened=null;focus(null);wake()},find:id=>items.find(i=>i.b?.id===id),drawer:id=>drawers.find(d=>(d.f?.id||'')===id),get items(){return items},get drawers(){return drawers},xy(it){const v=new T.Vector3(it.x,it.y+it.h*.5,.15).project(cam);return[(v.x+1)/2*cv.clientWidth,(1-v.y)/2*cv.clientHeight]}}
})();
