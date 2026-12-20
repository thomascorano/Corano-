import Module from './vendor/manifold.js';
import {stlRead,meshData,bounds,splitSolid,hollowSculpture,demo} from './geometry.mjs?v=0.6';
import {hollowField} from './cavity.mjs';
let lib,source;
const ready=Module({locateFile:()=>new URL('./vendor/manifold.wasm',import.meta.url).href}).then(x=>{lib=x;x.setup();postMessage({type:'ready'})}).catch(e=>postMessage({type:'error',message:'Silnik WASM: '+e.message}));
onmessage=async({data:d})=>{await ready;let temp=null,base=null;try{
 if(d.type==='demo'||d.type==='import'){let s=d.type==='demo'?demo(lib,d.kind):stlRead(d.buffer,lib,message=>postMessage({type:'progress',message}));if(source)source.delete();source=s;let mesh=meshData(source);postMessage({type:'source',mesh,name:d.name},[mesh.positions.buffer,mesh.indices.buffer]);}
 if(d.type==='generate'){
 if(!source)throw Error('Najpierw wczytaj model.');
 base=source.scale([d.scale,d.scale,d.scale]);
 let info=null,progress=message=>postMessage({type:'progress',message});
 if(d.hollow){
  if(d.method==='field')info=hollowField(base,d.wall,lib,progress);
  else {try{info=hollowSculpture(base,d.wall,lib,progress)}catch(e){if(d.method==='normal')throw e;progress('Przesunięcie nie powiodło się. Próbuję metody adaptacyjnej…');info=hollowField(base,d.wall,lib,progress);}}
  temp=info.shell;
 }else temp=base;
 postMessage({type:'progress',message:'Cięcie wzdłuż osi X / Y / Z…'});
 let result=splitSolid(temp,d.limit,(axis,count)=>postMessage({type:'progress',message:axis===4?'Pozycjonowanie półkul • styk '+count:'Zakończono oś '+['','X','Y','Z'][axis]+' • '+count+' segmentów'}),d.markers,lib);
 let model=meshData(temp);
 let shellInfo=info?{method:info.method,pitch:info.pitch,margin:info.margin,relaxed:info.relaxed,minOffset:info.minOffset,wall:d.wall}:null;
 postMessage({type:'result',...result,model,originalVolume:base.volume(),hollow:d.hollow,scale:d.scale,shellInfo},[model.positions.buffer,model.indices.buffer,...result.parts.flatMap(p=>[p.positions.buffer,p.indices.buffer])]);
 }

 }catch(e){postMessage({type:'error',message:e.message||String(e)})}finally{if(temp&&temp!==base)temp.delete();if(base)base.delete()}};
