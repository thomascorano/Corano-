// Distance-field fallback: preserve exact outer mesh, remesh only the inner cavity.
import {meshData,bounds} from './geometry.mjs';
function distanceSq(px,py,pz,ax,ay,az,bx,by,bz,cx,cy,cz){
 const ux=bx-ax,uy=by-ay,uz=bz-az,vx=cx-ax,vy=cy-ay,vz=cz-az,wx=px-ax,wy=py-ay,wz=pz-az;
 const d1=ux*wx+uy*wy+uz*wz,d2=vx*wx+vy*wy+vz*wz;
 if(d1<=0&&d2<=0)return wx*wx+wy*wy+wz*wz;
 const dx=px-bx,dy=py-by,dz=pz-bz,d3=ux*dx+uy*dy+uz*dz,d4=vx*dx+vy*dy+vz*dz;
 if(d3>=0&&d4<=d3)return dx*dx+dy*dy+dz*dz;
 const vc=d1*d4-d3*d2;
 if(vc<=0&&d1>=0&&d3<=0){const f=d1/(d1-d3);return (wx-f*ux)**2+(wy-f*uy)**2+(wz-f*uz)**2}
 const ex=px-cx,ey=py-cy,ez=pz-cz,d5=ux*ex+uy*ey+uz*ez,d6=vx*ex+vy*ey+vz*ez;
 if(d6>=0&&d5<=d6)return ex*ex+ey*ey+ez*ez;
 const vb=d5*d2-d1*d6;
 if(vb<=0&&d2>=0&&d6<=0){const f=d2/(d2-d6);return (wx-f*vx)**2+(wy-f*vy)**2+(wz-f*vz)**2}
 const va=d3*d6-d5*d4;
 if(va<=0&&d4-d3>=0&&d5-d6>=0){const f=(d4-d3)/(d4-d3+d5-d6);return (dx-f*(cx-bx))**2+(dy-f*(cy-by))**2+(dz-f*(cz-bz))**2}
 const inv=1/(va+vb+vc),f=vb*inv,g=vc*inv;
 return (wx-f*ux-g*vx)**2+(wy-f*uy-g*vy)**2+(wz-f*uz-g*vz)**2;
}
function makeTree(P,I){
 const N=I.length/3,order=new Uint32Array(N),cent=new Float32Array(N*3);
 for(let i=0;i<N;i++){order[i]=i;let a=I[i*3]*3,b=I[i*3+1]*3,c=I[i*3+2]*3;for(let j=0;j<3;j++)cent[i*3+j]=(P[a+j]+P[b+j]+P[c+j])/3}
 function build(start,end){
  let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
  for(let k=start;k<end;k++){let i=order[k]*3;for(let j=0;j<3;j++){let a=I[i+j]*3,x=P[a],y=P[a+1],z=P[a+2];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(z<z0)z0=z;if(z>z1)z1=z}}
  let node={x0,y0,z0,x1,y1,z1,start,end};
  if(end-start>12){let w=x1-x0,h=y1-y0,d=z1-z0,axis=w>=h&&w>=d?0:h>=d?1:2;order.subarray(start,end).sort((a,b)=>cent[a*3+axis]-cent[b*3+axis]);let mid=(start+end)>>>1;node.a=build(start,mid);node.b=build(mid,end)}
  return node;
 }
 const root=build(0,N);
 function boxD(n,x,y,z){let a=Math.max(0,n.x0-x,x-n.x1),b=Math.max(0,n.y0-y,y-n.y1),c=Math.max(0,n.z0-z,z-n.z1);return a*a+b*b+c*c}
 function nearest(n,x,y,z,best){
  if(boxD(n,x,y,z)>=best)return best;
  if(n.a){let a=n.a,b=n.b;if(boxD(a,x,y,z)>boxD(b,x,y,z)){a=n.b;b=n.a}best=nearest(a,x,y,z,best);return nearest(b,x,y,z,best)}
  for(let k=n.start;k<n.end;k++){let i=order[k]*3,a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3;let d=distanceSq(x,y,z,P[a],P[a+1],P[a+2],P[b],P[b+1],P[b+2],P[c],P[c+1],P[c+2]);if(d<best)best=d}
  return best;
 }
 function hits(n,x,y,z){
  if(n.x1<x||y<n.y0||y>n.y1||z<n.z0||z>n.z1)return 0;
  if(n.a)return hits(n.a,x,y,z)+hits(n.b,x,y,z);
  let count=0;
  for(let k=n.start;k<n.end;k++){let i=order[k]*3,a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3,uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2],det=uy*vz-uz*vy;if(Math.abs(det)<1e-14)continue;let dy=y-P[a+1],dz=z-P[a+2],u=(dy*vz-dz*vy)/det,v=(uy*dz-uz*dy)/det;if(u>=0&&v>=0&&u+v<=1&&P[a]+u*(P[b]-P[a])+v*(P[c]-P[a])>x)count++}
  return count;
 }
 return {distance:(x,y,z)=>Math.sqrt(nearest(root,x,y,z,Infinity)),inside:(x,y,z)=>(hits(root,x,y+1.23e-6,z+3.17e-6)&1)===1};
}
export function hollowField(s,wall,lib,progress=()=>{}){
 if(s.numTri()>1_500_000)throw Error('Metoda pola odległości obsługuje do 1,5 mln trójkątów. Uprość siatkę przed wydrążaniem.');
 const b=bounds(s),pitch=Math.max(wall*.75,Math.cbrt(b.size.reduce((a,b)=>a*b,1)/500000),.5),margin=pitch*.9;
 progress('Skorupa adaptacyjna: indeksowanie powierzchni…');
 let m=meshData(s),tree=makeTree(m.positions,m.indices);
 let tests=0;
 progress('Skorupa adaptacyjna: pole odległości, krok '+pitch.toFixed(1)+' mm…');
 let inner,inside;
 try{
  inner=lib.Manifold.levelSet(([x,y,z])=>{if(++tests%250000===0)progress('Skorupa adaptacyjna: '+tests.toLocaleString('pl-PL')+' próbek…');let d=tree.distance(x,y,z);return (d<=wall+margin||tree.inside(x,y,z)?d:-d)-wall-margin},b,pitch,0);
  if(inner.status()!=='NoError'||inner.isEmpty()||inner.volume()<=0||inner.volume()>=s.volume())throw Error('Skorupa adaptacyjna: wnętrze zanikło. Zmniejsz grubość ścianki lub wybierz większy model.');
  progress('Skorupa adaptacyjna: kontrola wnętrza…');inside=s.intersect(inner);
  let iv=inner.volume();if(inside.status()!=='NoError'||Math.abs(iv-inside.volume())>Math.max(.01,iv*1e-7))throw Error('Skorupa adaptacyjna: wnętrze przecina powierzchnię. Nie wygenerowano pliku.');
  let shell=s.subtract(inner);if(shell.status()!=='NoError'||shell.isEmpty()||Math.abs(shell.volume()-(s.volume()-iv))>Math.max(.01,(s.volume()-iv)*1e-4)){shell.delete();throw Error('Skorupa adaptacyjna: błąd kontroli objętości.')}
  return {shell,method:'field',pitch,margin,relaxed:0};
 }finally{if(inside)inside.delete();if(inner)inner.delete()}
}
