import * as THREE from 'three';
import {OrbitControls} from './vendor/OrbitControls.js';
import {stlWrite,MAX_STL_BYTES} from './geometry.mjs?v=0.6';
import {readPositive,dimensionFactor,scaledDimensions,planDimensions,formatDimension} from './scale.mjs';
const $=id=>document.getElementById(id), worker=new Worker('./worker.mjs?v=0.6',{type:'module'});
let modelScale=1,dimensionInvalid=false;
let source=null,parts=[],result=null,sourceName='model',busy=true,view='source',selected=-1,rendered=[];
const colors=['#73b9d1','#b1d5c9','#dbad70','#9daee1','#6fc1ae','#d19da7','#a1b6cf','#c9bc8b'];
const safe=s=>s.replace(/[^\p{L}\p{N}._-]/gu,'_').replace(/\.stl$/i,'')||'model';
function status(s,error=false){$('status').textContent=s;$('status').classList.toggle('error',error);$('importStatus').textContent=s;$('importStatus').classList.toggle('error',error)}
function setBusy(v){busy=v;for(let id of ['generate','loadDemo','file'])$(id).disabled=v||id==='generate'&&(!source||dimensionInvalid);for(let id of ['dimX','dimY','dimZ','scale','heightAxis','longestAxis','height1','height15','height2','resetScale','limit','markers','markerDiameter','markerClearance','markerCount','hollow','wall','shellMethod'])$(id).disabled=v||!source;}
function download(blob,name){const a=document.createElement('a');let u=URL.createObjectURL(blob);a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),3000)}
function stlDownload(m,name,factor=1){download(new Blob([stlWrite(m,$('local').checked,factor)],{type:'model/stl'}),name)}
let renderer,scene,camera,controls,group,grid;
try{
 renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));renderer.outputColorSpace=THREE.SRGBColorSpace;$('viewport').appendChild(renderer.domElement);
 scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(42,1,0.1,100000);camera.up.set(0,0,1);
 controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;
 scene.add(new THREE.HemisphereLight('#f0f8ff','#657078',2.4));let a=new THREE.DirectionalLight('#ffffff',3);a.position.set(1,-2,3);scene.add(a);let b=new THREE.DirectionalLight('#95c4ff',1.8);b.position.set(-2,1,2);scene.add(b);
 group=new THREE.Group();scene.add(group);grid=new THREE.GridHelper(1000,20,0x59798b,0x344c5c);grid.rotation.x=Math.PI/2;scene.add(grid);
 new ResizeObserver(()=>{let el=$('viewport');renderer.setSize(el.clientWidth,el.clientHeight);camera.aspect=el.clientWidth/Math.max(el.clientHeight,1);camera.updateProjectionMatrix();}).observe($('viewport'));
 renderer.setAnimationLoop(()=>{controls.update();renderer.render(scene,camera)});
}catch(e){$('viewError').hidden=false;console.warn(e)}
function center(m){return m.min.map((x,i)=>(x+m.max[i])/2)}
function fit(){if(!renderer||!source)return;let m=view==='result'&&result?result.model:source,f=view==='result'?1:modelScale,b=m.max.map((v,i)=>(v-m.min[i])*f),c=center(m).map(x=>x*f),s=Math.max(...b),k=view==='result'?1+Number($('explode').value)/250:1;controls.target.set(...c);camera.position.set(c[0]+s*1.35*k,c[1]-s*1.8*k,c[2]+s*.85*k);camera.near=Math.max(.01,s/10000);camera.far=s*100;camera.updateProjectionMatrix();grid.position.set(c[0],c[1],m.min[2]*f-1);grid.scale.setScalar(Math.max(s/400,.3));controls.update()}
function show(fitNow=false){if(!renderer)return;group.scale.setScalar(view==='source'?modelScale:1);for(let obj of [...group.children]){group.remove(obj);obj.geometry.dispose();obj.material.dispose()}rendered=[];let list=view==='result'?parts:(source?[source]:[]);for(let i=0;i<list.length;i++){let m=list[i],g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(m.positions,3));g.setIndex(new THREE.BufferAttribute(m.indices,1));g.computeVertexNormals();let mat=new THREE.MeshStandardMaterial({color:view==='source'?0xa9bbc7:colors[i%colors.length],roughness:.65,metalness:.08,flatShading:false,transparent:selected!==-1&&view==='result'&&selected!==i,opacity:selected!==-1&&view==='result'&&selected!==i?.22:1});let obj=new THREE.Mesh(g,mat);group.add(obj);rendered.push(obj)}explode();if(fitNow)fit()}
function explode(){let k=Number($('explode').value)/100;$('explodeOut').value=Math.round(k*100)+'%';if(view!=='result'||!result)return;let c=center(result.model);rendered.forEach((obj,i)=>{let p=center(parts[i]);obj.position.set(...p.map((v,j)=>(v-c[j])*k*.65))})}
function selectView(v,refit=true){view=v;selected=-1;$('original').classList.toggle('active',v==='source');$('resultView').classList.toggle('active',v==='result');$('explode').disabled=v!=='result';show(refit);renderParts()}
const axes=['X','Y','Z'];
function updateAxisLabels(){
 const h=Number($('heightAxis').value),horizontal=[0,1,2].filter(i=>i!==h);
 for(let i=0;i<3;i++){let name=i===h?'Wysokość':i===horizontal[0]?'Szerokość':'Głębokość';$('label'+axes[i]).textContent=name;$('dim'+axes[i]).setAttribute('aria-label',name+' '+axes[i]+' w milimetrach')}
}
function markerOptions(){
 if(!$('markers').checked)return null;
 let radius=Number($('markerDiameter').value)/2,clearance=Number($('markerClearance').value),count=Number($('markerCount').value),wall=Number($('wall').value);
 if($('hollow').checked)radius=Math.min(radius,wall/2-clearance-.5);
 return {radius,clearance,count};
}
function effectiveLimit(){return Number($('limit').value)-Math.max(0,markerOptions()?.radius||0)}
function updatePlan(){
 const m=markerOptions();$('markerHint').textContent=m?'Rzeczywista średnica: '+formatDimension(Math.max(0,m.radius*2))+' mm. Gniazdo jest większe o '+formatDimension(m.clearance*2)+' mm. Zbyt wąskie styki zostaną zgłoszone.':'Pozycjonowanie wyłączone.';

 if(!source)return;
 const {dims,counts,total}=planDimensions(source.size,modelScale,effectiveLimit());
 const plan=$('plan');plan.replaceChildren();let v=document.createElement('strong');v.textContent=dims.map(x=>formatDimension(x)).join(' × ')+' mm';let t=document.createElement('small');t.textContent='Siatka '+counts.join(' × ')+' • maks. '+total+' pól'+(total>2048?' — przekroczono limit prototypu':'');plan.append(v,t);
}
function syncDimensions(skip=''){
 if(!source)return;
 const dims=scaledDimensions(source.size,modelScale);
 axes.forEach((axis,i)=>{if(skip!=='dim'+axis)$('dim'+axis).value=formatDimension(dims[i]);$('original'+axis).textContent=formatDimension(source.size[i]);$('dim'+axis).removeAttribute('aria-invalid')});
 if(skip!=='scale')$('scale').value=formatDimension(modelScale*100);
 $('scale').removeAttribute('aria-invalid');
 updateAxisLabels();updatePlan();
}
function validateDimension(ok,id=''){
 dimensionInvalid=!ok;
 $('dimensionHint').textContent=ok?'Wpisz dowolny wymiar. Pozostałe przeliczą się proporcjonalnie.':'Wpisz dodatnią liczbę. Maksymalny wymiar modelu to 10 000 mm.';
 $('dimensionHint').classList.toggle('error',!ok);
 if(id){if(ok)$(id).removeAttribute('aria-invalid');else $(id).setAttribute('aria-invalid','true')}
 $('generate').disabled=busy||!source||!ok;
 $('exportSource').disabled=!source||!ok;
}
function applyFactor(f,skip=''){
 if(!source||busy)return;
 if(!(f>0&&Number.isFinite(f))||scaledDimensions(source.size,f).some(x=>x>10000||!Number.isFinite(x))){validateDimension(false,skip);return}
 const changed=f!==modelScale;
 modelScale=f;
 validateDimension(true,skip);syncDimensions(skip);
 if(changed){
  if(result){clearResult();selectView('source',true);}
  else if(renderer&&view==='source'){group.scale.setScalar(modelScale);fit()}
  if(view==='source')stats(source,modelScale);
 }
}
function editDimension(axis){return applyFactor(dimensionFactor(source.size,axis,$('dim'+axes[axis]).value),'dim'+axes[axis])}
axes.forEach((axis,i)=>{
 const el=$('dim'+axis);
 el.addEventListener('input',()=>{if(source)editDimension(i)});
 el.addEventListener('blur',()=>{if(source){validateDimension(true);syncDimensions()}});
});
$('scale').addEventListener('input',()=>applyFactor(readPositive($('scale').value)/100,'scale'));
$('scale').addEventListener('blur',()=>{if(source){validateDimension(true);syncDimensions()}});
$('heightAxis').addEventListener('change',updateAxisLabels);
$('longestAxis').onclick=()=>{if(source){$('heightAxis').value=source.size.indexOf(Math.max(...source.size));updateAxisLabels()}};
$('resetScale').onclick=()=>applyFactor(1);
for(let [id,h] of [['height1',1000],['height15',1500],['height2',2000]])$(id).onclick=()=>{if(source)applyFactor(h/source.size[Number($('heightAxis').value)])};
function stats(m,f=1){$('dims').textContent=m.size.map(v=>(v*f).toFixed(1)).join(' × ')+' mm';$('tri').textContent=m.triangles.toLocaleString('pl-PL');$('vol').textContent=(m.volume*f*f*f/1000).toLocaleString('pl-PL',{maximumFractionDigits:1})+' cm³'}
function renderParts(){let el=$('parts');el.replaceChildren();parts.forEach((p,i)=>{let row=document.createElement('div');row.className='part-row'+(selected===i?' selected':'');let sw=document.createElement('i');sw.className='swatch';sw.style.background=colors[i%colors.length];let info=document.createElement('div');info.className='info';info.tabIndex=0;let strong=document.createElement('strong');strong.textContent='Segment '+String(p.id).padStart(2,'0');let small=document.createElement('small');small.textContent=p.size.map(x=>x.toFixed(1)).join(' × ')+' mm';info.append(strong,small);const click=()=>{view='result';selected=selected===i?-1:i;$('original').classList.remove('active');$('resultView').classList.add('active');$('explode').disabled=false;show(false);renderParts()};info.onclick=click;info.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();click()}};let dl=document.createElement('button');dl.textContent='STL';dl.onclick=()=>stlDownload(p,safe(sourceName)+'_'+String(p.id).padStart(2,'0')+'.stl');row.append(sw,info,dl);el.append(row)})}
function clearResult(){parts=[];result=null;$('shellInfo').hidden=true;$('markerInfo').hidden=true;$('resultView').disabled=true;$('zip').disabled=true;$('summary').innerHTML='<strong>—</strong><small>Wynik pojawi się po generowaniu</small>';$('explode').value=0;renderParts()}
async function importDemo(){
 setBusy(true);let kind=$('demo').value;
 if(kind!=='mary'){status('Tworzenie modelu przykładowego…');worker.postMessage({type:'demo',kind,name:$('demo').selectedOptions[0].textContent});return}
 status('Wczytywanie przykładowego STL — Mary (2,2 MB)…');
 try{
  const response=await fetch(new URL('./examples/Mary_demo.stl',import.meta.url));
  if(!response.ok)throw Error('HTTP '+response.status);
  const buffer=await response.arrayBuffer();
  status('Weryfikacja przykładowej siatki STL…');
  worker.postMessage({type:'import',buffer,name:'Mary_demo.stl — 1000 mm'},[buffer]);
 }catch(e){setBusy(false);status('Nie można pobrać przykładu Mary: '+e.message+'. Wybierz inny model lub wczytaj własny STL.',true)}
}
function loadFile(f){
 if(!f)return;if(busy)return status('Poczekaj na zakończenie bieżącej operacji.');
 if(f.size>MAX_STL_BYTES)return status('Plik ma '+(f.size/1e6).toFixed(1)+' MB. Limit wynosi 500 MB.',true);
 if(!f.size)return status('Wybrany plik jest pusty. Pobierz go lokalnie z Dysku Google i spróbuj ponownie.',true);
 setBusy(true);status('Odczyt '+f.name+' ('+(f.size/1e6).toFixed(1)+' MB)…');
 const reader=new FileReader();
 reader.onprogress=e=>{if(e.lengthComputable)status('Odczyt pliku: '+Math.round(e.loaded/e.total*100)+'% ('+(f.size/1e6).toFixed(1)+' MB)')};
 reader.onload=()=>{try{let buffer=reader.result;status('Weryfikacja siatki STL…');worker.postMessage({type:'import',buffer,name:f.name},[buffer])}catch(e){setBusy(false);status('Nie udało się przekazać pliku do silnika: '+e.message,true)}};
 reader.onerror=()=>{setBusy(false);status('Nie można odczytać pliku ('+(reader.error?.name||'błąd odczytu')+'). Pobierz plik z Dysku Google do folderu Pobrane i wybierz go ponownie.',true)};
 reader.onabort=()=>{setBusy(false);status('Odczyt przerwany.',true)};
 try{reader.readAsArrayBuffer(f)}catch(e){setBusy(false);status('Błąd odczytu: '+e.message,true)}
}
worker.onmessage=({data:d})=>{if(d.type==='ready'){$('engine').textContent='Silnik geometrii gotowy';$('engine').classList.add('ready');setBusy(false);importDemo();}else if(d.type==='source'){source=d.mesh;sourceName=d.name;clearResult();modelScale=1;validateDimension(true);syncDimensions();$('filename').textContent=sourceName;stats(source);$('exportSource').disabled=false;setBusy(false);status('Model zamknięty. Ustaw parametry i wygeneruj segmenty.');selectView('source');}else if(d.type==='result'){parts=d.parts;result=d;setBusy(false);$('zip').disabled=false;$('resultView').disabled=false;$('summary').replaceChildren();let v=document.createElement('strong');v.textContent=parts.length+' segmentów';let t=document.createElement('small');t.textContent='Siatka '+d.counts.join(' × ')+' • rozkrój zweryfikowany';if(d.alignment){let a=d.alignment;$('markerInfo').hidden=false;$('markerInfo').textContent=a.pairs.length+' par półkula/gniazdo • Ø '+formatDimension(a.radius*2)+' mm • '+a.missed.length+' styków z niepełnym pozycjonowaniem'+(a.missed.length?' (segmenty '+a.missed.map(m=>m.male+'–'+m.female+' ['+m.placed+'/'+m.requested+']').join(', ')+'). Sprawdź przed drukiem.':'.');$('markerInfo').classList.toggle('error',a.missed.length>0)}$('summary').append(v,t);$('explode').value=30;selectView('result');stats(d.model);if(d.shellInfo){let q=d.shellInfo,txt=q.method==='field'?'Skorupa adaptacyjna • krok '+q.pitch.toFixed(1)+' mm • przesunięcie pola '+(q.wall+q.margin).toFixed(1)+' mm (nie jest to gwarantowana grubość ścianki).':q.method==='exact'?'Skorupa wypukła • ścianka '+q.wall+' mm':'Skorupa z przesunięciem normalnych • grubość przybliżona '+q.wall+' mm'+(q.relaxed?' • lokalne dopasowanie '+q.relaxed+' wierzchołków':'');$('shellInfo').textContent=txt;$('shellInfo').hidden=false;}status(d.hollow?'Skorupa i podział zakończone. Sprawdź metodę i grubość przed drukiem.':'Podział zakończony. Zamknięte bryły gotowe do eksportu.');}else if(d.type==='progress')status(d.message);else if(d.type==='error'){setBusy(false);status(d.message,true)}};
worker.onerror=e=>{setBusy(false);status('Błąd uruchomienia silnika: '+e.message,true)};
$('generate').onclick=()=>{if(busy||!source||dimensionInvalid)return;let scale=modelScale,wall=Number($('wall').value),limit=Number($('limit').value);if(!(scale>0&&Number.isFinite(scale))||!(wall>=.5&&wall<=30)||scaledDimensions(source.size,scale).some(x=>x>10000))return status('Sprawdź wymiary modelu (do 10 m) lub grubość ścianki.',true);let markers=markerOptions();if(markers&&(!(markers.radius>=.5&&markers.radius<=8)||!(markers.clearance>=.1&&markers.clearance<=.6)||![2,3,4].includes(markers.count)))return status('Sprawdź średnicę półkul, luz i grubość ścianki (średnica rzeczywista min. 1 mm).',true);if(planDimensions(source.size,scale,effectiveLimit()).total>2048)return status('Podział przekracza limit 2048 pól. Zmniejsz wymiary modelu.',true);clearResult();selectView('source',false);stats(source,modelScale);setBusy(true);status('Obliczanie geometrii…');worker.postMessage({type:'generate',scale,wall,limit,hollow:$('hollow').checked,method:$('shellMethod').value,markers})};
$('loadDemo').onclick=importDemo;$('file').onchange=e=>{loadFile(e.target.files[0]);e.target.value=''};$('drop').ondragover=e=>{e.preventDefault();$('drop').style.borderColor='#fff'};$('drop').ondragleave=()=>{$('drop').style.borderColor=''};$('drop').ondrop=e=>{e.preventDefault();$('drop').style.borderColor='';loadFile(e.dataTransfer.files[0])};$('original').onclick=()=>{selectView('source');if(source)stats(source,modelScale)};$('resultView').onclick=()=>{selectView('result');if(result)stats(result.model)};$('fit').onclick=fit;$('explode').oninput=explode;$('limit').oninput=()=>{$('limitOut').value=$('limit').value+' mm';updatePlan()};$('exportSource').onclick=()=>{if(source)stlDownload(view==='result'&&result?result.model:source,safe(sourceName)+'_calosc.stl',view==='result'&&result?1:modelScale)};
$('zip').onclick=async()=>{if(!parts.length)return;try{$('zip').disabled=true;let zip=new JSZip();let local=$('local').checked;for(let p of parts)zip.file('STL/'+safe(sourceName)+'_'+String(p.id).padStart(2,'0')+'.stl',stlWrite(p,local));zip.file('montaz.json',JSON.stringify({name:sourceName,units:'mm',localCoordinates:local,hollow:result.hollow,scale:result.scale,shellInfo:result.shellInfo,alignment:result.alignment,parts:parts.map(p=>({id:p.id,cell:p.cell,origin:local?p.min:[0,0,0],size:p.size,volume:p.volume}))},null,2));let blob=await zip.generateAsync({type:'blob'});download(blob,safe(sourceName)+'_CORANO.zip');status('Pakiet ZIP przygotowany.')}catch(e){status(e.message,true)}finally{$('zip').disabled=false}};

for(let id of ['markers','markerDiameter','markerClearance','markerCount','hollow','wall'])$(id).addEventListener('change',()=>{if(result){clearResult();selectView('source');stats(source,modelScale)}updatePlan()});
