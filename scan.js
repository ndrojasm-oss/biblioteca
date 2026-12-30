// Escanear papeles: esquinas ajustables, enderezado, limpieza y PDF. Todo se hace en el dispositivo
window.Scan=(()=>{
const solve=(p,W,H)=>{ // homografía: rectángulo W×H -> cuadrilátero p
 const[a,b,c,d]=p,dx1=b.x-c.x,dx2=d.x-c.x,sx=a.x-b.x+c.x-d.x,dy1=b.y-c.y,dy2=d.y-c.y,sy=a.y-b.y+c.y-d.y,z=dx1*dy2-dx2*dy1,g=(sx*dy2-dx2*sy)/z,h=(dx1*sy-sx*dy1)/z;
 return(u,v)=>{u/=W;v/=H;const w=g*u+h*v+1;return[((b.x-a.x+g*b.x)*u+(d.x-a.x+h*d.x)*v+a.x)/w,((b.y-a.y+g*b.y)*u+(d.y-a.y+h*d.y)*v+a.y)/w]}};
const L=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const warp=(src,p,mode)=>{let W=Math.max(L(p[0],p[1]),L(p[3],p[2])),H=Math.max(L(p[0],p[3]),L(p[1],p[2]));const k=Math.min(1,1900/Math.max(W,H));W=Math.max(8,Math.round(W*k));H=Math.max(8,Math.round(H*k));
 const w=src.width,h=src.height,S=src.getContext('2d').getImageData(0,0,w,h).data,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true}),o=g.createImageData(W,H),D=o.data,f=solve(p,W,H);
 for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i+=4){const[X,Y]=f(x+.5,y+.5),x0=Math.max(0,Math.min(w-2,X|0)),y0=Math.max(0,Math.min(h-2,Y|0)),fx=Math.max(0,Math.min(1,X-x0)),fy=Math.max(0,Math.min(1,Y-y0)),j=(y0*w+x0)*4;for(let n=0;n<3;n++)D[i+n]=(S[j+n]*(1-fx)+S[j+4+n]*fx)*(1-fy)+(S[j+w*4+n]*(1-fx)+S[j+w*4+4+n]*fx)*fy;D[i+3]=255}
 g.putImageData(o,0,0);if(mode==='foto')return c;
 const m=document.createElement('canvas');m.width=Math.max(2,W/28|0);m.height=Math.max(2,H/28|0);const mg=m.getContext('2d');mg.filter='blur(2px)';mg.drawImage(c,0,0,m.width,m.height);const b=document.createElement('canvas');b.width=W;b.height=H;const bg=b.getContext('2d');bg.imageSmoothingQuality='high';bg.drawImage(m,0,0,W,H);const Q=bg.getImageData(0,0,W,H).data;
 for(let i=0;i<D.length;i+=4){let r=[0,1,2].map(n=>Math.max(0,Math.min(1,(D[i+n]/Math.max(40,Q[i+n]*.94)-.3)/.68)));if(mode==='bn'){const v=r[0]*.3+r[1]*.59+r[2]*.11;r=[v,v,v]}for(let n=0;n<3;n++)D[i+n]=r[n]*255}
 g.putImageData(o,0,0);return c};
const jpeg=c=>new Promise(r=>c.toBlob(b=>b.arrayBuffer().then(a=>r({w:c.width,h:c.height,d:new Uint8Array(a)})),'image/jpeg',.82));
const pdf=pg=>{const E=new TextEncoder(),parts=[],off=[];let n=0;const add=x=>{const b=typeof x==='string'?E.encode(x):x;parts.push(b);n+=b.length},obj=(i,s,d)=>{off[i]=n;add(`${i} 0 obj\n${s}`);if(d){add('\nstream\n');add(d);add('\nendstream')}add('\nendobj\n')};
 add('%PDF-1.4\n');add(new Uint8Array([37,226,227,207,211,10]));obj(1,'<</Type/Catalog/Pages 2 0 R>>');obj(2,`<</Type/Pages/Count ${pg.length}/Kids[${pg.map((_,i)=>`${3+i*3} 0 R`).join(' ')}]>>`);
 pg.forEach((p,i)=>{const a=3+i*3,L=p.w>p.h,W=L?842:595,H=L?595:842,k=Math.min(W/p.w,H/p.h),w=p.w*k,h=p.h*k,s=`q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${((W-w)/2).toFixed(2)} ${((H-h)/2).toFixed(2)} cm /I Do Q`;
  obj(a,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Resources<</XObject<</I ${a+2} 0 R>>>>/Contents ${a+1} 0 R>>`);obj(a+1,`<</Length ${s.length}>>`,s);obj(a+2,`<</Type/XObject/Subtype/Image/Width ${p.w}/Height ${p.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${p.d.length}>>`,p.d)});
 const x=n,N=off.length;add(`xref\n0 ${N}\n0000000000 65535 f \n`+off.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<</Size ${N}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);return new Blob(parts,{type:'application/pdf'})};
return{warp,jpeg,pdf}
})();
