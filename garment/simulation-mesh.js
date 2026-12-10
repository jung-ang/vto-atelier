import {sampleSeams,boundaryProtection,seamRetentionPromotions,weldDisplaySeams,SEAM_SAMPLE_VERSION} from './seam-sampling.js';
import {restoreBakedPanels,GARMENT_BAKE_REVISION} from './baked-garment.js';
 
 
 
const cache=new WeakMap();
const area2=(area2Result,area2First,area2Second,area2Component)=>(area2Result[2*area2Second]-area2Result[2*area2First])*(area2Result[2*area2Component+1]-area2Result[2*area2First+1])-(area2Result[2*area2Second+1]-area2Result[2*area2First+1])*(area2Result[2*area2Component]-area2Result[2*area2First]);
class Heap{
 constructor(){this.a=[];}
 push(pushSample){const pushFirst=this.a;let firstLength=pushFirst.length;pushFirst.push(pushSample);while(firstLength){const pushPoint=(firstLength-1)>>1;if(pushFirst[pushPoint][0]<=pushSample[0])break;pushFirst[firstLength]=pushFirst[pushPoint];firstLength=pushPoint;}pushFirst[firstLength]=pushSample;}
 pop(){const popFirst=this.a,outputBuffer=popFirst[0],popSample=popFirst.pop();if(popFirst.length){let popIndex=0;while(2*popIndex+1<popFirst.length){let popInnerIndex=2*popIndex+1;if(popInnerIndex+1<popFirst.length&&popFirst[popInnerIndex+1][0]<popFirst[popInnerIndex][0])popInnerIndex++;if(popFirst[popInnerIndex][0]>=popSample[0])break;popFirst[popIndex]=popFirst[popInnerIndex];popIndex=popInnerIndex;}popFirst[popIndex]=popSample;}return outputBuffer;}
}
function compactPanel(garmentPanel,compactPanelLocked,compactPanelSpacing,preserveBoundary=false){
 const {n:compactPanelElementCount,rest:compactPanelResult,idx:compactPanelIndexBuffer}=garmentPanel,compactPanelFaces=Array.from({length:compactPanelIndexBuffer.length/3},(simulationMeshUnused,simulationMeshIndex)=>Array.from(compactPanelIndexBuffer.slice(3*simulationMeshIndex,3*simulationMeshIndex+3))),compactPanelIncident=Array.from({length:compactPanelElementCount},()=>new Set()),adjacency=Array.from({length:compactPanelElementCount},()=>new Set());
 let compactPanelTotalArea=0;
 compactPanelFaces.forEach((faceItem,faceIndex)=>{compactPanelTotalArea+=Math.abs(area2(compactPanelResult,...faceItem))*.5;for(let simulationMeshComponentIndex=0;simulationMeshComponentIndex<3;simulationMeshComponentIndex++){const fractionEntry=faceItem[simulationMeshComponentIndex],fractionEntry2=faceItem[(simulationMeshComponentIndex+1)%3];compactPanelIncident[fractionEntry].add(faceIndex);adjacency[fractionEntry].add(fractionEntry2);adjacency[fractionEntry2].add(fractionEntry);}});
  
 const boundary=boundaryProtection(garmentPanel,compactPanelLocked,preserveBoundary);
 const compactPanelBoundary=compactPanelLocked.reduce((simulationMeshSample,simulationMeshCoordX)=>simulationMeshSample+simulationMeshCoordX,0),targetValue=Math.min(compactPanelElementCount,Math.max(compactPanelBoundary,Math.ceil(compactPanelTotalArea/(Math.sqrt(3)*.5*compactPanelSpacing*compactPanelSpacing)+compactPanelBoundary*.5)));
 const isActive=new Uint8Array(compactPanelElementCount).fill(1),compactPanelVersion=new Uint32Array(compactPanelElementCount),compactPanelHeap=new Heap();let compactPanelCount=compactPanelElementCount,compactPanelCollapsed=0;
 const length2=(length2First,length2Second)=>(compactPanelResult[2*length2First]-compactPanelResult[2*length2Second])**2+(compactPanelResult[2*length2First+1]-compactPanelResult[2*length2Second+1])**2;
 const queue=(queueFirst,queueSecond)=>{if(queueFirst>queueSecond)[queueFirst,queueSecond]=[queueSecond,queueFirst];if(isActive[queueFirst]&&isActive[queueSecond]&&(!compactPanelLocked[queueFirst]||!compactPanelLocked[queueSecond]))compactPanelHeap.push([length2(queueFirst,queueSecond),queueFirst,queueSecond,compactPanelVersion[queueFirst],compactPanelVersion[queueSecond]]);};
 for(let elementIndex=0;elementIndex<compactPanelElementCount;elementIndex++)for(const adjItem of adjacency[elementIndex])if(elementIndex<adjItem)queue(elementIndex,adjItem);
 const valid=(validFirst,validSecond)=>{
  if(compactPanelLocked[validFirst]||adjacency[validSecond].size>20)return false;
  let validShared=0;for(const adjItem of adjacency[validFirst])if(adjacency[validSecond].has(adjItem))validShared++;const boundaryEdge=boundary[validFirst]&&boundary[validSecond];if(boundary[validFirst]&&!boundaryEdge)return false;if(validShared!==(boundaryEdge?1:2))return false;
  let validCommonFaces=0;for(const incidentItem of compactPanelIncident[validFirst])if(compactPanelFaces[incidentItem]?.includes(validSecond))validCommonFaces++;if(validCommonFaces!==(boundaryEdge?1:2))return false;
  for(const incidentItem of compactPanelIncident[validFirst]){
   const faceEntry=compactPanelFaces[incidentItem];if(!faceEntry||faceEntry.includes(validSecond))continue;const validComponentU=faceEntry.map(fractionItem=>fractionItem===validFirst?validSecond:fractionItem),validOld=area2(compactPanelResult,...faceEntry),validNext=area2(compactPanelResult,...validComponentU);
   if(validOld*validNext<=0||Math.abs(validNext)<1e-7)return false;
   const validLens=validComponentU.map((componentUItem,componentUIndex)=>length2(componentUItem,validComponentU[(componentUIndex+1)%3]));
    
    
   if(Math.max(...validLens)>compactPanelSpacing*compactPanelSpacing*6.25||Math.abs(validNext)/Math.max(...validLens)<.2)return false;
  }
  return true;
 };
 while(compactPanelCount>targetValue&&compactPanelHeap.a.length){
  const [,compactPanelCoordX,compactPanelCoordY,velocityX,velocityY]=compactPanelHeap.pop();if(!isActive[compactPanelCoordX]||!isActive[compactPanelCoordY]||velocityX!==compactPanelVersion[compactPanelCoordX]||velocityY!==compactPanelVersion[compactPanelCoordY]||!adjacency[compactPanelCoordX].has(compactPanelCoordY))continue;
  let compactPanelFirst=compactPanelCoordX,compactPanelSecond=compactPanelCoordY;if(compactPanelLocked[compactPanelFirst]||(!compactPanelLocked[compactPanelSecond]&&compactPanelIncident[compactPanelFirst].size>compactPanelIncident[compactPanelSecond].size))[compactPanelFirst,compactPanelSecond]=[compactPanelSecond,compactPanelFirst];
  if(!valid(compactPanelFirst,compactPanelSecond)){if(compactPanelLocked[compactPanelSecond]||!valid(compactPanelSecond,compactPanelFirst))continue;[compactPanelFirst,compactPanelSecond]=[compactPanelSecond,compactPanelFirst];}
  const compactPanelAffected=new Set([compactPanelFirst,compactPanelSecond,...adjacency[compactPanelFirst],...adjacency[compactPanelSecond]]);
  for(const compactPanelFace of [...compactPanelIncident[compactPanelFirst]]){
   const faceEntry=compactPanelFaces[compactPanelFace];for(const fractionItem of faceEntry)compactPanelIncident[fractionItem].delete(compactPanelFace);
   if(faceEntry.includes(compactPanelSecond))compactPanelFaces[compactPanelFace]=null;else{compactPanelFaces[compactPanelFace]=faceEntry.map(fractionItem=>fractionItem===compactPanelFirst?compactPanelSecond:fractionItem);for(const faceItem of compactPanelFaces[compactPanelFace])compactPanelIncident[faceItem].add(compactPanelFace);}
  }
  isActive[compactPanelFirst]=0;compactPanelCount--;compactPanelCollapsed++;
  for(const affectedItem of compactPanelAffected){adjacency[affectedItem].clear();if(isActive[affectedItem])for(const incidentItem of compactPanelIncident[affectedItem])for(const faceItem of compactPanelFaces[incidentItem])if(faceItem!==affectedItem)adjacency[affectedItem].add(faceItem);compactPanelVersion[affectedItem]++;}
  for(const affectedItem of compactPanelAffected)if(isActive[affectedItem])for(const adjItem of adjacency[affectedItem])queue(affectedItem,adjItem);
 }
 if(!compactPanelCollapsed)return {panel:garmentPanel,map:Uint32Array.from({length:compactPanelElementCount},(simulationMeshUnused,simulationMeshIndex)=>simulationMeshIndex),retained:Uint32Array.from({length:compactPanelElementCount},(simulationMeshUnused,simulationMeshIndex)=>simulationMeshIndex),triangleMap:Uint32Array.from({length:compactPanelIndexBuffer.length/3},(simulationMeshUnused,simulationMeshIndex)=>simulationMeshIndex),stats:{source:compactPanelElementCount,physical:compactPanelElementCount,collapsed:0,target:targetValue}};
 const compactPanelMap=new Int32Array(compactPanelElementCount).fill(-1),compactPanelRetained=[];for(let elementIndex=0;elementIndex<compactPanelElementCount;elementIndex++)if(isActive[elementIndex]){compactPanelMap[elementIndex]=compactPanelRetained.length;compactPanelRetained.push(elementIndex);}
 const triangleList=[],compactPanelTriangleMap=new Int32Array(compactPanelFaces.length).fill(-1);compactPanelFaces.forEach((faceItem,faceIndex)=>{if(faceItem){compactPanelTriangleMap[faceIndex]=triangleList.length/3;triangleList.push(...faceItem.map(fractionItem=>compactPanelMap[fractionItem]));}});
 const compactPanelRest=new Float32Array(2*compactPanelCount),compactPanelSavedPositions=garmentPanel.savedPositions?new Float32Array(3*compactPanelCount):null;
 compactPanelRetained.forEach((retainedItem,retainedIndex)=>{compactPanelRest.set(compactPanelResult.slice(2*retainedItem,2*retainedItem+2),2*retainedIndex);if(compactPanelSavedPositions)compactPanelSavedPositions.set(garmentPanel.savedPositions.slice(3*retainedItem,3*retainedItem+3),3*retainedIndex);});
 return {panel:{...garmentPanel,n:compactPanelCount,rest:compactPanelRest,idx:Uint32Array.from(triangleList),savedPositions:compactPanelSavedPositions},map:compactPanelMap,retained:Uint32Array.from(compactPanelRetained),triangleMap:compactPanelTriangleMap,stats:{source:compactPanelElementCount,physical:compactPanelCount,collapsed:compactPanelCollapsed,target:targetValue}};
}
 
 
function transfer(transferOriginal,computedResult,transferSpacing){
 const {panel:garmentPanel,map:transferMap}=computedResult,originalElementCount=transferOriginal.n,transferIdentifiers=new Uint32Array(originalElementCount*3),blendWeights=new Float32Array(originalElementCount*3),transferGrid=new Map(),transferCell=transferSpacing;
 const key=(keyCoordX,keyCoordY)=>keyCoordX+','+keyCoordY,panelRest=garmentPanel.rest;
 for(let indexOffset=0;indexOffset<garmentPanel.idx.length;indexOffset+=3){const indexedValue=garmentPanel.idx[indexOffset],indexedValue2=garmentPanel.idx[indexOffset+1],indexedValue3=garmentPanel.idx[indexOffset+2],transferXs=[panelRest[2*indexedValue],panelRest[2*indexedValue2],panelRest[2*indexedValue3]],transferYs=[panelRest[2*indexedValue+1],panelRest[2*indexedValue2+1],panelRest[2*indexedValue3+1]];
  for(let floorIndex=Math.floor(Math.min(...transferXs)/transferCell);floorIndex<=Math.floor(Math.max(...transferXs)/transferCell);floorIndex++)for(let floorIndex2=Math.floor(Math.min(...transferYs)/transferCell);floorIndex2<=Math.floor(Math.max(...transferYs)/transferCell);floorIndex2++){const transferComponentIndex=key(floorIndex,floorIndex2);if(!transferGrid.has(transferComponentIndex))transferGrid.set(transferComponentIndex,[]);transferGrid.get(transferComponentIndex).push(indexOffset);}
 }
 let transferMaxRestError=0;
 for(let elementIndex=0;elementIndex<originalElementCount;elementIndex++){
  if(transferMap[elementIndex]>=0){transferIdentifiers.fill(transferMap[elementIndex],3*elementIndex,3*elementIndex+3);blendWeights[3*elementIndex]=1;continue;}
  const restEntry=transferOriginal.rest[2*elementIndex],restEntry2=transferOriginal.rest[2*elementIndex+1],transferCandidates=transferGrid.get(key(Math.floor(restEntry/transferCell),Math.floor(restEntry2/transferCell)))||[];let transferFound=false;
  for(const candidateItem of transferCandidates){const indexedValue=garmentPanel.idx[candidateItem],indexedValue2=garmentPanel.idx[candidateItem+1],indexedValue3=garmentPanel.idx[candidateItem+2],transferDenominator=area2(panelRest,indexedValue,indexedValue2,indexedValue3),transferComponentU=((panelRest[2*indexedValue2]-restEntry)*(panelRest[2*indexedValue3+1]-restEntry2)-(panelRest[2*indexedValue2+1]-restEntry2)*(panelRest[2*indexedValue3]-restEntry))/transferDenominator,transferVertex=((panelRest[2*indexedValue3]-restEntry)*(panelRest[2*indexedValue+1]-restEntry2)-(panelRest[2*indexedValue3+1]-restEntry2)*(panelRest[2*indexedValue]-restEntry))/transferDenominator,transferWeight=1-transferComponentU-transferVertex;
   if(Math.min(transferComponentU,transferVertex,transferWeight)<-1e-5)continue;transferIdentifiers.set([indexedValue,indexedValue2,indexedValue3],3*elementIndex);blendWeights.set([transferComponentU,transferVertex,transferWeight],3*elementIndex);transferMaxRestError=Math.max(transferMaxRestError,Math.hypot(transferComponentU*panelRest[2*indexedValue]+transferVertex*panelRest[2*indexedValue2]+transferWeight*panelRest[2*indexedValue3]-restEntry,transferComponentU*panelRest[2*indexedValue+1]+transferVertex*panelRest[2*indexedValue2+1]+transferWeight*panelRest[2*indexedValue3+1]-restEntry2));transferFound=true;break;
  }
  if(!transferFound)throw Error('Pattern '+transferOriginal.slot+': display vertex outside physical mesh '+elementIndex);
 }
 return {ids:transferIdentifiers,weights:blendWeights,maxRestError:transferMaxRestError};
}
export function prepareSimulationGarment(source,{spacing=20,preserveSourceDisplay=true}={}){
 if(!(spacing>0))return source;
 if(!Number.isFinite(spacing)||spacing>100)throw Error('Invalid simulation particle distance');
 const key=spacing+':'+preserveSourceDisplay;
 let entries=cache.get(source);if(!entries){entries=new Map();cache.set(source,entries);}if(entries.has(key))return entries.get(key);
 const started=performance.now(),sampling=sampleSeams(source,spacing),protectedVertices=new Map(source.panels.map(panel=>[panel.slot,new Uint8Array(panel.n)]));
 for(const pair of sampling.seams)for(const side of pair)for(const id of side.ids)protectedVertices.get(side.slot)[id]=1;
 for(const closure of source.fasteners||[])for(const anchor of closure.anchors){const panel=source.panels.find(panel=>panel.slot===anchor.slot);for(const id of panel.idx.subarray(3*anchor.triangle,3*anchor.triangle+3))protectedVertices.get(anchor.slot)[id]=1;}
 const baked=restoreBakedPanels(source,spacing),results=new Map(),issues=[];
 const compile=panel=>{
  let result=compactPanel(panel,protectedVertices.get(panel.slot).slice(),spacing);
  if(preserveSourceDisplay)try{result.transfer=transfer(panel,result,spacing);}catch(error){issues.push(error.message);result=compactPanel(panel,protectedVertices.get(panel.slot).slice(),spacing,true);result.transfer=transfer(panel,result,spacing);result.stats.boundaryFallback=true;}
  return result;
 };
 for(const panel of source.panels){const result=baked?.get(panel.slot);if(result&&preserveSourceDisplay)result.transfer=transfer(panel,result,spacing);results.set(panel.slot,result||compile(panel));}
 let passes=0,usedFallback=false;
 for(;;){
  const promotions=seamRetentionPromotions(source,results,spacing);if(!promotions.size)break;
  if(passes++>=8){usedFallback=true;promotions.clear();for(const pair of source.seams)for(const side of pair){if(!promotions.has(side.slot))promotions.set(side.slot,new Set());for(const id of side.ids)promotions.get(side.slot).add(id);}}
  for(const[slot,ids]of promotions)for(const id of ids)protectedVertices.get(slot)[id]=1;
  for(const panel of source.panels)if(promotions.has(panel.slot))results.set(panel.slot,compile(panel));
  if(usedFallback){if(seamRetentionPromotions(source,results,spacing).size)throw Error('Unable to preserve paired seam topology');break;}
 }
 const retainedSeams=source.seams.map(pair=>{const indices=pair[0].ids.map((_,i)=>i).filter(i=>results.get(pair[0].slot).map[pair[0].ids[i]]>=0);return pair.map(side=>({...side,ids:indices.map(i=>side.ids[i])}));});
 const panels=source.panels.map(panel=>results.get(panel.slot).panel),seams=retainedSeams.map(pair=>pair.map(side=>({...side,ids:side.ids.map(id=>results.get(side.slot).map[id])})));
 const fasteners=(source.fasteners||[]).map(closure=>({...closure,anchors:closure.anchors.map(anchor=>({...anchor,triangle:results.get(anchor.slot).triangleMap[anchor.triangle]}))}));
 const appearance=new Map(source.appearance||[]);
 for(const panel of source.panels){const record=appearance.get(panel.slot),result=results.get(panel.slot);if(record){const texUV=record.texUV?new Float32Array(result.panel.n*2):null;result.retained.forEach((id,i)=>{if(texUV)texUV.set(record.texUV.subarray(2*id,2*id+2),2*i);});appearance.set(panel.slot,{...record,rest:result.panel.rest,texUV});}}
 const stats={baked:!!baked&&!passes,spacing,source:source.panels.reduce((n,p)=>n+p.n,0),physical:panels.reduce((n,p)=>n+p.n,0),display:preserveSourceDisplay?source.panels.reduce((n,p)=>n+p.n,0):panels.reduce((n,p)=>n+p.n,0),preserveSourceDisplay,ms:performance.now()-started,panels:[...results.values()].map(result=>result.stats),issues,seamSampling:{...sampling.stats,retainedPairs:retainedSeams.reduce((n,pair)=>n+pair[0].ids.length,0),closurePasses:passes,conservativeFallback:usedFallback}};
 const displaySource={...source,seams:retainedSeams};
 const prepared={...source,panels,seams,fasteners,appearance,simulationMesh:{source:displaySource,originalSource:source,results,stats,preserveSourceDisplay}};
 entries.set(key,prepared);return prepared;
}

export function attachDisplayMesh(attachDisplayMeshCoarse,attachDisplayMeshFine,attachDisplayMeshPrepared){
 const simulationMeshPreserveSourceDisplay=attachDisplayMeshPrepared.simulationMesh.preserveSourceDisplay;
 const attachDisplayMeshCount=simulationMeshPreserveSourceDisplay?attachDisplayMeshFine.p.length/4:0,attachDisplayMeshIdentifiers=new Uint32Array(3*attachDisplayMeshCount),blendWeights=new Float32Array(3*attachDisplayMeshCount);let attachDisplayMeshFineStart=0,attachDisplayMeshCoarseStart=0;
 for(const panelItem of attachDisplayMeshPrepared.simulationMesh.source.panels){const attachDisplayMeshSample=attachDisplayMeshPrepared.simulationMesh.results.get(panelItem.slot),sampleTransfer=attachDisplayMeshSample.transfer;
   
   
   
  attachDisplayMeshSample.retained.forEach((retainedItem,retainedIndex)=>{for(let simulationMeshComponentIndex=0;simulationMeshComponentIndex<3;simulationMeshComponentIndex++){attachDisplayMeshCoarse.p[4*(attachDisplayMeshCoarseStart+retainedIndex)+simulationMeshComponentIndex]=attachDisplayMeshFine.p[4*(attachDisplayMeshFineStart+retainedItem)+simulationMeshComponentIndex];if(attachDisplayMeshCoarse.contactRest&&attachDisplayMeshFine.contactRest)attachDisplayMeshCoarse.contactRest[4*(attachDisplayMeshCoarseStart+retainedIndex)+simulationMeshComponentIndex]=attachDisplayMeshFine.contactRest[4*(attachDisplayMeshFineStart+retainedItem)+simulationMeshComponentIndex];if(attachDisplayMeshCoarse.initialReference&&attachDisplayMeshFine.initialReference)attachDisplayMeshCoarse.initialReference[4*(attachDisplayMeshCoarseStart+retainedIndex)+simulationMeshComponentIndex]=attachDisplayMeshFine.initialReference[4*(attachDisplayMeshFineStart+retainedItem)+simulationMeshComponentIndex];}});
  for(let attachDisplayMeshIndex=0;simulationMeshPreserveSourceDisplay&&attachDisplayMeshIndex<panelItem.n;attachDisplayMeshIndex++){
   const attachDisplayMeshAt=3*(attachDisplayMeshFineStart+attachDisplayMeshIndex),attachDisplayMeshLocal=3*attachDisplayMeshIndex;for(let attachDisplayMeshComponentIndex=0;attachDisplayMeshComponentIndex<3;attachDisplayMeshComponentIndex++){attachDisplayMeshIdentifiers[attachDisplayMeshAt+attachDisplayMeshComponentIndex]=attachDisplayMeshCoarseStart+sampleTransfer.ids[attachDisplayMeshLocal+attachDisplayMeshComponentIndex];blendWeights[attachDisplayMeshAt+attachDisplayMeshComponentIndex]=sampleTransfer.weights[attachDisplayMeshLocal+attachDisplayMeshComponentIndex];}
  }
  attachDisplayMeshFineStart+=panelItem.n;attachDisplayMeshCoarseStart+=attachDisplayMeshSample.panel.n;
 }
 attachDisplayMeshCoarse.meshStats=attachDisplayMeshPrepared.simulationMesh.stats;attachDisplayMeshCoarse.seamSampleVersion=SEAM_SAMPLE_VERSION;attachDisplayMeshCoarse.precomputation={status:attachDisplayMeshCoarse.meshStats.baked?'physics-mesh':'runtime',revision:attachDisplayMeshCoarse.meshStats.baked?GARMENT_BAKE_REVISION:undefined};
  
  
 if(simulationMeshPreserveSourceDisplay){attachDisplayTransfer(attachDisplayMeshCoarse,attachDisplayMeshFine,attachDisplayMeshIdentifiers,blendWeights);weldDisplaySeams(attachDisplayMeshPrepared.simulationMesh.originalSource||attachDisplayMeshPrepared.simulationMesh.source,attachDisplayMeshCoarse.displayMesh);}return attachDisplayMeshCoarse;
}
export function attachDisplayTransfer(attachDisplayTransferCoarse,attachDisplayTransferFine,attachDisplayTransferIdentifiers,blendWeights){
 
  
  
 const attachDisplayTransferOffsets=new Float32Array(attachDisplayTransferIdentifiers.length);let attachDisplayTransferMaxOffset=0;
 for(let attachDisplayTransferIndex=0;attachDisplayTransferIndex<attachDisplayTransferFine.p.length/4;attachDisplayTransferIndex++){const attachDisplayTransferAt=3*attachDisplayTransferIndex,[attachDisplayTransferFirst,attachDisplayTransferSecond,attachDisplayTransferComponent]=attachDisplayTransferIdentifiers.subarray(attachDisplayTransferAt,attachDisplayTransferAt+3);if(attachDisplayTransferCoarse.placementPipeline==='2d-dispatch'||attachDisplayTransferFirst===attachDisplayTransferSecond&&attachDisplayTransferSecond===attachDisplayTransferComponent)continue;const attachDisplayTransferVertex=frame(attachDisplayTransferCoarse.p,attachDisplayTransferFirst,attachDisplayTransferSecond,attachDisplayTransferComponent),attachDisplayTransferDifference=[0,1,2].map(simulationMeshComponentIndex=>attachDisplayTransferFine.p[4*attachDisplayTransferIndex+simulationMeshComponentIndex]-[attachDisplayTransferFirst,attachDisplayTransferSecond,attachDisplayTransferComponent].reduce((simulationMeshSample,simulationMeshInnerIndex,simulationMeshLower)=>simulationMeshSample+blendWeights[attachDisplayTransferAt+simulationMeshLower]*attachDisplayTransferCoarse.p[4*simulationMeshInnerIndex+simulationMeshComponentIndex],0));for(let attachDisplayTransferComponentIndex=0;attachDisplayTransferComponentIndex<3;attachDisplayTransferComponentIndex++)attachDisplayTransferOffsets[attachDisplayTransferAt+attachDisplayTransferComponentIndex]=attachDisplayTransferVertex[attachDisplayTransferComponentIndex].reduce((simulationMeshSample,simulationMeshCoordX,simulationMeshInnerIndex)=>simulationMeshSample+simulationMeshCoordX*attachDisplayTransferDifference[simulationMeshInnerIndex],0);}
 for(let offsetIndex=0;offsetIndex<attachDisplayTransferOffsets.length;offsetIndex+=3)attachDisplayTransferMaxOffset=Math.max(attachDisplayTransferMaxOffset,Math.hypot(attachDisplayTransferOffsets[offsetIndex],attachDisplayTransferOffsets[offsetIndex+1],attachDisplayTransferOffsets[offsetIndex+2]));
 if(attachDisplayTransferCoarse.meshStats)attachDisplayTransferCoarse.meshStats.displayOffsetMaxMM=attachDisplayTransferMaxOffset*1000;
 attachDisplayTransferCoarse.displayMesh={p:attachDisplayTransferFine.p,r:attachDisplayTransferFine.r,idx:attachDisplayTransferFine.idx,appearance:attachDisplayTransferFine.appearance,ids:attachDisplayTransferIdentifiers,weights:blendWeights,offsets:attachDisplayTransferOffsets};return attachDisplayTransferCoarse;
}
function frame(framePoint,frameFirst,frameSecond,frameComponent){const frameComponentU=[0,1,2].map(simulationMeshComponentIndex=>framePoint[4*frameSecond+simulationMeshComponentIndex]-framePoint[4*frameFirst+simulationMeshComponentIndex]),frameWeight=[0,1,2].map(simulationMeshComponentIndex=>framePoint[4*frameComponent+simulationMeshComponentIndex]-framePoint[4*frameFirst+simulationMeshComponentIndex]),frameLength=Math.hypot(...frameComponentU)||1;for(let frameComponentIndex=0;frameComponentIndex<3;frameComponentIndex++)frameComponentU[frameComponentIndex]/=frameLength;const frameElementCount=[frameComponentU[1]*frameWeight[2]-frameComponentU[2]*frameWeight[1],frameComponentU[2]*frameWeight[0]-frameComponentU[0]*frameWeight[2],frameComponentU[0]*frameWeight[1]-frameComponentU[1]*frameWeight[0]],frameNl=Math.hypot(...frameElementCount)||1;for(let frameComponentIndex=0;frameComponentIndex<3;frameComponentIndex++)frameElementCount[frameComponentIndex]/=frameNl;const frameVertex=[frameElementCount[1]*frameComponentU[2]-frameElementCount[2]*frameComponentU[1],frameElementCount[2]*frameComponentU[0]-frameElementCount[0]*frameComponentU[2],frameElementCount[0]*frameComponentU[1]-frameElementCount[1]*frameComponentU[0]];return [frameComponentU,frameVertex,frameElementCount];}
export function reconstructDisplay(reconstructDisplayPhysical,reconstructDisplayDisplay,outputBuffer=new Float32Array(reconstructDisplayDisplay.weights.length/3*4)){const displayIdentifiers=reconstructDisplayDisplay.ids,displayWeights=reconstructDisplayDisplay.weights,displayOffsets=reconstructDisplayDisplay.offsets;for(let reconstructDisplayIndex=0;reconstructDisplayIndex<outputBuffer.length/4;reconstructDisplayIndex++){const reconstructDisplayAt=3*reconstructDisplayIndex,identifierEntry=displayIdentifiers[reconstructDisplayAt],identifierEntry2=displayIdentifiers[reconstructDisplayAt+1],identifierEntry3=displayIdentifiers[reconstructDisplayAt+2],weightEntry=displayWeights[reconstructDisplayAt],weightEntry2=displayWeights[reconstructDisplayAt+1],weightEntry3=displayWeights[reconstructDisplayAt+2],reconstructDisplayHasOffset=displayOffsets[reconstructDisplayAt]!==0||displayOffsets[reconstructDisplayAt+1]!==0||displayOffsets[reconstructDisplayAt+2]!==0,reconstructDisplayFace=reconstructDisplayHasOffset&&!(identifierEntry===identifierEntry2&&identifierEntry2===identifierEntry3)?frame(reconstructDisplayPhysical,identifierEntry,identifierEntry2,identifierEntry3):null;for(let reconstructDisplayComponentIndex=0;reconstructDisplayComponentIndex<3;reconstructDisplayComponentIndex++){outputBuffer[4*reconstructDisplayIndex+reconstructDisplayComponentIndex]=weightEntry*reconstructDisplayPhysical[4*identifierEntry+reconstructDisplayComponentIndex]+weightEntry2*reconstructDisplayPhysical[4*identifierEntry2+reconstructDisplayComponentIndex]+weightEntry3*reconstructDisplayPhysical[4*identifierEntry3+reconstructDisplayComponentIndex];if(reconstructDisplayFace)for(let reconstructDisplayInnerIndex=0;reconstructDisplayInnerIndex<3;reconstructDisplayInnerIndex++)outputBuffer[4*reconstructDisplayIndex+reconstructDisplayComponentIndex]+=displayOffsets[reconstructDisplayAt+reconstructDisplayInnerIndex]*reconstructDisplayFace[reconstructDisplayInnerIndex][reconstructDisplayComponentIndex];}outputBuffer[4*reconstructDisplayIndex+3]=reconstructDisplayPhysical[4*identifierEntry+3];}return outputBuffer;}


export function packDisplayMeshes(packDisplayMeshesParts){
 if(!packDisplayMeshesParts.some(partItem=>partItem.displayMesh))return null;
 const packDisplayMeshesCount=packDisplayMeshesParts.reduce((simulationMeshSample,simulationMeshPoint)=>simulationMeshSample+(simulationMeshPoint.displayMesh?.p||simulationMeshPoint.p).length/4,0),packDisplayMeshesPoint=new Float32Array(4*packDisplayMeshesCount),packDisplayMeshesResult=new Float32Array(4*packDisplayMeshesCount),packDisplayMeshesOwner=new Uint32Array(packDisplayMeshesCount),packDisplayMeshesIdentifiers=new Uint32Array(3*packDisplayMeshesCount),blendWeights=new Float32Array(3*packDisplayMeshesCount),packDisplayMeshesOffsets=new Float32Array(3*packDisplayMeshesCount),packDisplayMeshesIndexBuffer=[],meshGroups=[];let startOffset=0;
 for(const partItem of packDisplayMeshesParts){const partDisplayMesh=partItem.displayMesh,packDisplayMeshesElementCount=(partDisplayMesh?.p||partItem.p).length/4,indexBufferLength=packDisplayMeshesIndexBuffer.length;packDisplayMeshesPoint.set(partDisplayMesh?.p||partItem.p,4*startOffset);packDisplayMeshesResult.set(partDisplayMesh?.r||partItem.r,4*startOffset);packDisplayMeshesOwner.fill(partItem.slot==='inner'?1:partItem.slot==='outer'?2:0,startOffset,startOffset+packDisplayMeshesElementCount);for(const packDisplayMeshesIndex of partDisplayMesh?.idx||partItem.idx)packDisplayMeshesIndexBuffer.push(startOffset+packDisplayMeshesIndex);
  for(let elementIndex=0;elementIndex<packDisplayMeshesElementCount;elementIndex++)for(let packDisplayMeshesComponentIndex=0;packDisplayMeshesComponentIndex<3;packDisplayMeshesComponentIndex++){const packDisplayMeshesAt=3*(startOffset+elementIndex)+packDisplayMeshesComponentIndex;packDisplayMeshesIdentifiers[packDisplayMeshesAt]=partItem.start+(partDisplayMesh?partDisplayMesh.ids[3*elementIndex+packDisplayMeshesComponentIndex]:elementIndex);blendWeights[packDisplayMeshesAt]=partDisplayMesh?partDisplayMesh.weights[3*elementIndex+packDisplayMeshesComponentIndex]:(packDisplayMeshesComponentIndex===0?1:0);if(partDisplayMesh)packDisplayMeshesOffsets[packDisplayMeshesAt]=partDisplayMesh.offsets[3*elementIndex+packDisplayMeshesComponentIndex];}
  meshGroups.push({start:startOffset,count:packDisplayMeshesElementCount,indexStart:indexBufferLength,indexEnd:packDisplayMeshesIndexBuffer.length,background:partItem.background===true,affectsFit:partItem.affectsFit!==false,slot:partItem.slot,appearance:partDisplayMesh?.appearance||partItem.appearance});startOffset+=packDisplayMeshesElementCount;
 }
 return {count:packDisplayMeshesCount,p:packDisplayMeshesPoint,r:packDisplayMeshesResult,owner:packDisplayMeshesOwner,ids:packDisplayMeshesIdentifiers,weights:blendWeights,offsets:packDisplayMeshesOffsets,idx:Uint32Array.from(packDisplayMeshesIndexBuffer),groups:meshGroups};
}
