import {createSparseRelease,release} from '../collision/release.js';
import {findPanelCrossings} from '../garment/placement-validity.js';
import {physicalVertices} from "../engine/topology/vertices.js";
import {releasePhysical} from '../collision/physical-release.js';

 
 
export function createCPUPeriodicRelease(cPUPeriodicReleasePhysics,{sdf:cPUPeriodicReleaseSdf,interval:cPUPeriodicReleaseInterval=60,diagnostics:cPUPeriodicReleaseDiagnostics=false}={}){
 const meshGroups=cPUPeriodicReleasePhysics.mesh.groups.filter(currentGroup=>!currentGroup.frozen&&!currentGroup.background&&currentGroup.materialPanels?.length);
 const entryList=meshGroups.map(currentGroup=>({g:currentGroup,part:{
  p:cPUPeriodicReleasePhysics.p.slice(4*currentGroup.start,4*(currentGroup.start+currentGroup.count)),
  initialReference:cPUPeriodicReleasePhysics.p.slice(4*currentGroup.start,4*(currentGroup.start+currentGroup.count)),
  idx:Uint32Array.from(cPUPeriodicReleasePhysics.mesh.idx.subarray(currentGroup.indexStart,currentGroup.indexEnd),periodicReleaseIndex=>periodicReleaseIndex-currentGroup.start),
  materialPanels:currentGroup.materialPanels,edges:currentGroup.edges,
  placementGuides:currentGroup.materialPanels.flatMap(garmentPanel=>{
   const periodicReleaseDifference=cPUPeriodicReleasePhysics.avatar?.dispatches?.find(dispatchItem=>dispatchItem.name===garmentPanel.fitRegion);if(!periodicReleaseDifference)return [];
   const periodicReleaseCoordY=periodicReleaseDifference.matrix.map(matrixItem=>matrixItem[1]),periodicReleaseElementCount=Math.hypot(...periodicReleaseCoordY);if(periodicReleaseElementCount<1e-8)return [];
   return [{slot:garmentPanel.slot,axis:periodicReleaseCoordY.map(coordYItem=>coordYItem/periodicReleaseElementCount),origin:periodicReleaseDifference.matrix.map((matrixItem,matrixIndex)=>matrixItem[3]*.001-(cPUPeriodicReleasePhysics.avatar.dispatchShift?.[matrixIndex]||0)),outward:periodicReleaseDifference.matrix.map(matrixItem=>matrixItem[2]),diameter:Math.max(periodicReleaseDifference.dx,periodicReleaseDifference.dz)*.001}];
  })}}));
 let cPUPeriodicReleaseChecks=0,cPUPeriodicReleaseLast=null;const cPUPeriodicReleaseHistory=[];
 const sparseRelease=createSparseRelease({interval:cPUPeriodicReleaseInterval,inspect:()=>entryList.map(listEntry=>{listEntry.part.p.set(cPUPeriodicReleasePhysics.p.subarray(4*listEntry.g.start,4*(listEntry.g.start+listEntry.g.count)));return listEntry;}),
  check:periodicReleaseSnapshot=>{
   const periodicReleasePairs=[],periodicReleaseFound=[];let periodicReleaseMs=0;
   for(const snapshotItem of periodicReleaseSnapshot){const panelCrossings=findPanelCrossings(snapshotItem.part);periodicReleaseMs+=panelCrossings.ms;periodicReleaseFound.push({e:snapshotItem,f:panelCrossings});for(const pairItem of panelCrossings.pairs)periodicReleasePairs.push(pairItem);
     
     
    if(!cPUPeriodicReleasePhysics.posedActive&&!cPUPeriodicReleasePhysics.pinch)for(const materialPanelItem of snapshotItem.part.materialPanels)if(!panelCrossings.counts[materialPanelItem.slot])snapshotItem.part.initialReference.set(snapshotItem.part.p.subarray(4*materialPanelItem.start,4*(materialPanelItem.start+materialPanelItem.count)),4*materialPanelItem.start);
   }return {pairs:periodicReleasePairs,ms:periodicReleaseMs,found:periodicReleaseFound};
  },recover:(periodicReleaseSnapshot,{found:periodicReleaseFound})=>{
   if(cPUPeriodicReleasePhysics.posedActive||cPUPeriodicReleasePhysics.pinch)return {changedVertices:0,reason:cPUPeriodicReleasePhysics.posedActive?'animated pose: static reference not applicable':'active pinching'};
   if(typeof cPUPeriodicReleaseSdf!=='function')return {changedVertices:0,reason:'no body query'};
   let periodicReleaseChangedVertices=0;const periodicReleaseDetails=[];
   for(const {e:foundItem,f:foundItem2}of periodicReleaseFound){if(!foundItem2.pairs.length)continue;const {g:periodicReleaseGroup,part:periodicReleasePart}=foundItem,periodicReleaseBefore=periodicReleasePart.p.slice(),periodicReleasePhysical=releasePhysical(periodicReleasePart,periodicReleaseGroup,cPUPeriodicReleasePhysics.avatar,{sdf:cPUPeriodicReleaseSdf}),periodicReleaseStats=periodicReleasePhysical.changedVertices?periodicReleasePhysical:release(periodicReleasePart,cPUPeriodicReleasePhysics.avatar,{sdf:cPUPeriodicReleaseSdf,diagnostics:cPUPeriodicReleaseDiagnostics}),periodicReleaseRejections={};
    for(const panelItem of periodicReleaseStats.panels){if(panelItem.reason)periodicReleaseRejections[panelItem.reason]=(periodicReleaseRejections[panelItem.reason]||0)+1;for(const periodicReleaseComponent of panelItem.candidates||[])for(const periodicReleaseReason of periodicReleaseComponent.blockers||[])periodicReleaseRejections[periodicReleaseReason]=(periodicReleaseRejections[periodicReleaseReason]||0)+1;}
    const periodicReleaseTrace={slot:periodicReleaseGroup.slot,before:periodicReleaseStats.before,after:periodicReleaseStats.after,rejections:periodicReleaseRejections,panels:periodicReleaseStats.panels,physical:periodicReleasePhysical};
    if(!periodicReleaseStats.changedVertices){periodicReleaseDetails.push({...periodicReleaseTrace,changedVertices:0,reason:'no safe improving candidate'});continue;}
     
    const periodicReleaseEquivalent=physicalVertices(periodicReleaseGroup).members.every(memberItem=>memberItem.every(matrixItem=>[0,1,2].every(periodicReleaseComponentIndex=>Math.abs(periodicReleasePart.p[4*matrixItem+periodicReleaseComponentIndex]-periodicReleasePart.p[4*memberItem[0]+periodicReleaseComponentIndex])<=Math.max(1e-6,Math.abs(periodicReleaseBefore[4*matrixItem+periodicReleaseComponentIndex]-periodicReleaseBefore[4*memberItem[0]+periodicReleaseComponentIndex])+1e-7))));
    const periodicReleaseFixed=Array.from({length:periodicReleaseGroup.count},(periodicReleaseUnused,periodicReleaseIndex)=>periodicReleaseIndex).every(fromItem=>periodicReleaseBefore[4*fromItem+3]!==0||[0,1,2].every(periodicReleaseComponentIndex=>periodicReleasePart.p[4*fromItem+periodicReleaseComponentIndex]===periodicReleaseBefore[4*fromItem+periodicReleaseComponentIndex]));
    if(!periodicReleaseEquivalent||!periodicReleaseFixed){periodicReleasePart.p.set(periodicReleaseBefore);periodicReleaseDetails.push({...periodicReleaseTrace,changedVertices:0,reason:'captured seam or fixed vertex would change'});continue;}
    let periodicReleaseCount=0;for(let elementIndex=0;elementIndex<periodicReleaseGroup.count;elementIndex++)if([0,1,2].some(periodicReleaseComponentIndex=>periodicReleasePart.p[4*elementIndex+periodicReleaseComponentIndex]!==periodicReleaseBefore[4*elementIndex+periodicReleaseComponentIndex])){
     const periodicReleaseGlobal=periodicReleaseGroup.start+elementIndex,periodicReleaseFirst=4*periodicReleaseGlobal;for(let periodicReleaseComponentIndex=0;periodicReleaseComponentIndex<3;periodicReleaseComponentIndex++)cPUPeriodicReleasePhysics.p[periodicReleaseFirst+periodicReleaseComponentIndex]=cPUPeriodicReleasePhysics.prev[periodicReleaseFirst+periodicReleaseComponentIndex]=periodicReleasePart.p[4*elementIndex+periodicReleaseComponentIndex];cPUPeriodicReleasePhysics.vel.fill(0,periodicReleaseFirst,periodicReleaseFirst+3);
     cPUPeriodicReleasePhysics.contactFrames?.clear(periodicReleaseGlobal);cPUPeriodicReleasePhysics.linear.fill(0,16*periodicReleaseGlobal,16*periodicReleaseGlobal+12);cPUPeriodicReleasePhysics.linear[16*periodicReleaseGlobal+15]=0;cPUPeriodicReleasePhysics.surface.fill(0,12*periodicReleaseGlobal,12*(periodicReleaseGlobal+1));if(cPUPeriodicReleasePhysics.cloth?.history)cPUPeriodicReleasePhysics.cloth.history[periodicReleaseGlobal]=0;periodicReleaseCount++;
    }
    if(periodicReleaseCount){const periodicReleaseSolver=cPUPeriodicReleasePhysics.solvers.get(periodicReleaseGroup);if(periodicReleaseSolver){periodicReleaseSolver.history=false;periodicReleaseSolver.oldDelta.fill(0);periodicReleaseSolver.oldVel.fill(0);}cPUPeriodicReleasePhysics.edgeHistory.fill(NaN);if(cPUPeriodicReleasePhysics.parallel)cPUPeriodicReleasePhysics.parallel.bodyReady=false;}
    periodicReleaseChangedVertices+=periodicReleaseCount;periodicReleaseDetails.push({...periodicReleaseTrace,changedVertices:periodicReleaseCount});
   }return {changedVertices:periodicReleaseChangedVertices,groups:periodicReleaseDetails};
  }});
 return {get report(){return {interval:cPUPeriodicReleaseInterval,checks:cPUPeriodicReleaseChecks,last:cPUPeriodicReleaseLast,history:cPUPeriodicReleaseHistory.slice()};},async tick(){
  if(!sparseRelease.due(cPUPeriodicReleasePhysics.ticks))return null;const startTime=performance.now(),computedResult=await sparseRelease.tick(cPUPeriodicReleasePhysics.ticks);
  if(!computedResult)return null;cPUPeriodicReleaseChecks++;cPUPeriodicReleaseLast={tick:computedResult.tick,crossings:computedResult.crossings,checkMs:computedResult.checkMs,totalMs:performance.now()-startTime,changedVertices:computedResult.recovery?.changedVertices||0,reason:computedResult.recovery?.reason,groups:computedResult.recovery?.groups};cPUPeriodicReleaseHistory.push({...cPUPeriodicReleaseLast,groups:cPUPeriodicReleaseLast.groups?.map(({panels:currentGroup,...currentGroup2})=>currentGroup2)});if(cPUPeriodicReleaseHistory.length>8)cPUPeriodicReleaseHistory.shift();return cPUPeriodicReleaseLast;
 },resetReference(){for(const periodicReleaseEntry of entryList)periodicReleaseEntry.part.initialReference.set(cPUPeriodicReleasePhysics.p.subarray(4*periodicReleaseEntry.g.start,4*(periodicReleaseEntry.g.start+periodicReleaseEntry.g.count)));}};
}
