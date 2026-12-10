import {createAssetWorker} from '../shared/io/asset-store.js';
import {fetchAsset} from '../shared/io/asset-store.js';
import {loadStartupPrepared} from '../shared/io/startup-prepared.js';
import {createLoadingPresenter} from '../ui/loading-progress.js';
import {createLoadingTask} from '../shared/loading.js';
const loadingUI=createLoadingPresenter();
let loadingTask=null,loadingParts=new Map(),loadingCurrent=null;
function beginLoading(kind='other'){
 loadingCancelled=false;
 loadingTask=createLoadingTask(kind,{notify:()=>loadingUI.refresh(loadingTask)});loadingParts=new Map();loadingCurrent=null;
 const plan=kind==='initial'?['precomputed']:kind==='garment'?['garmentData','placement','physics']:['avatarData','garmentData','placement','physics'];
 for(const phase of plan)loadingParts.set(phase,loadingTask.child(phase));
 loadingTask.start();loadingUI.show(loadingTask,{cancel:()=>{loadingCancelled=true;}});
}
function loadingStage(phase){if(!loadingTask)return;let next=loadingParts.get(phase);if(!next&&loadingTask.kind==='initial'){next=loadingTask.child(phase);loadingParts.set(phase,next);}if(!next||next===loadingCurrent)return;loadingCurrent?.complete();loadingCurrent=next;next?.start();}
function endLoading(){loadingTask?.complete();loadingUI.hide();loadingTask=null;loadingCurrent=null;}

import {fittedIdentity,decodeFittedFile,defaultFittedFile} from '../shared/io/fitted-state.js';
import {settingsURL,saveSettingsURL} from '../shared/runtime-settings.js';
import {strainSettings} from '../ui/strain-map.js';
import {physicsSettings} from '../simulation/runtime-settings.js';
import {applyDefaultWalk} from '../avatar/loadAvatar/default-walk.js';
import {prepareBackdropPants} from '../garment/backdrop-pants.js';
import {rayHull as ray} from '../garment/hull-ray.js';
import {buildCollisionMesh,prepareMotionCollisionMesh,addHandEnvelopes,HAND_ENVELOPE_VERSION} from '../avatar/loadAvatar/collision-mesh.js';
import {restoreBackendControls,selectionFromURL,avatarFromURL} from '../shared/backend-navigation.js';
import {uiBridge} from '../ui/interface.js';
import {loadAvatar,meta,hullAt,sdfRaw,coreSDF,ZC,GAP} from '../avatar/loadAvatar/avatar.js';
import {readGarment,buildImportedGarment} from '../garment/garment-import.js';
import {prepareSimulationGarment} from '../garment/simulation-mesh.js';
import {preparePart} from '../garment/prepared-part.js';
import {clothSurfaceTopology} from '../collision/cloth-surface.js';
import {combineSelfTopology} from '../garment/prepared-part.js';
import {packGarments} from '../garment/blend.js';
import {SLOTS,SLOT_NAMES,DEFAULTS,discoverGarments,optionsFor,assetURL} from '../garment/wardrobe.js';
import {createCPURenderer} from '../render/cpu-renderer.js';
import {createCamera,bindControls,presentationView,actorRenderView,setStudioUpperMeshSource} from '../render/control.js';
import {createFitSettlement} from './fit-settlement.js';
import {bindPinching} from "../engine/interaction/selection.js";
const c=uiBridge.control,url=settingsURL(),canvas=uiBridge.viewport.canvas,camera=createCamera(),renderer=createCPURenderer(canvas,{software:url.searchParams.get('renderBackend')==='software',cacheBody:url.searchParams.get('cpuRenderCache')!=='off'});
bindControls(canvas,camera);restoreBackendControls(c);
let framedAvatar=null;let avatar,mesh,positions,worker,generation=0,busy=true,pending=false,running=false,walking=false,returningToRest=false,ticks=0,lastStats={},error=null,selection={...DEFAULTS},catalog=[],activeSlot=null,pantsPreset='cotton';
const fitSettlement=createFitSettlement(),runControl=document.getElementById('run');
let fitPhase='ready',fitAttempt=0;

const hasFitGarment=()=>mesh?.groups.some(group=>group.count>0&&!group.frozen&&!group.kinematic);
function setFitPhase(phase){
 if(fitPhase===phase)return;
 fitPhase=phase;
 fitAttempt++;
 fitSettlement.reset();
}
function publishFitPhase(){
 if(fitPhase==='fitting'&&!running)setFitPhase('paused');
 const phase=busy?'loading':error?'error':walking?'walking':returningToRest?'returning':!hasFitGarment()?'empty':fitPhase;
 if(runControl.dataset.studioFit!==phase)runControl.dataset.studioFit=phase;
}
setStudioUpperMeshSource(()=>{
 const group=mesh?.groups.find(entry=>entry.slot==='inner'&&entry.count>0);
 return group&&positions?{positions,group}:null;
});
let physicsReady=null,lazyCPUInit=null;
let fitIdentity=null,allowDefaultFit=false,fittedSource=null,loadingCancelled=false;
const preparedParts=new WeakMap();const docs=new Map(),requests=new Map();let requestId=0,dirty=true,lastTickStarted=-Infinity;
function settings(){return physicsSettings(c,url,{pantsPreset,quality:c('qualityTier').value});}
function lock(enabledFlag){busy=enabledFlag;if(!enabledFlag)endLoading();uiBridge.wardrobe.setLocked(enabledFlag);for(const lockIdentifier of ['run','reset','defaultAvatar','aPose','simulationSpacing','substeps','materialResponse','qualityTier'])c(lockIdentifier).disabled=enabledFlag;}
function status(){c('run').text=running?'PAUSE':'START';c('run').active=running;c('walk').active=walking;c('renderDevice').text=renderer.kind;c('status').text=busy?'CPU 준비 중':pending?'CPU 물리 계산 중':returningToRest?'걷기 전 자세로 돌아오는 중':running?'CPU 시뮬레이션 실행 중':ticks?'CPU 물리 계산 정지':'CPU 초기 배치 준비 완료';c('metrics').text=mesh?`물리 ${positions.length/4} 정점 · ${ticks} Tick · CPU 전체 파이프라인`:'';
 publishFitPhase();uiBridge.wardrobe.update(SLOTS.map(sLOTSItem=>{const cpuMainGroup=mesh?.groups.find(currentGroup=>currentGroup.slot===sLOTSItem),cpuMainItem=catalog.find(catalogItem=>catalogItem.id===selection[sLOTSItem]);return {slot:sLOTSItem,asset:cpuMainGroup?.asset||'',title:cpuMainGroup?.title||cpuMainItem?.title||'선택 없음',equipped:!!cpuMainGroup,empty:!selection[sLOTSItem],meta:cpuMainGroup?'CPU '+(cpuMainGroup.background?(cpuMainGroup.frozen?'고정 바지 · 충돌 유지':'독립 동작'):'theReal PCG')+' · '+cpuMainGroup.count.toLocaleString()+' verts':'클릭하여 선택'};}));}
function report(caughtFailure){const failedPreparation=!!loadingTask;if(loadingTask){if(caughtFailure.name==='AbortError')loadingTask.cancel();else loadingTask.fail();loadingUI.hide();loadingTask=null;loadingCurrent=null;}error=caughtFailure.stack||caughtFailure.message||String(caughtFailure);c('error').text=error;running=false;lock(false);status();if(failedPreparation&&caughtFailure.name!=='AbortError')loadingUI.fail();console.error(caughtFailure);}
function sendCPU(sendCPUType,sendCPUData={}){if(!worker)return Promise.reject(Error('CPU worker not initialized'));const sendCPUIdentifier=++requestId;return new Promise((resolvePromise,rejectPromise)=>{requests.set(sendCPUIdentifier,{resolve:resolvePromise,reject:rejectPromise});worker.postMessage({id:sendCPUIdentifier,type:sendCPUType,...sendCPUData});});}
async function ask(type,data={}){if(type!=='init'){if(lazyCPUInit){const init=lazyCPUInit;lazyCPUInit=null;physicsReady=init();}if(physicsReady)await physicsReady;}return sendCPU(type,data);}
async function readAvatar(avatarFile2){const avatarReader=new Worker(new URL('../avatar/loadAvatar/man-worker.js',import.meta.url),{type:'module'});try{const computedResult=await new Promise((resolvePromise,rejectPromise)=>{avatarReader.onmessage=({data:cpuMainDifference})=>{if(cpuMainDifference.error)rejectPromise(Error(cpuMainDifference.error));else if(cpuMainDifference.result)resolvePromise(cpuMainDifference.result);else c('importStatus').text=cpuMainDifference.progress;};avatarReader.onerror=caughtFailure=>rejectPromise(Error(caughtFailure.message));avatarReader.postMessage({file:avatarFile2,bodyBake:'cpu',pose:c('aPose').checked?'apose':'source'});});return await applyDefaultWalk(computedResult);}finally{avatarReader.terminate();}}
async function asset(entryName){const assetResponse=await fetchAsset(/\.garment$/i.test(entryName)?assetURL(entryName):'./assets/'+entryName);if(!assetResponse.ok)throw Error(entryName+' HTTP '+assetResponse.status);return new File([await assetResponse.blob()],entryName);}
async function garment(garmentItem){if(docs.has(garmentItem.id))return docs.get(garmentItem.id);const garmentDoc=await readGarment(await asset(garmentItem.path));docs.set(garmentItem.id,garmentDoc);return garmentDoc;}
function checkLoading(){if(loadingCancelled)throw new DOMException('착장 준비를 중지했습니다.','AbortError');}
async function rebuild({preserveUnchanged:rebuildPreserveUnchanged=false,changedSlot:rebuildChangedSlot=null}={}){const rebuildOldMesh=mesh,rebuildOldWalking=walking;let rebuildSnapshot=null;running=false;walking=false;returningToRest=false;setFitPhase('ready');pinch?.cancel();if(!loadingTask)beginLoading(rebuildChangedSlot?'garment':'other');lock(true);loadingStage('avatarData');await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
 if(pending){while(pending)await new Promise(cpuMainResult=>setTimeout(cpuMainResult,10));}if(rebuildPreserveUnchanged&&!error&&!rebuildOldWalking&&worker&&rebuildOldMesh)rebuildSnapshot=(await ask('snapshot')).snapshot;generation++;const rebuildRun=generation;worker?.terminate();for(const valueItem of requests.values())valueItem.reject(Error('Scene replaced'));requests.clear();await loadAvatar(avatar);if(!avatar.cpuStaticCollisionMesh)avatar.cpuStaticCollisionMesh=avatar.collisionMesh?.info?.skinPolicy?.startsWith('static only')?avatar.collisionMesh:buildCollisionMesh(avatar,{preserveSkin:false});if(avatar.cpuStaticCollisionMesh.info.handEnvelopeVersion!==HAND_ENVELOPE_VERSION)avatar.cpuStaticCollisionMesh=addHandEnvelopes(avatar,avatar.cpuStaticCollisionMesh);avatar.collisionMesh=avatar.cpuStaticCollisionMesh;if(url.searchParams.get('cpuSkinnedProxy')!=='off')prepareMotionCollisionMesh(avatar);if(!avatar.collisionMesh)avatar.collisionMesh=avatar.motionCollisionMesh||buildCollisionMesh(avatar,{preserveSkin:false});c('status').text='체형의 충돌 표면을 준비했어요';await new Promise(requestAnimationFrame);const componentValue=c('dispatchPlacement').value;uiBridge.setOptions('dispatchPlacement',[{label:'자동',value:'auto'},...(avatar.dispatches||[]).map(cpuMainPoint=>({label:cpuMainPoint.name,value:cpuMainPoint.name}))]);if((avatar.dispatches||[]).some(cpuMainPoint=>cpuMainPoint.name===componentValue))c('dispatchPlacement').value=componentValue;
 loadingStage('garmentData');const garmentEntries=SLOTS.map(slot=>catalog.find(item=>item.id===selection[slot])).filter(entry=>entry?.kind==='asset');let loadedGarments=0;loadingCurrent?.progress(0,garmentEntries.length);for(const entry of garmentEntries){await garment(entry);loadingCurrent?.progress(++loadedGarments,garmentEntries.length);checkLoading();}
 loadingStage('placement');await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));const rebuildParts=[];let rebuildPrepared=preparedParts.get(avatar);if(!rebuildPrepared){rebuildPrepared=new Map();preparedParts.set(avatar,rebuildPrepared);}for(const sLOTSItem of SLOTS){const rebuildItem=catalog.find(catalogItem=>catalogItem.id===selection[sLOTSItem]);if(!rebuildItem)continue;const rebuildPartKey=JSON.stringify([sLOTSItem,rebuildItem.id,...['simulationSpacing','sourceMaterial','constraintModel','dispatchPlacement','pantsHem','legHem'].map(cpuMainIdentifier=>c(cpuMainIdentifier).value),c('initialPlacementGuard').checked]);const rebuildCached=rebuildPrepared.get(rebuildPartKey);let rebuildPart;if(rebuildCached)rebuildPart={...rebuildCached};else{
  c('status').text=(sLOTSItem==='inner'?'상의':'바지')+'를 체형에 맞춰 배치하고 있어요';await new Promise(requestAnimationFrame);if(rebuildItem.kind==='asset'){const rebuildDoc=await garment(rebuildItem);rebuildPart=buildImportedGarment(prepareSimulationGarment(rebuildDoc,{spacing:+c('simulationSpacing').value}),avatar,{protect:c('initialPlacementGuard').checked,sdf:sdfRaw});preparePart(rebuildPart,c('constraintModel').value==='triangle',c('sourceMaterial').value==='garment');}
  else if(rebuildItem.kind==='pants'){rebuildPart=await prepareBackdropPants(avatar,{hem:+c('pantsHem').value,legHem:+c('legHem').value,triangleMode:c('constraintModel').value==='triangle',density:true},cpuMainPoint=>{c('status').text='배경 바지 형상 준비 · '+cpuMainPoint.tick;});}
  else throw Error('Unsupported garment kind: '+rebuildItem.kind);
  rebuildPrepared.set(rebuildPartKey,rebuildPart);}
  Object.assign(rebuildPart,{slot:sLOTSItem,title:rebuildItem.title,asset:rebuildItem.id});rebuildParts.push(rebuildPart);
 }
 checkLoading();mesh=packGarments(rebuildParts,cpuMainPoint=>cpuMainPoint.prepared.material);let rebuildInitialState=null;
 if(rebuildSnapshot){rebuildInitialState={prev:mesh.p.slice(),vel:new Float32Array(mesh.p.length)};for(const currentGroup of mesh.groups){if(currentGroup.slot===rebuildChangedSlot)continue;const rebuildOld=rebuildOldMesh.groups.find(currentGroup2=>currentGroup2.slot===currentGroup.slot&&currentGroup2.asset===currentGroup.asset&&currentGroup2.count===currentGroup.count),savedState=rebuildSnapshot.groups.find(currentGroup2=>currentGroup2.slot===currentGroup.slot);if(!rebuildOld||!savedState)continue;let rebuildSame=true;for(let rebuildIndex=0;rebuildIndex<currentGroup.count*4;rebuildIndex++)if(rebuildOldMesh.r[4*rebuildOld.start+rebuildIndex]!==mesh.r[4*currentGroup.start+rebuildIndex]){rebuildSame=false;break;}if(!rebuildSame)continue;mesh.p.set(positions.subarray(4*rebuildOld.start,4*(rebuildOld.start+rebuildOld.count)),4*currentGroup.start);rebuildInitialState.prev.set(rebuildSnapshot.prev.subarray(4*rebuildOld.start,4*(rebuildOld.start+rebuildOld.count)),4*currentGroup.start);rebuildInitialState.vel.set(rebuildSnapshot.vel.subarray(4*rebuildOld.start,4*(rebuildOld.start+rebuildOld.count)),4*currentGroup.start);currentGroup.weldPairs=savedState.weldPairs;currentGroup.weldCandidates=savedState.weldCandidates;if(savedState.frozen!==undefined)currentGroup.frozen=savedState.frozen;}}
 c('status').text='옷의 색상과 화면을 준비하고 있어요';await new Promise(requestAnimationFrame);positions=mesh.p.slice();renderer.setScene(avatar,mesh);if(framedAvatar!==avatar){const avatarVertices=avatar.vertices,rebuildLowerBound=[Infinity,Infinity,Infinity],rebuildUpperBound=[-Infinity,-Infinity,-Infinity];for(let vertexIndex=0;vertexIndex<avatarVertices.length;vertexIndex+=6)for(let rebuildComponentIndex=0;rebuildComponentIndex<3;rebuildComponentIndex++){rebuildLowerBound[rebuildComponentIndex]=Math.min(rebuildLowerBound[rebuildComponentIndex],avatarVertices[vertexIndex+rebuildComponentIndex]);rebuildUpperBound[rebuildComponentIndex]=Math.max(rebuildUpperBound[rebuildComponentIndex],avatarVertices[vertexIndex+rebuildComponentIndex]);}const rebuildHeight=rebuildUpperBound[1]-rebuildLowerBound[1],rebuildAspect=Math.max(.1,canvas.clientWidth/Math.max(1,canvas.clientHeight));camera.target=[(rebuildLowerBound[0]+rebuildUpperBound[0])/2,rebuildLowerBound[1]+rebuildHeight*.52,(rebuildLowerBound[2]+rebuildUpperBound[2])/2];camera.distance=Math.max(rebuildHeight,(rebuildUpperBound[0]-rebuildLowerBound[0])/rebuildAspect)/(2*Math.tan(25*Math.PI/180))*1.05;framedAvatar=avatar;}
 fitIdentity=await currentFitIdentity();canvas.dataset.fitIdentity=fitIdentity;canvas.dataset.fitSettings=JSON.stringify(settings());
 const rebuildSelf=combineSelfTopology(rebuildParts),rebuildTop=clothSurfaceTopology(mesh,rebuildSelf.data);mesh.recoveryMask=rebuildTop?new Uint8Array(rebuildTop.data.subarray(rebuildTop.data[7],rebuildTop.data[7]+mesh.p.length/4)):new Uint8Array(mesh.p.length/4);const rebuildCpuMesh={...mesh,display:null,preparedParts:rebuildParts.map(partItem=>({p:partItem.p,prepared:{self:partItem.prepared.self}})),groups:mesh.groups.map(currentGroup=>({...currentGroup,appearance:null}))};
 checkLoading();loadingStage('physics');makeCPUWorker();
 c('status').text='CPU 착장 계산을 준비하고 있어요';await new Promise(requestAnimationFrame);await ask('init',{avatar,mesh:rebuildCpuMesh,settings:{...settings(),releaseDiagnostics:false},initialState:rebuildInitialState});ticks=0;fittedSource=null;if(allowDefaultFit){allowDefaultFit=false;const fitURL=await defaultFittedFile();if(fitURL)try{const response=await fetchAsset(fitURL);if(!response.ok)throw Error('기본 착장 파일 HTTP '+response.status);const fitted=await decodeFittedFile(await response.arrayBuffer(),fitIdentity,mesh);await ask('restoreFit',{state:fitted.state});fittedSource='base.fitted.bin.gz';canvas.dataset.fittedSource=fittedSource;canvas.dataset.fittedTicks=String(fitted.state.ticks);}catch(error){console.warn('기본 착장 불러오기 실패; 초기 배치를 사용합니다.',error);}}error=null;c('error').text='';c('walk').disabled=!avatar.preparedClip&&!avatar.walk;c('appearanceStatus').text='원본 색상·텍스처 · CPU 물리';lock(false);dirty=true;status();
}
async function tick(){
 if(busy||pending)return;
 const attempt=fitAttempt,startedWithPinch=pinchState.size>0||pinch.selecting;
 pending=true;status();
 try{
  const sample=await ask('tick',{walking});
  if(returningToRest&&!walking&&sample.pose&&!sample.pose.active){returningToRest=false;running=false;}
  if(running&&!busy&&fitPhase==='fitting'&&attempt===fitAttempt&&!walking&&!returningToRest){
   if(startedWithPinch||pinchState.size||pinch.selecting||sample.pose?.active)fitSettlement.reset();
   else if(fitSettlement.observe(positions,mesh.groups,sample.time)){running=false;setFitPhase('complete');}
  }
  paint();
 }catch(cause){report(cause);}finally{pending=false;status();}
}
const pinchState={size:0,setSelection(cpuMainSelection){this.size=cpuMainSelection.ids.length;void ask('pinch',{selection:cpuMainSelection}).catch(report);},addMove(cpuMainMove){void ask('movePinch',{move:cpuMainMove}).catch(report);},clear(){this.size=0;if(worker)void ask('pinch',{selection:null}).catch(report);}};
const pinch=bindPinching(canvas,{camera,getCamera:()=>actorRenderView(presentationView(camera)),getScene:()=>mesh?{mesh,state:pinchState}:null,canPick:()=>!busy&&c('pinchingEnabled').checked,readPositions:async()=>positions,radius:()=>+c('pinchingRadius').value,falloffA:()=>+c('pinchingFalloff').value,onStatus:cpuMainText=>{c('pinchingStatus').text=cpuMainText;}});
function paint(){if(dirty){const paintView=presentationView(camera);renderer.render(actorRenderView(paintView),{strain:strainSettings(c),color:c('sourceColor').checked,images:c('sourceTextures').checked,lowerStyle:+c('pantsStyle').value,lowerColor:c('pantsCustomColor').checked?c('pantsColor').value:'#34465c',clear:uiBridge.viewport.clearColor,bodyColor:uiBridge.viewport.avatarMaterial.color,roomLighting:document.body.dataset.ui==='studio'&&uiBridge.viewport.lighting.enabled});if(canvas.dataset.magnifier==='true')canvas.dispatchEvent(new CustomEvent('vto:rendered',{detail:{renderMagnifier:(target,region)=>renderer.renderMagnifier(target,region)}}));dirty=false;}}


function frame(frameNow){try{paint();if(running&&!pending&&!busy&&frameNow-lastTickStarted>=settings().frameTime*1000){lastTickStarted=frameNow;void tick();}}catch(caughtFailure){report(caughtFailure);}requestAnimationFrame(frame);}

document.addEventListener('vto:avatar-create',()=>{running=false;status();});
document.addEventListener('input',()=>{dirty=true;});
canvas.addEventListener('vto:presentation-change',()=>{dirty=true;});
canvas.addEventListener('pointermove',()=>{dirty=true;});canvas.addEventListener('wheel',()=>{dirty=true;});new ResizeObserver(()=>{dirty=true;}).observe(canvas);
for(const cpuMainIdentifier of ['sourceColor','sourceTextures','pantsCustomColor','pantsColor','pantsStyle'])document.getElementById(cpuMainIdentifier).addEventListener('input',()=>{dirty=true;});
document.getElementById('studioAvatar')?.addEventListener('click',()=>{running=false;status();},{capture:true});
c('run').onClick=()=>{
 if(busy)return;
 if(!walking&&!returningToRest){
  if(!running&&!hasFitGarment())return;
  setFitPhase(running?'paused':'fitting');
 }
 running=!running;status();
};
c('reset').onClick=()=>void rebuild().catch(report);
c('walk').onClick=()=>{setFitPhase('ready');walking=!walking;returningToRest=!walking;running=true;status();};
for(const cpuMainIdentifier of ['pantsHem','legHem','simulationSpacing','constraintModel','initialPlacementGuard','sourceMaterial','dispatchPlacement','substeps'])c(cpuMainIdentifier).onChange=()=>void rebuild().catch(report);
c('materialResponse').onChange=()=>{const cpuMainComponentU=settingsURL();cpuMainComponentU.searchParams.set('materialResponse',c('materialResponse').value);saveSettingsURL(cpuMainComponentU);void ask('configure',{settings:settings()}).catch(report);};
for(const cpuMainIdentifier of ['timeControl','contactRounds','clothContactRounds','clothContact','selfContact','clothEdgeCCD'])c(cpuMainIdentifier).onChange=()=>void ask('configure',{settings:settings()}).catch(report);

for(const sLOTSItem of SLOTS)uiBridge.wardrobe.onOpen(sLOTSItem,()=>{if(busy)return;activeSlot=sLOTSItem;c('wardrobeDialogTitle').text=SLOT_NAMES[sLOTSItem];uiBridge.wardrobe.options([{id:null,title:'선택 없음',kind:'none'},...optionsFor(catalog,sLOTSItem)].map(cpuMainItem=>({title:cpuMainItem.title,selected:selection[sLOTSItem]===cpuMainItem.id,meta:cpuMainItem.kind==='asset'?'원본 2D 패턴':'생성 메쉬',choose:async()=>{if(busy)return;if(selection[activeSlot]===cpuMainItem.id){uiBridge.wardrobe.picker.close();return;}if(document.body.dataset.ui==='studio')uiBridge.wardrobe.picker.close();const cpuMainChangedSlot=activeSlot;selection={...selection,[activeSlot]:cpuMainItem.id};try{await rebuild({preserveUnchanged:true,changedSlot:cpuMainChangedSlot});uiBridge.wardrobe.picker.close();}catch(caughtFailure){report(caughtFailure);}}})));uiBridge.wardrobe.picker.show();});
let avatarFile=null,avatarPath=avatarFromURL();
document.addEventListener('vto:avatar-editor-request',({detail})=>{
 if(!avatar||typeof detail?.respond!=='function')return;
 const state=avatar.editorState;
 const source=state?null:{vertices:Float32Array.from({length:avatar.vertices.length/2},(_,i)=>avatar.vertices[6*Math.floor(i/3)+i%3]),faces:avatar.indices,rig:avatar.rig};
 detail.respond({state,source});
});
                                                                                             
document.addEventListener('vto:avatar-created',async({detail})=>{
 if(busy||!(detail?.bytes instanceof ArrayBuffer)||!detail.bytes.byteLength||typeof detail.name!=='string')return;
 const generated=new File([detail.bytes],detail.name,{type:'application/octet-stream'});
 beginLoading('avatar');loadingStage('avatarData');lock(true);
 try{avatar=await readAvatar(generated);avatarFile=generated;avatarPath=generated.name;await rebuild();c('importStatus').text=generated.name;}
 catch(error){report(error);}
});
c('aPose').onChange=async()=>{if(busy)return;beginLoading('avatar');loadingStage('avatarData');lock(true);try{avatar=await readAvatar(avatarFile||await asset(avatarPath));await rebuild();}catch(caughtFailure){report(caughtFailure);}};
function makeCPUWorker(){const cPUWorkerRun=generation;physicsReady=null;lazyCPUInit=null;worker=createAssetWorker(new URL('../simulation/cpu-runtime-worker.js',import.meta.url),{type:'module'});worker.onmessage=({data:cpuMainDifference})=>{const cpuMainPoint=requests.get(cpuMainDifference.id);if(!cpuMainPoint)return;requests.delete(cpuMainDifference.id);if(cpuMainDifference.error){cpuMainPoint.reject(Error(cpuMainDifference.error));return;}if(cPUWorkerRun===generation){if(cpuMainDifference.p){positions=cpuMainDifference.p;renderer.update(cpuMainDifference.p,cpuMainDifference.body);dirty=true;}if(cpuMainDifference.result.ticks!==undefined)ticks=cpuMainDifference.result.ticks;lastStats={...lastStats,...cpuMainDifference.result};for(const cpuMainState of cpuMainDifference.result.backdrop||[]){const cpuMainGroup=mesh.groups.find(currentGroup=>currentGroup.slot===cpuMainState.slot);if(cpuMainGroup)cpuMainGroup.frozen=cpuMainState.frozen;}}cpuMainPoint.resolve(cpuMainDifference.result);};worker.onerror=caughtFailure=>{for(const valueItem of requests.values())valueItem.reject(Error(caughtFailure.message));requests.clear();report(Error(caughtFailure.message));};}
async function showPreparedStartup(startup){
 generation++;const revision=generation;worker?.terminate();for(const job of requests.values())job.reject(Error('Scene replaced'));requests.clear();
 avatar=startup.avatar;mesh=startup.mesh;positions=startup.fitState.p.slice();fitIdentity=startup.fitIdentity;ticks=startup.fitState.ticks;fittedSource='base.fitted.bin.gz';
 running=false;walking=false;returningToRest=false;setFitPhase('ready');error=null;c('error').text='';
 await loadAvatar(avatar);renderer.setScene(avatar,mesh);renderer.update(positions);makeCPUWorker();
 const workerMesh=startup.workerMesh;
 lazyCPUInit=()=>sendCPU('init',{avatar,mesh:workerMesh,settings:{...settings(),releaseDiagnostics:false},fitState:startup.fitState});
 canvas.dataset.fittedSource=fittedSource;canvas.dataset.fittedTicks=String(ticks);canvas.dataset.preparedStartup='true';
 canvas.dataset.startupMs=String(Math.round(performance.now()-startupStarted));
 camera.target=[0,.92,0];camera.distance=2.5;framedAvatar=avatar;
 lastStats={pose:{active:false,playing:false,returning:false,amount:0}};
 c('walk').disabled=!avatar.preparedClip&&!avatar.walk;c('appearanceStatus').text='원본 색상·텍스처 · 저장 착장';c('importStatus').text='maker-default.man · 저장된 착장';
 lock(false);dirty=true;status();paint();
}
let startupStarted=performance.now();
async function defaults(){lock(true);loadingCancelled=false;beginLoading('initial');loadingStage('precomputed');try{
 catalog=await discoverGarments();selection=selectionFromURL(DEFAULTS,catalog);avatarPath=avatarFromURL();
 const options={spacing:+c('simulationSpacing').value,sourceMaterial:c('sourceMaterial').value,constraintModel:c('constraintModel').value,dispatchPlacement:c('dispatchPlacement').value,guard:c('initialPlacementGuard').checked,pantsHem:+c('pantsHem').value,legHem:+c('legHem').value};
 let startup=null;
 if(avatarPath==='maker-default.man'&&c('aPose').checked&&JSON.stringify(selection)===JSON.stringify(DEFAULTS))try{startup=await loadStartupPrepared(options,(completed,total)=>loadingParts.get('precomputed')?.progress(completed,total));}catch(error){console.warn('준비 파일 대신 원본 에셋을 사용합니다.',error);}
 checkLoading();
 if(startup?.fitState&&c('qualityTier').value==='medium'&&settings().materialResponse==='linear'&&settings().initialSteps===10){try{loadingStage('display');await showPreparedStartup(startup);return;}catch(error){console.warn('저장 착장 표시 실패: 기존 준비 경로를 사용합니다.',error);startup=null;worker?.terminate();physicsReady=null;lazyCPUInit=null;lock(true);}}
 loadingStage('avatarData');if(startup){avatar=startup.avatar;const parts=new Map();for(const part of startup.parts){const key=JSON.stringify([part.slot,part.asset,...['simulationSpacing','sourceMaterial','constraintModel','dispatchPlacement','pantsHem','legHem'].map(id=>c(id).value),c('initialPlacementGuard').checked]);parts.set(key,part);}preparedParts.set(avatar,parts);}
 else avatar=await readAvatar(await asset(avatarPath));
 checkLoading();avatarFile=null;allowDefaultFit=true;await rebuild();c('importStatus').text=avatarPath+(startup?' · 준비 파일':' · CPU');
 }catch(error){report(error);}}
c('defaultAvatar').onClick=()=>{const cpuMainComponentU=settingsURL();for(const lookupKey of ['avatar','inner','outer','lower','aPose','dispatchPlacement'])cpuMainComponentU.searchParams.delete(lookupKey);saveSettingsURL(cpuMainComponentU);void defaults();};c('substeps').value=url.searchParams.get('substeps')||'10';c('simulationSpacing').value = '20';
async function currentFitIdentity(){return fittedIdentity(avatar,mesh,selection,settings(),Object.fromEntries(['simulationSpacing','sourceMaterial','constraintModel','dispatchPlacement','initialPlacementGuard','pantsHem','legHem','aPose'].map(id=>[id,id==='initialPlacementGuard'||id==='aPose'?c(id).checked:c(id).value])));}
requestAnimationFrame(frame);await defaults();
