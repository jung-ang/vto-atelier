import {createMotionMesh,identity} from '../avatar/loadAvatar/motion.js';
import {CPUBodyCollider} from './cpu-geometry.js';
import {CPUBodySurface} from './cpu-body-surface.js';

 
 
export function frozenClothSurface(meshData,frozenClothSurfacePoint,frozenClothSurfaceSurface=new Float64Array(frozenClothSurfacePoint.length*3),{groups:meshGroups=meshData.groups.filter(currentGroup=>currentGroup.frozen)}={}){
 const frozenClothSurfaceFixed=meshGroups;if(!frozenClothSurfaceFixed.length)return null;
 const frozenClothSurfaceMap=new Map(),frozenClothSurfaceIdentifiers=[],elementIndices=[];
 for(const fixedItem of frozenClothSurfaceFixed)for(let indexEndIndex=fixedItem.indexStart;indexEndIndex<fixedItem.indexEnd;indexEndIndex++){
  const indexedValue=meshData.idx[indexEndIndex];if(!frozenClothSurfaceMap.has(indexedValue)){frozenClothSurfaceMap.set(indexedValue,frozenClothSurfaceIdentifiers.length);frozenClothSurfaceIdentifiers.push(indexedValue);}elementIndices.push(frozenClothSurfaceMap.get(indexedValue));
 }
 const frozenClothSurfaceVertices=new Float32Array(frozenClothSurfaceIdentifiers.length*6),frozenClothSurfacePacked=new Uint32Array(frozenClothSurfaceIdentifiers.length*2);
 frozenClothSurfaceIdentifiers.forEach((elementId,identifierIndex)=>{frozenClothSurfaceVertices.set(frozenClothSurfacePoint.subarray(4*elementId,4*elementId+3),6*identifierIndex);frozenClothSurfacePacked[2*identifierIndex+1]=255;});
 const motionMesh=createMotionMesh({vertices:frozenClothSurfaceVertices,indices:Uint32Array.from(elementIndices),packed:frozenClothSurfacePacked,identity:identity(1)}),frozenClothSurfaceCollider=new CPUBodyCollider(motionMesh);frozenClothSurfaceCollider.reuse=false;frozenClothSurfaceCollider.setFrame(false);frozenClothSurfaceCollider.steps=1;
 const frozenClothSurfaceWitnesses=new CPUBodySurface(meshData,frozenClothSurfaceCollider,frozenClothSurfaceSurface),motionNodes=motionMesh.nodes;
 function within(withinSample,withinPadding=.03){return withinSample[0]>=motionNodes[0]-withinPadding&&withinSample[0]<=motionNodes[4]+withinPadding&&withinSample[1]>=motionNodes[1]-withinPadding&&withinSample[1]<=motionNodes[5]+withinPadding&&withinSample[2]>=motionNodes[2]-withinPadding&&withinSample[2]<=motionNodes[6]+withinPadding;}
 function nearest(nearestSample,searchRadius=.00705){return within(nearestSample,searchRadius)?frozenClothSurfaceCollider.nearest(nearestSample,searchRadius):null;}
 const frozenClothSurfaceQueries={requested:0,rejected:0,combined:0};
 function query(queryOld,querySample,searchRadius=.00705){
  frozenClothSurfaceQueries.requested++;
   
   
  for(let queryComponentIndex=0;queryComponentIndex<3;queryComponentIndex++)if(Math.max(queryOld[queryComponentIndex],querySample[queryComponentIndex])+searchRadius<motionNodes[queryComponentIndex]||Math.min(queryOld[queryComponentIndex],querySample[queryComponentIndex])-searchRadius>motionNodes[queryComponentIndex+4]){frozenClothSurfaceQueries.rejected++;return {hit:null,candidate:null};}
  frozenClothSurfaceQueries.combined++;return frozenClothSurfaceCollider.query(queryOld,querySample,searchRadius);
 }
 function protect(meshGroups2=meshData.groups.filter(currentGroup=>!currentGroup.frozen)){
  for(let protectPass=0;protectPass<2;protectPass++)for(const currentGroup of meshGroups2)for(let groupStart=currentGroup.start;groupStart<currentGroup.start+currentGroup.count;groupStart++){
   const protectAt=4*groupStart;if(!frozenClothSurfacePoint[protectAt+3])continue;const protectHit=nearest([frozenClothSurfacePoint[protectAt],frozenClothSurfacePoint[protectAt+1],frozenClothSurfacePoint[protectAt+2]],.035);if(!protectHit||protectHit.d>=.007)continue;
   for(let protectComponentIndex=0;protectComponentIndex<3;protectComponentIndex++)frozenClothSurfacePoint[protectAt+protectComponentIndex]+=(.007-protectHit.d)*protectHit.n[protectComponentIndex];
  }
  frozenClothSurfaceWitnesses.run(frozenClothSurfacePoint,meshGroups2);
 }
  
  
 const frozenClothSurfaceSource=Uint32Array.from(frozenClothSurfaceIdentifiers,(frozenClothUnused,frozenClothIndex)=>frozenClothIndex),frozenClothSurfacePosed=new Float32Array(frozenClothSurfaceIdentifiers.length*8),skeletonBones=identity(1);
 let frozenClothSurfaceInitialized=false;
 function update(updateCurrent,previousState){
  let hasChanged=!frozenClothSurfaceInitialized,updateMoving=false;
  frozenClothSurfaceIdentifiers.forEach((elementId,identifierIndex)=>{for(let frozenClothComponentIndex=0;frozenClothComponentIndex<4;frozenClothComponentIndex++){const frozenClothFirst=4*identifierIndex+frozenClothComponentIndex,frozenClothSecond=4*frozenClothSurfaceIdentifiers.length+frozenClothFirst,currentEntry=updateCurrent[4*elementId+frozenClothComponentIndex],previouEntry=previousState[4*elementId+frozenClothComponentIndex];if(frozenClothSurfacePosed[frozenClothFirst]!==currentEntry||frozenClothSurfacePosed[frozenClothSecond]!==previouEntry)hasChanged=true;if(frozenClothComponentIndex<3&&currentEntry!==previouEntry)updateMoving=true;frozenClothSurfacePosed[frozenClothFirst]=currentEntry;frozenClothSurfacePosed[frozenClothSecond]=previouEntry;}});
  if(!hasChanged)return false;
  motionMesh.updateFromSurface({n:frozenClothSurfaceIdentifiers.length,bones:skeletonBones,posed:frozenClothSurfacePosed},frozenClothSurfaceSource);frozenClothSurfaceCollider.alpha=1;frozenClothSurfaceCollider.previousAlpha=0;frozenClothSurfaceCollider.steps=1;frozenClothSurfaceCollider.setFrame(true);if(!updateMoving)frozenClothSurfaceCollider.setFrame(false);frozenClothSurfaceInitialized=true;return true;
 }
 return {collider:frozenClothSurfaceCollider,witnesses:frozenClothSurfaceWitnesses,nearest,within,protect,update,query,queries:frozenClothSurfaceQueries};
}
