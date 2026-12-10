import {readMan} from './man.js';
import {resolveDispatches} from './dispatch-reader.js';
import {bakeBody} from './sdf-bake.js';
import {cutArms} from './core-mesh.js';
import {normalizeFittingPose} from './pose.js';
import {prepareBodyPlacement} from './placement-body.js';
self.onmessage=async manWorkerEntry=>{try{
 const report=reportProgress=>self.postMessage({progress:reportProgress});const startOffset=performance.now(),manWorkerPreprocessTimes=[];let manWorkerMark=startOffset;const stamp=(entryName,stampExtra={})=>{const stampNow=performance.now();manWorkerPreprocessTimes.push({name:entryName,ms:stampNow-manWorkerMark,...stampExtra});manWorkerMark=stampNow;};
 const manWorkerFile=manWorkerEntry.data.file??manWorkerEntry.data;
 report('Man decoding');const manWorkerBody=await readMan(manWorkerFile);stamp('man_decode');

 let manWorkerPose=null;
 if(manWorkerEntry.data.pose==='apose'){
  report('공통 착장 자세 · 관절/스키닝/dispatch');
  try{manWorkerPose=normalizeFittingPose(manWorkerBody);}
  catch(caughtFailure){if(/관절.*(필요|누락)/.test(caughtFailure.message))manWorkerPose={normalized:false,unavailable:caughtFailure.message};else throw caughtFailure;}
  stamp('fitting_pose',{profile:manWorkerPose.profile||'unavailable',reason:manWorkerPose.unavailable||''});
 }
 report('Geodesic arm segmentation');const manWorkerCore=cutArms(manWorkerBody);stamp('arm_segmentation');
 const manWorkerArrangementPreparation=prepareBodyPlacement(manWorkerBody,manWorkerCore);stamp('placement_body_sections',{applied:manWorkerArrangementPreparation.applied});
 const manWorkerLowerBound=[Infinity,Infinity,Infinity],manWorkerUpperBound=[-Infinity,-Infinity,-Infinity];for(let positionIndex=0;positionIndex<manWorkerBody.positions.length;positionIndex++){const manWorkerComponentIndex=positionIndex%3;manWorkerLowerBound[manWorkerComponentIndex]=Math.min(manWorkerLowerBound[manWorkerComponentIndex],manWorkerBody.positions[positionIndex]);manWorkerUpperBound[manWorkerComponentIndex]=Math.max(manWorkerUpperBound[manWorkerComponentIndex],manWorkerBody.positions[positionIndex]);}
 const manWorkerHeight=manWorkerUpperBound[1]-manWorkerLowerBound[1],manWorkerCell=.008;let manWorkerStartX=Infinity,manWorkerEndX=-Infinity,manWorkerStartZ=Infinity,manWorkerEndZ=-Infinity;
 for(let positionIndex=0;positionIndex<manWorkerCore.positions.length;positionIndex+=3)if(manWorkerCore.positions[positionIndex+1]-manWorkerLowerBound[1]>.49*manWorkerHeight&&manWorkerCore.positions[positionIndex+1]-manWorkerLowerBound[1]<.56*manWorkerHeight){manWorkerStartX=Math.min(manWorkerStartX,manWorkerCore.positions[positionIndex]);manWorkerEndX=Math.max(manWorkerEndX,manWorkerCore.positions[positionIndex]);manWorkerStartZ=Math.min(manWorkerStartZ,manWorkerCore.positions[positionIndex+2]);manWorkerEndZ=Math.max(manWorkerEndZ,manWorkerCore.positions[positionIndex+2]);}
 if(!Number.isFinite(manWorkerStartX))throw Error('Core pelvis unavailable');
 const manWorkerShift=[(manWorkerStartX+manWorkerEndX)/2,manWorkerLowerBound[1],(manWorkerStartZ+manWorkerEndZ)/2],manWorkerOrigin=manWorkerLowerBound.map((lowerBoundItem,lowerBoundIndex)=>Math.floor((lowerBoundItem-manWorkerShift[lowerBoundIndex]-.055)/manWorkerCell)*manWorkerCell),dimensions=manWorkerUpperBound.map((upperBoundItem,upperBoundIndex)=>Math.ceil((upperBoundItem-manWorkerShift[upperBoundIndex]+.055-manWorkerOrigin[upperBoundIndex])/manWorkerCell)+1),manWorkerFrame={shift:manWorkerShift,origin:manWorkerOrigin,dims:dimensions};
 stamp('body_grid_bounds');
 async function bakeOne(meshData,labelText,bakeOneLandmarks){
  const lookupKey=labelText.toLowerCase();
  const outputBuffer=bakeBody(meshData,manWorkerPoint=>report(labelText+' CPU '+manWorkerPoint),manWorkerCell,manWorkerFrame,bakeOneLandmarks);
  stamp(lookupKey+'_sdf_bake',{backend:outputBuffer.meta.sdfBackend,voxels:outputBuffer.grid.length,odd_columns:outputBuffer.meta.oddColumns});
  return outputBuffer;
 }
 const computedResult=await bakeOne(manWorkerBody,'Full',false),manWorkerCoreResult=await bakeOne(manWorkerCore,'Core',true);
 for(const manWorkerComponentIndex of ['yHip','yWaist','yBust','yArmpit','coreHalfWidth'])computedResult.meta[manWorkerComponentIndex]=manWorkerCoreResult.meta[manWorkerComponentIndex];
 Object.assign(computedResult,resolveDispatches(manWorkerBody));computedResult.dispatchShift=manWorkerShift;computedResult.pose=manWorkerPose;computedResult.generator=manWorkerBody.generator;computedResult.editorState=manWorkerBody.editorState;computedResult.source=manWorkerBody.source;computedResult.arrangementPreparation=manWorkerArrangementPreparation;
 computedResult.meta.coreOddColumns=manWorkerCoreResult.meta.oddColumns;computedResult.meta.coreSdfBackend=manWorkerCoreResult.meta.sdfBackend;computedResult.meta.coreSdfFallback=manWorkerCoreResult.meta.sdfFallback;computedResult.meta.armCut=manWorkerCore.cut;computedResult.coreGrid=manWorkerCoreResult.grid;computedResult.coreVertices=manWorkerCoreResult.vertices;computedResult.coreIndices=manWorkerCoreResult.indices;
 if(manWorkerBody.rig&&manWorkerBody.packed){computedResult.rig={...manWorkerBody.rig,shift:manWorkerShift};computedResult.packed=manWorkerBody.packed;computedResult.identity=new Float32Array(manWorkerBody.rig.ids.length*12);for(let identifierIndex=0;identifierIndex<manWorkerBody.rig.ids.length;identifierIndex++)computedResult.identity.set([1,0,0,0,0,1,0,0,0,0,1,0],identifierIndex*12);}
 stamp('body_finalize');computedResult.preprocessTimes=[...manWorkerPreprocessTimes,{name:'man_worker_total',ms:performance.now()-startOffset}];self.postMessage({result:computedResult},[computedResult.vertices.buffer,computedResult.indices.buffer,computedResult.packed.buffer,computedResult.identity.buffer,computedResult.grid.buffer,computedResult.coreGrid.buffer,computedResult.coreVertices.buffer,computedResult.coreIndices.buffer]);
 }catch(caughtFailure){self.postMessage({error:caughtFailure.message});}};
