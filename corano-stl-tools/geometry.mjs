export function bounds(s){const b=s.boundingBox();return {min:b.min,max:b.max,size:b.max.map((v,i)=>v-b.min[i])}}
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const sub=(a,b)=>a.map((v,i)=>v-b[i]);const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const MAX_STL_BYTES=500_000_000;
export const MAX_STL_TRIANGLES=5_000_000;
export function meshData(s){
 let m=s.getMesh(),p;
 if(m.numProp===3)p=new Float32Array(m.vertProperties);
 else {p=new Float32Array(m.vertProperties.length/m.numProp*3);for(let i=0,j=0;i<m.vertProperties.length;i+=m.numProp,j+=3){p[j]=m.vertProperties[i];p[j+1]=m.vertProperties[i+1];p[j+2]=m.vertProperties[i+2]}}
 return {positions:p,indices:new Uint32Array(m.triVerts),volume:s.volume(),triangles:s.numTri(),...bounds(s)}
}
export function stlRead(buffer,lib,progress=()=>{}) {
 if(buffer.byteLength>MAX_STL_BYTES)throw Error('Limit pliku: 500 MB.');
 if(buffer.byteLength<15)throw Error('Plik pusty lub niekompletny.');
 const dv=new DataView(buffer);
 let n=buffer.byteLength>=84?dv.getUint32(80,true):0;
 const binary=n>0&&84+n*50===buffer.byteLength;
 if(binary&&n>MAX_STL_TRIANGLES)throw Error('Limit siatki: 5 mln trójkątów. Uprość model.');
 let v=new Float32Array(Math.min(binary?n*3:65536,1_000_000)),idx=new Uint32Array(binary?n*3:65536);
 let vn=0,in_=0,faces=0,vol=0,last=0;
 const map=new Map();
 function vertex(x,y,z){
  if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(z))throw Error('STL zawiera nieprawidłowe współrzędne.');
  x=Math.fround(x);y=Math.fround(y);z=Math.fround(z);
  if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(z))throw Error('STL zawiera współrzędne poza zakresem.');
  const key=Math.round(x*1e5)+','+Math.round(y*1e5)+','+Math.round(z*1e5);
  let id=map.get(key);
  if(id===undefined){
   id=vn/3;map.set(key,id);
   if(vn+3>v.length){let next=new Float32Array(Math.max(vn+3,Math.ceil(v.length*1.5)));next.set(v);v=next}
   v[vn++]=x;v[vn++]=y;v[vn++]=z;
  }
  return id;
 }
 function triangle(ax,ay,az,bx,by,bz,cx,cy,cz){
  if(++faces>MAX_STL_TRIANGLES)throw Error('Limit siatki: 5 mln trójkątów. Uprość model.');
  const a=vertex(ax,ay,az),b=vertex(bx,by,bz),c=vertex(cx,cy,cz);
  if(a!==b&&b!==c&&a!==c){
   vol+=(ax*(by*cz-bz*cy)+ay*(bz*cx-bx*cz)+az*(bx*cy-by*cx))/6;
   if(in_+3>idx.length){let next=new Uint32Array(Math.max(in_+3,Math.ceil(idx.length*1.5)));next.set(idx);idx=next}
   idx[in_++]=a;idx[in_++]=b;idx[in_++]=c;
  }
  if(faces-last>=100000){last=faces;progress('Łączenie wierzchołków: '+faces.toLocaleString('pl-PL')+(binary?' / '+n.toLocaleString('pl-PL'):'')+' trójkątów…')}
 }
 if(binary){
  for(let i=0,o=96;i<n;i++,o+=50)triangle(dv.getFloat32(o,true),dv.getFloat32(o+4,true),dv.getFloat32(o+8,true),dv.getFloat32(o+12,true),dv.getFloat32(o+16,true),dv.getFloat32(o+20,true),dv.getFloat32(o+24,true),dv.getFloat32(o+28,true),dv.getFloat32(o+32,true));
 }else{
  const header=new TextDecoder().decode(new Uint8Array(buffer,0,Math.min(buffer.byteLength,256))).trimStart();
  if(!/^solid\b/i.test(header))throw Error('Nie rozpoznano STL. Plik może być niekompletny lub mieć błędny format.');
  const a=new TextDecoder().decode(buffer),regex=/vertex\s+([-+\d.eE]+)\s+([-+\d.eE]+)\s+([-+\d.eE]+)/gi;
  const p=new Float64Array(9);let j=0;
  for(let m of a.matchAll(regex)){p[j++]=+m[1];p[j++]=+m[2];p[j++]=+m[3];if(j===9){triangle(...p);j=0}}
  if(j||!faces)throw Error('Nieprawidłowy plik STL ASCII.');
 }
 if(!in_)throw Error('STL nie zawiera poprawnych trójkątów.');
 map.clear();
 if(vol<0)for(let i=0;i<in_;i+=3){let t=idx[i+1];idx[i+1]=idx[i+2];idx[i+2]=t}
 progress('Sprawdzanie zamknięcia siatki: '+faces.toLocaleString('pl-PL')+' trójkątów…');
 let mesh=new lib.Mesh({numProp:3,vertProperties:v.subarray(0,vn),triVerts:idx.subarray(0,in_)});let s;
 try{s=lib.Manifold.ofMesh(mesh)}catch(e){if(/memory|alloc|range|abort/i.test(String(e)))throw Error('Zabrakło pamięci podczas budowania siatki. Spróbuj na komputerze lub uprość STL.');throw Error('Siatka nie jest zamknięta lub ma błędną orientację. Napraw STL przed importem.')}
 if(s.status()!=='NoError'||s.isEmpty()||!(s.volume()>0)){let code=s.status();s.delete();throw Error('Siatka nie tworzy poprawnej zamkniętej bryły ('+code+').')}
 return s;
}
export function hollowConvex(s,t){
 if(s.numTri()>1200)throw Error('Skorupa w tej wersji: tylko wypukłe modele do 1200 trójkątów.');
 let hull=s.hull(),v=s.volume(),hv=hull.volume();hull.delete();
 if(Math.abs(hv-v)>Math.max(v*0.00002,0.01))throw Error('Model niewypukły. Skorupa dowolnej rzeźby wymaga osobnego algorytmu; na razie wybierz podział bez skorupy.');
 let m=meshData(s),planes=new Map();
 for(let i=0;i<m.indices.length;i+=3){let p=[0,1,2].map(j=>Array.from(m.positions.slice(m.indices[i+j]*3,m.indices[i+j]*3+3)));let n=cross(sub(p[1],p[0]),sub(p[2],p[0])),l=Math.hypot(...n);if(l<1e-10)continue;n=n.map(v=>v/l);let d=dot(n,p[0]);let key=[...n,d].map(v=>Math.round(v*1e5)).join(',');planes.set(key,[n,d]);}
 let inner=s.translate([0,0,0]);
 try{for(let [n,d] of planes.values()){let q=inner.trimByPlane(n.map(x=>-x),t-d);inner.delete();inner=q;if(inner.isEmpty())throw Error('Ścianka jest za gruba: wnętrze zanikło.');}let shell=s.subtract(inner);if(shell.isEmpty()||shell.status()!=='NoError'){shell.delete();throw Error('Nie udało się wygenerować skorupy.')}return shell}finally{inner.delete()}
}
// Approximate inward normal offset for closed non-convex surfaces.
export function hollowSculpture(s,t,lib,progress=()=>{}){
 if(s.numTri()<=1200){let h=s.hull(),v=s.volume(),hv=h.volume();h.delete();if(Math.abs(hv-v)<=Math.max(v*0.00002,0.01))return {shell:hollowConvex(s,t),method:'exact',relaxed:0}}
 let m=meshData(s),p=m.positions,I=m.indices,n=p.length/3;
 progress('Skorupa: obliczanie normalnych powierzchni…');
 let normals=new Float32Array(p.length),length=new Float32Array(n).fill(1);
 function face(P,a,b,c){let ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2];return [uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx]}
 for(let k=0;k<I.length;k+=3){let a=I[k]*3,b=I[k+1]*3,c=I[k+2]*3;let N=face(p,a,b,c),l=Math.hypot(...N);if(l<1e-12)continue;for(let j of [a,b,c]){normals[j]+=N[0]/l;normals[j+1]+=N[1]/l;normals[j+2]+=N[2]/l}}
 for(let j=0;j<p.length;j+=3){let l=Math.hypot(normals[j],normals[j+1],normals[j+2]);if(l<1e-7)throw Error('Nie można wyznaczyć kierunku przesunięcia w wierzchołku. Napraw siatkę.');normals[j]/=l;normals[j+1]/=l;normals[j+2]/=l}
 // Compensate for corner angle, limited to twice nominal displacement.
 for(let k=0;k<I.length;k+=3){let a=I[k]*3,b=I[k+1]*3,c=I[k+2]*3;let N=face(p,a,b,c),l=Math.hypot(...N);if(l<1e-12)continue;for(let j of [a,b,c]){let d=(N[0]*normals[j]+N[1]*normals[j+1]+N[2]*normals[j+2])/l;length[j/3]=Math.max(length[j/3],1/Math.max(.5,d))}}
 let offsets=new Float32Array(length),q=new Float32Array(p.length),bad=new Uint8Array(n),reduced=new Uint8Array(n);
 function update(){for(let j=0;j<p.length;j++)q[j]=p[j]-normals[j]*t*offsets[Math.floor(j/3)]}
 let failures=0;
 for(let pass=0;pass<15;pass++){update();bad.fill(0);failures=0;
  for(let k=0;k<I.length;k+=3){let a=I[k]*3,b=I[k+1]*3,c=I[k+2]*3;let N=face(p,a,b,c),Q=face(q,a,b,c);if(dot(N,Q)<=1e-5*dot(N,N)){bad[I[k]]=bad[I[k+1]]=bad[I[k+2]]=1;failures++}}
  if(!failures)break;
  for(let j=0;j<n;j++)if(bad[j]){offsets[j]*=.7;reduced[j]=1;}
 }
 if(failures)throw Error('Skorupa ma odwrócone trójkąty. Spróbuj cieńszej ścianki lub uprość siatkę.');
 let relaxed=0,min=Infinity;for(let j=0;j<n;j++){relaxed+=reduced[j];min=Math.min(min,offsets[j]/length[j])}
 if(min<.12)throw Error('Niektóre detale są zbyt cienkie dla tej grubości. Zmniejsz ściankę lub uprość model.');
 progress('Skorupa: budowanie i kontrola wnętrza…');
 let inner,inside,shell;
 try{
  inner=lib.Manifold.ofMesh(new lib.Mesh({numProp:3,vertProperties:q,triVerts:I}));
  if(inner.status()!=='NoError'||inner.isEmpty()||inner.volume()<=0||inner.volume()>=s.volume())throw Error('Nie udało się utworzyć zamkniętego wnętrza.');
  inside=s.intersect(inner);let iv=inner.volume(),insideV=inside.volume();
  if(inside.status()!=='NoError'||Math.abs(iv-insideV)>Math.max(.001,iv*1e-7))throw Error('Wewnętrzna siatka przecina powierzchnię rzeźby. Zmniejsz grubość ścianki lub uprość model.');
  progress('Skorupa: odejmowanie wnętrza…');
  shell=s.subtract(inner);let expected=s.volume()-iv;
  if(shell.status()!=='NoError'||shell.isEmpty()||Math.abs(shell.volume()-expected)>Math.max(.01,Math.abs(expected)*1e-4)){shell.delete();throw Error('Nie udało się zweryfikować objętości skorupy.')}
  return {shell,method:'normal',relaxed,minOffset:min};
 }finally{if(inside)inside.delete();if(inner)inner.delete()}
}
export function splitSolid(s,limit,onProgress=()=>{},markers=null,lib=null){
 let b=bounds(s);let cutLimit=limit-(markers?.radius||0);let counts=b.size.map(v=>Math.max(1,Math.ceil(v/cutLimit-1e-10)));if(counts.reduce((a,b)=>a*b,1)>2048)throw Error('Podział przekracza limit 2048 pól. Zmniejsz model lub zwiększ maksymalny gabaryt.');
 let pieces=[{s:s.translate([0,0,0]),cell:[0,0,0]}];
 try{
 for(let axis=0;axis<3;axis++){let next=[];let n=counts[axis],normal=[0,0,0];normal[axis]=1;
 for(let p of pieces){let rem=p.s;for(let j=0;j<n-1;j++){let plane=b.min[axis]+b.size[axis]*(j+1)/n;let [hi,lo]=rem.splitByPlane(normal,plane);rem.delete();if(!lo.isEmpty()&&lo.volume()>1e-7){let c=[...p.cell];c[axis]=j;next.push({s:lo,cell:c})}else lo.delete();rem=hi;}if(!rem.isEmpty()&&rem.volume()>1e-7){let c=[...p.cell];c[axis]=n-1;next.push({s:rem,cell:c})}else rem.delete();}
 pieces=next;onProgress(axis+1,pieces.length);
 }
 let vol=pieces.reduce((a,p)=>a+p.s.volume(),0);if(Math.abs(vol-s.volume())>Math.max(s.volume()*0.0001,0.01))throw Error('Kontrola objętości nie powiodła się.');
 let alignment=markers?addMarkers(pieces,b,counts,markers,lib,onProgress):null;
 let out=pieces.map((p,i)=>{if(p.s.status()!=='NoError')throw Error('Błąd zamknięcia fragmentu.');let m=meshData(p.s);if(m.size.some(v=>v>limit+0.005))throw Error('Fragment przekracza limit.');return {...m,cell:p.cell,id:i+1};});
 return {parts:out,counts,volume:vol,alignment};
 }finally{for(let p of pieces)try{p.s.delete()}catch{}}
}
// Paired registration features, positioned only where both cut faces have material.
function addMarkers(pieces,b,counts,opts,lib,progress){
 const M=lib.Manifold, r=opts.radius, gap=opts.clearance, wanted=opts.count, keys=new Map(pieces.map((p,i)=>[p.cell.join(','),i]));
 const pairs=[], missed=[];let seams=0;
 const valid=(m)=>m.status()==='NoError'&&!m.isEmpty();
 const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
 for(let i=0;i<pieces.length;i++)for(let axis=0;axis<3;axis++){
  let a=pieces[i],cell=[...a.cell];cell[axis]++;let j=keys.get(cell.join(','));if(j===undefined)continue;
  let c=pieces[j],plane=b.min[axis]+b.size[axis]*cell[axis]/counts[axis],tang=[0,1,2].filter(k=>k!==axis);
  // Face triangles are sampled at centroids and interior barycentric points.
  let mesh=meshData(a.s),candidates=[],seen=new Set(),hasFace=false,bb=bounds(c.s),aa=bounds(a.s);
  for(let k=0;k<mesh.indices.length;k+=3){
   let pts=[0,1,2].map(n=>Array.from(mesh.positions.subarray(mesh.indices[k+n]*3,mesh.indices[k+n]*3+3)));
   if(pts.some(v=>Math.abs(v[axis]-plane)>.002))continue;
   hasFace=true;
   for(let weights of [[1/3,1/3,1/3],[.6,.2,.2],[.2,.6,.2],[.2,.2,.6]]){
    let p=pts[0].map((_,d)=>pts.reduce((sum,v,n)=>sum+v[d]*weights[n],0));p[axis]=plane;
    if(tang.some(d=>p[d]<Math.max(aa.min[d],bb.min[d],b.min[d]+b.size[d]*a.cell[d]/counts[d])+r+gap||p[d]>Math.min(aa.max[d],bb.max[d],b.min[d]+b.size[d]*(a.cell[d]+1)/counts[d])-r-gap))continue;
    let key=tang.map(d=>Math.round(p[d]/Math.max(r,1))).join(',');if(seen.has(key))continue;seen.add(key);candidates.push(p);
   }
  }
  if(!hasFace)continue; // cells touching only at edge or point are not actual joins
  seams++;progress(4,seams);
  // Choose spread-out candidates; keep trial count bounded for complex parts.
  let mid=tang.map(d=>(Math.max(aa.min[d],bb.min[d])+Math.min(aa.max[d],bb.max[d]))/2);
  let picked=[],tries=0;
  while(picked.length<wanted&&candidates.length&&tries<48){
   let idx=0,best=-Infinity;
   for(let k=0;k<candidates.length;k++){
    let p=candidates[k],score=picked.length?Math.min(...picked.map(q=>dist(p,q))):-Math.hypot(...tang.map((d,n)=>p[d]-mid[n]));
    if(score>best){best=score;idx=k}
   }
   let p=candidates.splice(idx,1)[0];if(picked.some(q=>dist(p,q)<4*(r+gap)))break;tries++;
   let ball0=M.sphere(r,24),hole0=M.sphere(r+gap,24),ball=ball0.translate(p),hole=hole0.translate(p);ball0.delete();hole0.delete();
   let ca=null,cb=null,ma=null,fc=null;
   try{
    // At least 99.7% of both half-balls must be inside the existing material.
    ca=a.s.intersect(hole);cb=c.s.intersect(hole);
    let half=hole.volume()/2;
    if(ca.volume()<half*.997||cb.volume()<half*.997)continue;
    ma=a.s.add(ball);fc=c.s.subtract(hole);
    if(!valid(ma)||!valid(fc)||ma.volume()-a.s.volume()<ball.volume()*.48||c.s.volume()-fc.volume()<half*.98)continue;
    let overlap=ma.intersect(fc),ov=overlap.volume();overlap.delete();if(ov>Math.max(.0001,ball.volume()*1e-5))continue;
    a.s.delete();c.s.delete();a.s=ma;c.s=fc;ma=fc=null;picked.push(p);
    pairs.push({male:i+1,female:j+1,axis:['X','Y','Z'][axis],center:p,radius:r,clearance:gap});
   }finally{for(let m of [ca,cb,ma,fc,ball,hole])if(m)m.delete()}
  }
  if(picked.length<wanted)missed.push({male:i+1,female:j+1,placed:picked.length,requested:wanted});
 }
 return {pairs,missed,seams,radius:r,clearance:gap,count:wanted};
}
export function stlWrite(m,local=true,scale=1){
 let n=m.indices.length/3,buf=new ArrayBuffer(84+n*50),dv=new DataView(buf);new Uint8Array(buf,0,20).set(new TextEncoder().encode('CORANO STL Tools'));dv.setUint32(80,n,true);const shift=local?m.min:[0,0,0];
 for(let i=0;i<n;i++){let p=[0,1,2].map(j=>{let k=m.indices[i*3+j]*3;return [0,1,2].map(a=>(m.positions[k+a]-shift[a])*scale)});let nm=cross(sub(p[1],p[0]),sub(p[2],p[0])),l=Math.hypot(...nm)||1;let v=[...nm.map(v=>v/l),...p.flat()];for(let j=0;j<12;j++)dv.setFloat32(84+i*50+j*4,v[j],true);}
 return buf;
}
export function demo(lib,kind){
 const M=lib.Manifold;
 if(kind==='box')return M.cube([440,310,610],true);
 if(kind==='bust'){let parts=[M.cylinder(58,115,115,48).translate([0,0,-280]),M.sphere(1,32).scale([170,90,135]).translate([0,0,-130]),M.cylinder(115,55,47,32).translate([0,0,-75]),M.sphere(1,32).scale([100,87,135]).translate([0,0,100]),M.sphere(1,24).scale([25,40,25]).translate([0,-80,105])];let joined=M.union(parts);parts.forEach(p=>p.delete());return joined;}
 return M.sphere(1,24).scale([160,125,305]);
}
