import {makeSeatBinding} from '../../garment/backdrop-binding.js';
import {nearestTree} from '../../simulation/garment-motion.js';
import {createRestPoseBlend} from './rest-pose-blend.js';
import {packStaticCollisionGrid} from './collision-grid.js';
export function identity(identityElementCount){const identityFirst=new Float32Array(identityElementCount*12);for(let elementIndex=0;elementIndex<identityElementCount;elementIndex++)identityFirst.set([1,0,0,0,0,1,0,0,0,0,1,0],elementIndex*12);return identityFirst;}
function applyPacked(outputBuffer,dataOffset,packedPoint,packedCoordX,packedCoordY,packedCoordZ,skeletonBones){
 let packedFirst=0,packedSecond=0,packedComponent=0,packedSw=0;
 for(let packedComponentIndex=0;packedComponentIndex<4;packedComponentIndex++){const packedWeight=((packedPoint[1]>>>(8*packedComponentIndex))&255)/255;if(!packedWeight)continue;const packedInnerIndex=((packedPoint[0]>>>(8*packedComponentIndex))&255)*12;
 packedFirst+=packedWeight*(skeletonBones[packedInnerIndex]*packedCoordX+skeletonBones[packedInnerIndex+1]*packedCoordY+skeletonBones[packedInnerIndex+2]*packedCoordZ+skeletonBones[packedInnerIndex+3]);packedSecond+=packedWeight*(skeletonBones[packedInnerIndex+4]*packedCoordX+skeletonBones[packedInnerIndex+5]*packedCoordY+skeletonBones[packedInnerIndex+6]*packedCoordZ+skeletonBones[packedInnerIndex+7]);packedComponent+=packedWeight*(skeletonBones[packedInnerIndex+8]*packedCoordX+skeletonBones[packedInnerIndex+9]*packedCoordY+skeletonBones[packedInnerIndex+10]*packedCoordZ+skeletonBones[packedInnerIndex+11]);packedSw+=packedWeight;}
 outputBuffer[dataOffset]=packedSw?packedFirst:packedCoordX;outputBuffer[dataOffset+1]=packedSw?packedSecond:packedCoordY;outputBuffer[dataOffset+2]=packedSw?packedComponent:packedCoordZ;outputBuffer[dataOffset+3]=1;
}
export function createMotion(targetAvatar,{preferStaticCollision:motionPreferStaticCollision=false}={}){
 if(!targetAvatar.collisionMesh)return createMotionMesh(targetAvatar);
 const motionMesh=createMotionMesh({...targetAvatar,collisionHash:false});
 const motionMovingProxy=(targetAvatar.motionCollisionMesh?.info.motionCompatible||targetAvatar.motionCollisionMesh?.info.skinPolicy==='identical packed weights only')?createMotionMesh({...targetAvatar,...targetAvatar.motionCollisionMesh,preparedMotion:targetAvatar.motionCollisionMesh.preparedMotion||null}):null;


 const motionSource=targetAvatar.motionCollisionMesh?.sourceIds,motionPv=targetAvatar.motionCollisionMesh?.vertices,motionPk=targetAvatar.motionCollisionMesh?.packed;
 const motionSourceMap=motionMovingProxy&&motionSource?.length===motionMovingProxy.n&&motionSource.every((sourceItem,sourceIndex)=>sourceItem<motionMesh.n&&[0,1,2].every(motionComponentIndex=>motionPv[6*sourceIndex+motionComponentIndex]===targetAvatar.vertices[6*sourceItem+motionComponentIndex])&&motionPk[2*sourceIndex]===targetAvatar.packed[2*sourceItem]&&motionPk[2*sourceIndex+1]===targetAvatar.packed[2*sourceItem+1])?motionSource:null;
 const motionProxy=(!motionPreferStaticCollision&&motionMovingProxy)||createMotionMesh({...targetAvatar,...targetAvatar.collisionMesh,preparedMotion:targetAvatar.collisionMesh.preparedMotion||null});let isActive=motionProxy,motionTopologyVersion=0,motionForceFull=false;


 const nodeList=new Float32Array(motionMesh.nodes.length),motionTriangle=new Uint32Array(Math.max(motionMesh.tri.length,motionProxy.tri.length)),motionPosed=new Float32Array(motionMesh.posed.length);
 function copy(copyTopology){nodeList.set(isActive.nodes);motionPosed.set(isActive.posed);if(copyTopology){motionTriangle.set(isActive.tri);motionTopologyVersion++;}}
 copy(true);
 return {nodes:nodeList,tri:motionTriangle,posed:motionPosed,get renderPosed(){return motionMesh.posed;},get renderCount(){return motionMesh.n;},get hashOffset(){return isActive.hashOffset;},get n(){return isActive.n;},get winding(){return isActive.winding;},get topologyVersion(){return motionTopologyVersion;},get collisionInfo(){return {...(isActive===motionMovingProxy?targetAvatar.motionCollisionMesh.info:targetAvatar.collisionMesh.info),mode:isActive===motionMovingProxy?'skinned-proxy':isActive===motionProxy?'static-proxy':motionForceFull?'full-reference':'full-animation',activeVertices:isActive.n,grid:isActive.gridInfo};},
  setCollisionDetail(motionLevel){if(!['full','proxy'].includes(motionLevel))throw Error('Invalid collision detail');motionForceFull=motionLevel==='full';},setupPins:(...args)=>motionMesh.setupPins(...args),get bones(){return motionMesh.bones;},get pins(){return motionMesh.pins;},setClip:motionComponent=>motionMesh.setClip(motionComponent),
  update(motionFraction,motionAmount,motionTiming=null,motionSkipRefit=false){const motionNext=motionForceFull?motionMesh:motionPreferStaticCollision&&motionAmount===0?motionProxy:motionMovingProxy||(motionAmount===0?motionProxy:motionMesh),hasChanged=isActive!==motionNext;if(hasChanged&&motionNext===motionProxy&&(!motionMovingProxy||motionPreferStaticCollision))motionMesh.update(0,0);isActive=motionNext;let skeletonBones;if(isActive===motionMovingProxy){skeletonBones=motionMesh.update(motionFraction,motionAmount,motionTiming,true);if(motionSourceMap)motionMovingProxy.updateFromSurface(motionMesh,motionSourceMap,motionTiming,motionSkipRefit);else motionMovingProxy.updateFromBones(skeletonBones,motionTiming,motionSkipRefit);}else skeletonBones=isActive.update(motionFraction,motionAmount,motionTiming,motionSkipRefit);copy(hasChanged);return skeletonBones;}
 };
}
export function createMotionMesh(targetAvatar){
 const {vertices:motionMeshVertices,indices:elementIndices,packed:motionMeshPacked}=targetAvatar,motionMeshElementCount=motionMeshVertices.length/6,motionMeshFraction=elementIndices.length/3,avatarPreparedMotion=targetAvatar.preparedMotion;
 const motionMeshRest=avatarPreparedMotion?.rest||new Float32Array(motionMeshElementCount*4),motionMeshCurrent=new Float32Array(motionMeshElementCount*4),motionMeshOld=new Float32Array(motionMeshElementCount*4),motionMeshPosed=new Float32Array(motionMeshElementCount*8);
 let motionMeshVolume=avatarPreparedMotion?.winding||0;if(!avatarPreparedMotion?.rest)for(let elementIndex=0;elementIndex<motionMeshElementCount;elementIndex++){motionMeshRest.set([motionMeshVertices[6*elementIndex],motionMeshVertices[6*elementIndex+1],motionMeshVertices[6*elementIndex+2],1],4*elementIndex);}
 if(!avatarPreparedMotion?.rest)for(let indexIndex=0;indexIndex<elementIndices.length;indexIndex+=3){const motionMeshFirst=4*elementIndices[indexIndex],motionMeshSecond=4*elementIndices[indexIndex+1],motionMeshComponent=4*elementIndices[indexIndex+2];motionMeshVolume+=motionMeshRest[motionMeshFirst]*(motionMeshRest[motionMeshSecond+1]*motionMeshRest[motionMeshComponent+2]-motionMeshRest[motionMeshSecond+2]*motionMeshRest[motionMeshComponent+1])+motionMeshRest[motionMeshFirst+1]*(motionMeshRest[motionMeshSecond+2]*motionMeshRest[motionMeshComponent]-motionMeshRest[motionMeshSecond]*motionMeshRest[motionMeshComponent+2])+motionMeshRest[motionMeshFirst+2]*(motionMeshRest[motionMeshSecond]*motionMeshRest[motionMeshComponent+1]-motionMeshRest[motionMeshSecond+1]*motionMeshRest[motionMeshComponent]);}
 motionMeshCurrent.set(motionMeshRest);motionMeshOld.set(motionMeshRest);motionMeshPosed.set(motionMeshRest);motionMeshPosed.set(motionMeshRest,motionMeshElementCount*4);
 const motionMeshCent=avatarPreparedMotion?null:new Float32Array(motionMeshFraction*3),motionMeshOrder=avatarPreparedMotion?null:Array.from({length:motionMeshFraction},(motionUnused,motionIndex)=>motionIndex),motionMeshList=avatarPreparedMotion?avatarPreparedMotion.list:[],motionMeshTris=[];
 if(!avatarPreparedMotion)for(let fractionIndex=0;fractionIndex<motionMeshFraction;fractionIndex++)for(let motionMeshComponentIndex=0;motionMeshComponentIndex<3;motionMeshComponentIndex++)motionMeshCent[3*fractionIndex+motionMeshComponentIndex]=(motionMeshRest[4*elementIndices[3*fractionIndex]+motionMeshComponentIndex]+motionMeshRest[4*elementIndices[3*fractionIndex+1]+motionMeshComponentIndex]+motionMeshRest[4*elementIndices[3*fractionIndex+2]+motionMeshComponentIndex])/3;
 function build(buildIdentifiers){const listLength=motionMeshList.length,treeNode={left:-1,right:-1,start:0,count:0};motionMeshList.push(treeNode);
  if(buildIdentifiers.length<=8){treeNode.start=motionMeshTris.length/4;treeNode.count=buildIdentifiers.length;for(const elementId of buildIdentifiers)motionMeshTris.push(elementIndices[3*elementId],elementIndices[3*elementId+1],elementIndices[3*elementId+2],0);return listLength;}
  const buildLowerBound=[Infinity,Infinity,Infinity],buildUpperBound=[-Infinity,-Infinity,-Infinity];for(const elementId of buildIdentifiers)for(let buildComponentIndex=0;buildComponentIndex<3;buildComponentIndex++){buildLowerBound[buildComponentIndex]=Math.min(buildLowerBound[buildComponentIndex],motionMeshCent[3*elementId+buildComponentIndex]);buildUpperBound[buildComponentIndex]=Math.max(buildUpperBound[buildComponentIndex],motionMeshCent[3*elementId+buildComponentIndex]);}
  const buildExt=buildUpperBound.map((upperBoundItem,upperBoundIndex)=>upperBoundItem-buildLowerBound[upperBoundIndex]),buildAxis=buildExt.indexOf(Math.max(...buildExt));buildIdentifiers.sort((motionFirst,motionSecond)=>motionMeshCent[3*motionFirst+buildAxis]-motionMeshCent[3*motionSecond+buildAxis]);const buildMiddle=buildIdentifiers.length>>1;treeNode.left=build(buildIdentifiers.slice(0,buildMiddle));treeNode.right=build(buildIdentifiers.slice(buildMiddle));return listLength;
 }
 if(!avatarPreparedMotion)build(motionMeshOrder);const nodeList=avatarPreparedMotion?.nodes?.slice()||new Float32Array(motionMeshList.length*8),motionMeshSourceTri=avatarPreparedMotion?avatarPreparedMotion.sourceTri:new Uint32Array(motionMeshTris),motionMeshGrid=targetAvatar.collisionHash?packStaticCollisionGrid(motionMeshRest,motionMeshSourceTri):null,motionMeshTriangle=motionMeshGrid?.data||motionMeshSourceTri;
 function refit(){
  for(let refitIndex=motionMeshList.length-1;refitIndex>=0;refitIndex--){const listEntry=motionMeshList[refitIndex],refitComponentIndex=8*refitIndex;let refitLx=Infinity,refitLy=Infinity,refitLz=Infinity,refitHx=-Infinity,refitHy=-Infinity,refitHz=-Infinity;
   if(listEntry.count){for(let sampleStart=listEntry.start;sampleStart<listEntry.start+listEntry.count;sampleStart++)for(let refitFirst=0;refitFirst<3;refitFirst++){const refitPoint=motionMeshTriangle[4*sampleStart+refitFirst]*4;refitLx=Math.min(refitLx,motionMeshCurrent[refitPoint],motionMeshOld[refitPoint]);refitLy=Math.min(refitLy,motionMeshCurrent[refitPoint+1],motionMeshOld[refitPoint+1]);refitLz=Math.min(refitLz,motionMeshCurrent[refitPoint+2],motionMeshOld[refitPoint+2]);refitHx=Math.max(refitHx,motionMeshCurrent[refitPoint],motionMeshOld[refitPoint]);refitHy=Math.max(refitHy,motionMeshCurrent[refitPoint+1],motionMeshOld[refitPoint+1]);refitHz=Math.max(refitHz,motionMeshCurrent[refitPoint+2],motionMeshOld[refitPoint+2]);}
    nodeList.set([refitLx,refitLy,refitLz,-listEntry.count,refitHx,refitHy,refitHz,listEntry.start],refitComponentIndex);
   }else{const refitFirst=8*listEntry.left,refitSecond=8*listEntry.right;nodeList.set([Math.min(nodeList[refitFirst],nodeList[refitSecond]),Math.min(nodeList[refitFirst+1],nodeList[refitSecond+1]),Math.min(nodeList[refitFirst+2],nodeList[refitSecond+2]),listEntry.left,Math.max(nodeList[refitFirst+4],nodeList[refitSecond+4]),Math.max(nodeList[refitFirst+5],nodeList[refitSecond+5]),Math.max(nodeList[refitFirst+6],nodeList[refitSecond+6]),listEntry.right],refitComponentIndex);}
  }motionMeshPosed.set(motionMeshCurrent);motionMeshPosed.set(motionMeshOld,4*motionMeshElementCount);
 }
 if(!avatarPreparedMotion?.nodes)refit();let motionMeshLastBones=targetAvatar.identity.slice(),skeletonBones=motionMeshLastBones.slice(),motionMeshPins=null,motionMeshPinCur=null,motionMeshLinks=[];
 function setupPins(positions,groups=[],useBakedTargets=false) {
  const rig=targetAvatar.rig, pelvis=rig?.nodes.find(j=>/^pelvis$/i.test(j.name));
  const pelvisSlot=pelvis ? rig.ids.indexOf(pelvis.id) : -1;
  const bindSeat=makeSeatBinding(rig);
  const background=groups.filter(g=>g.background);
  for(const g of background)g.seatInfluence=new Uint8Array(g.count);
  let nearest;
  const length=positions.length;
  motionMeshLinks=[]; motionMeshPins=new Float32Array(2*length);
  motionMeshPinCur=positions.slice();
  for(let i=0;i<length/4;i++){
   if(positions[4*i+3]!==0)continue;
   const pants=background.find(g=>i>=g.start&&i<g.start+g.count);
   const band=pants?.mobility?.[i-pants.start]===0;
   const x=positions[4*i],y=positions[4*i+1],z=positions[4*i+2];
   let sk;
   if(band && pelvisSlot>=0) sk=new Uint32Array([pelvisSlot,255]);
   else{
    nearest??=nearestTree(motionMeshVertices);
    const {id}=nearest(x,y,z);
    sk=motionMeshPacked.subarray(2*id,2*id+2);
    if(pants && bindSeat){
     const mixed=bindSeat(sk,x,y,pants.crotch);
     pants.seatInfluence[i-pants.start]=Number(mixed!==sk);sk=mixed;
    }
   }
   motionMeshLinks.push({i,x,y,z,band,sk,baked:useBakedTargets && !!pants?.motionFrames});
  }
  motionMeshPins.set(positions);motionMeshPins.set(positions,length);
  return motionMeshPins;
 }
 let motionClip=null;

 const identityLength=targetAvatar.identity.length,motionMeshBakedIntro=targetAvatar.walk?new Float32Array(24*identityLength):null;
 if(motionMeshBakedIntro){const frameData=targetAvatar.walk.length/identityLength;for(let motionMeshFace=0;motionMeshFace<24;motionMeshFace++)for(let nbIndex=0;nbIndex<identityLength;nbIndex++)motionMeshBakedIntro[motionMeshFace*identityLength+nbIndex]=targetAvatar.identity[nbIndex]+motionMeshFace/24*(targetAvatar.walk[(motionMeshFace%frameData)*identityLength+nbIndex]-targetAvatar.identity[nbIndex]);}
 function setClip(fieldValue){if(fieldValue.frameTime!==1/60||fieldValue.data.length!==fieldValue.frames*identityLength||fieldValue.intro.length!==fieldValue.introFrames*identityLength)throw Error('Invalid 60 Hz clip');motionClip=fieldValue;}
 let motionMeshMoving=false;const restPoseBlend=createRestPoseBlend(targetAvatar);
 function update(updateFraction,updateAmount,updateTiming=null,updateSkipRefit=false){motionMeshMoving=updateAmount!==0;
  let updateMark=updateTiming?performance.now():0;const stamp=entryName=>{if(updateTiming){const stampNow=performance.now();updateTiming[entryName]=stampNow-updateMark;updateMark=stampNow;}};
  motionMeshLastBones=skeletonBones;let updateNext;
  const updateTick=Math.max(0,Math.round(updateFraction*60));
  if(updateAmount===0)updateNext=targetAvatar.identity.slice();
  else if(motionClip||targetAvatar.walk){
   const updateData=motionClip?motionClip.data:targetAvatar.walk,frameData=updateData.length/identityLength,updateIntro=motionClip?motionClip.intro:motionMeshBakedIntro,introFrameCount=motionClip?motionClip.introFrames:24;
   const updateStartup=updateTick<introFrameCount,updateComponentIndex=updateStartup?updateTick:updateTick%frameData;

   updateNext=(updateStartup?updateIntro:updateData).slice(updateComponentIndex*identityLength,(updateComponentIndex+1)*identityLength);
  }else updateNext=targetAvatar.identity.slice();
 if(updateAmount>0&&updateAmount<1)updateNext=restPoseBlend(updateNext,updateAmount);
 stamp('cpu_matrix_lookup_ms');skeletonBones=updateNext;motionMeshOld.set(motionMeshCurrent);let lowerY=Infinity;
  for(let elementIndex=0;elementIndex<motionMeshElementCount;elementIndex++){applyPacked(motionMeshCurrent,4*elementIndex,motionMeshPacked.subarray(2*elementIndex,2*elementIndex+2),motionMeshRest[4*elementIndex],motionMeshRest[4*elementIndex+1],motionMeshRest[4*elementIndex+2],skeletonBones);lowerY=Math.min(lowerY,motionMeshCurrent[4*elementIndex+1]);}
  stamp('cpu_skinning_ms');if(targetAvatar.rig&&lowerY<0){for(let boneIndex=0;boneIndex<skeletonBones.length;boneIndex+=12)skeletonBones[boneIndex+7]-=lowerY;for(let elementIndex=0;elementIndex<motionMeshElementCount;elementIndex++)motionMeshCurrent[elementIndex*4+1]-=lowerY;}
  stamp('cpu_ground_adjust_ms');
  if(motionMeshPins){
   const offset=motionMeshPinCur.length;
   for(const pin of motionMeshLinks){
    const j=4*pin.i;
    motionMeshPins[j+3]=motionMeshPins[offset+j+3]=Number(pin.band);
     
    if(pin.baked && updateAmount===1)continue;
    for(let k=0;k<3;k++)motionMeshPins[offset+j+k]=motionMeshPinCur[j+k];
    applyPacked(motionMeshPinCur,j,pin.sk,pin.x,pin.y,pin.z,skeletonBones);
    for(let k=0;k<3;k++)motionMeshPins[j+k]=motionMeshPinCur[j+k];
   }
  }
  stamp('cpu_pin_update_ms');if(!updateSkipRefit)refit();else{motionMeshPosed.set(motionMeshCurrent);motionMeshPosed.set(motionMeshOld,4*motionMeshElementCount);}stamp('cpu_bvh_refit_ms');return skeletonBones;
 }
 function updateFromBones(fieldValue,fromBonesTiming=null,fromBonesSkipRefit=false){motionMeshMoving=true;skeletonBones=fieldValue;motionMeshOld.set(motionMeshCurrent);let fromBonesMark=performance.now();for(let elementIndex=0;elementIndex<motionMeshElementCount;elementIndex++)applyPacked(motionMeshCurrent,4*elementIndex,motionMeshPacked.subarray(2*elementIndex,2*elementIndex+2),motionMeshRest[4*elementIndex],motionMeshRest[4*elementIndex+1],motionMeshRest[4*elementIndex+2],skeletonBones);if(fromBonesTiming)fromBonesTiming.cpu_proxy_skinning_ms=performance.now()-fromBonesMark;fromBonesMark=performance.now();if(!fromBonesSkipRefit)refit();else{motionMeshPosed.set(motionMeshCurrent);motionMeshPosed.set(motionMeshOld,4*motionMeshElementCount);}if(fromBonesTiming)fromBonesTiming.cpu_proxy_refit_ms=performance.now()-fromBonesMark;return skeletonBones;}
 function updateFromSurface(fromSurfaceFull,fromSurfaceSource,fromSurfaceTiming=null,fromSurfaceSkipRefit=false){motionMeshMoving=true;skeletonBones=fromSurfaceFull.bones;let fromSurfaceMark=performance.now();for(let elementIndex=0;elementIndex<motionMeshElementCount;elementIndex++){const fromSurfaceFirst=4*elementIndex,fromSurfaceSecond=4*fromSurfaceSource[elementIndex],fromSurfacePrior=4*fromSurfaceFull.n+fromSurfaceSecond;for(let fromSurfaceComponentIndex=0;fromSurfaceComponentIndex<4;fromSurfaceComponentIndex++){motionMeshCurrent[fromSurfaceFirst+fromSurfaceComponentIndex]=fromSurfaceFull.posed[fromSurfaceSecond+fromSurfaceComponentIndex];motionMeshOld[fromSurfaceFirst+fromSurfaceComponentIndex]=fromSurfaceFull.posed[fromSurfacePrior+fromSurfaceComponentIndex];}}if(fromSurfaceTiming)fromSurfaceTiming.cpu_proxy_skinning_ms=performance.now()-fromSurfaceMark;fromSurfaceMark=performance.now();if(!fromSurfaceSkipRefit)refit();else{motionMeshPosed.set(motionMeshCurrent);motionMeshPosed.set(motionMeshOld,4*motionMeshElementCount);}if(fromSurfaceTiming)fromSurfaceTiming.cpu_proxy_refit_ms=performance.now()-fromSurfaceMark;return skeletonBones;}
 return {exportTopology:()=>({list:motionMeshList,sourceTri:motionMeshSourceTri,rest:motionMeshRest,nodes:nodeList,winding:motionMeshVolume<0?-1:1}),nodes:nodeList,tri:motionMeshTriangle,posed:motionMeshPosed,n:motionMeshElementCount,gridInfo:motionMeshGrid?.info,get collisionInfo(){return {mode:'full',sourceVertices:motionMeshElementCount,sourceTriangles:motionMeshFraction,activeVertices:motionMeshElementCount,triangles:motionMeshFraction,grid:motionMeshGrid?.info};},get hashOffset(){return motionMeshMoving?0:(motionMeshGrid?.offset||0);},winding:motionMeshVolume<0?-1:1,setupPins,update,updateFromBones,updateFromSurface,setClip,get bones(){return skeletonBones;},get pins(){return motionMeshPins;}};
}
