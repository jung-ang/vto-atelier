import {dispatchCoverage,authoredCoordinates} from './dispatch-coverage.js';
import {registerSewnPanel} from './sewn-placement.js';
import {placeSewnAttachments} from './sewn-attachment-placement.js';

import {alignSewnLandmarks} from './placement-landmarks.js';

import {release} from '../collision/release.js';
import {repairInitialOverlap} from './initial-contact.js';
import {attachDisplayMesh} from './simulation-mesh.js';
export {readGarment} from './garment-package.js';
const dot=(dotFirst,dotSecond)=>dotFirst.reduce((garmentImportSample,garmentImportCoordX,garmentImportIndex)=>garmentImportSample+garmentImportCoordX*dotSecond[garmentImportIndex],0),norm=normFirst=>Math.hypot(...normFirst),sub=(subFirst,subSecond)=>subFirst.map((firstComponent,firstIndex)=>firstComponent-subSecond[firstIndex]),mul=(mulFirst,mulComponentIndex)=>mulFirst.map(firstComponent=>firstComponent*mulComponentIndex),unit=unitFirst=>mul(unitFirst,1/Math.max(1e-12,norm(unitFirst)));
const cross=(crossFirst,crossSecond)=>[crossFirst[1]*crossSecond[2]-crossFirst[2]*crossSecond[1],crossFirst[2]*crossSecond[0]-crossFirst[0]*crossSecond[2],crossFirst[0]*crossSecond[1]-crossFirst[1]*crossSecond[0]];
const identity=()=>[[1,0,0,0],[0,1,0,0],[0,0,1,0],[0,0,0,1]];
const mm=(mmFirst,mmSecond)=>mmFirst.map(firstComponent=>mmSecond[0].map((secondItem,secondIndex)=>firstComponent.reduce((garmentImportSample,garmentImportCoordX,garmentImportComponentIndex)=>garmentImportSample+garmentImportCoordX*mmSecond[garmentImportComponentIndex][secondIndex],0)));
const transform=(transformM,transformPoint)=>transformM.slice(0,3).map(sliceElement=>dot(sliceElement.slice(0,3),transformPoint)+sliceElement[3]);
function inverse(inverseM){let inverseFirst=inverseM.map((mItem,mIndex)=>[...mItem,...identity()[mIndex]]);for(let inverseIndex=0;inverseIndex<4;inverseIndex++){let inverseComponentIndex=inverseIndex;for(let inverseInnerIndex=inverseIndex+1;inverseInnerIndex<4;inverseInnerIndex++)if(Math.abs(inverseFirst[inverseInnerIndex][inverseIndex])>Math.abs(inverseFirst[inverseComponentIndex][inverseIndex]))inverseComponentIndex=inverseInnerIndex;[inverseFirst[inverseIndex],inverseFirst[inverseComponentIndex]]=[inverseFirst[inverseComponentIndex],inverseFirst[inverseIndex]];const firstEntry=inverseFirst[inverseIndex][inverseIndex];if(Math.abs(firstEntry)<1e-10)throw Error('Singular transform');inverseFirst[inverseIndex]=inverseFirst[inverseIndex].map(firstComponent=>firstComponent/firstEntry);for(let inverseInnerIndex=0;inverseInnerIndex<4;inverseInnerIndex++)if(inverseInnerIndex!==inverseIndex){const firstEntry2=inverseFirst[inverseInnerIndex][inverseIndex];inverseFirst[inverseInnerIndex]=inverseFirst[inverseInnerIndex].map((firstComponent,firstIndex)=>firstComponent-firstEntry2*inverseFirst[inverseIndex][firstIndex]);}}return inverseFirst.map(firstComponent=>firstComponent.slice(4));}
function profile(profileDispatch,deltaX,deltaZ){
 const profileRx=deltaX*.0005,profileRz=deltaZ*.0005,pointList=[];
 if(!(profileRx>0&&profileRz>0))throw Error('Invalid dispatch diameter');
 if(profileDispatch.policy===0){for(let profileComponentIndex=0;profileComponentIndex<50;profileComponentIndex++){const profileFirst=Math.PI/2+profileComponentIndex*2*Math.PI/50;pointList.push([profileRx*Math.cos(profileFirst),profileRz*Math.sin(profileFirst)]);}}
 else if(profileDispatch.policy===1&&profileDispatch.corners?.length===8){
  const profileComponent=profileDispatch.corners.map(cornerItem=>cornerItem*.001),profilePoint=[[profileRx-profileComponent[2],-profileRz],[profileRx,-profileRz+profileComponent[3]],[profileRx,profileRz-profileComponent[7]],[profileRx-profileComponent[6],profileRz],[-profileRx+profileComponent[4],profileRz],[-profileRx,profileRz-profileComponent[5]],[-profileRx,-profileRz+profileComponent[1]],[-profileRx+profileComponent[0],-profileRz]];
  for(let profileIndex=0;profileIndex<8;profileIndex+=2){const pointEntry=profilePoint[profileIndex],pointEntry2=profilePoint[profileIndex+1],profileSample=pointEntry.map((firstComponent,firstIndex)=>Math.abs(firstComponent)>Math.abs(pointEntry2[firstIndex])?firstComponent:pointEntry2[firstIndex]);if(norm(sub(pointEntry,pointEntry2))<1e-8)pointList.push(pointEntry2);else for(let profileInnerIndex=1;profileInnerIndex<=10;profileInnerIndex++){const profileFraction=profileInnerIndex/10;pointList.push(pointEntry.map((firstComponent,firstIndex)=>(1-profileFraction)**2*firstComponent+2*profileFraction*(1-profileFraction)*profileSample[firstIndex]+profileFraction*profileFraction*pointEntry2[firstIndex]));}}
 }else throw Error('Unsupported dispatch profile '+profileDispatch.policy);
 pointList.push(pointList[0].slice());const profileArc=[0];for(let pointIndex=1;pointIndex<pointList.length;pointIndex++)profileArc.push(profileArc.at(-1)+norm(sub(pointList[pointIndex],pointList[pointIndex-1])));
 if(profileArc.at(-1)<1e-6||profileArc.some((arcItem,arcIndex)=>arcIndex&&arcItem-profileArc[arcIndex-1]<1e-10))throw Error('Degenerate dispatch profile');
 return {points:pointList,arc:profileArc,L:profileArc.at(-1)};
}


export function dispatchOutline(dispatchOutlineDispatch,dispatchOutlineShift=[0,0,0]){
 const {points:pointList}=profile(dispatchOutlineDispatch,dispatchOutlineDispatch.dx,dispatchOutlineDispatch.dz),dispatchOutlineHeight=dispatchOutlineDispatch.height*.0005,dispatchMatrix=dispatchOutlineDispatch.matrix;
 const at=(atCoordX,atCoordY,atCoordZ)=>dispatchMatrix.map((mItem,mIndex)=>mItem[0]*atCoordX+mItem[1]*atCoordY+mItem[2]*atCoordZ+mItem[3]*.001-dispatchOutlineShift[mIndex]);
 const dispatchOutlineRings=[-dispatchOutlineHeight,dispatchOutlineHeight].map(garmentImportCoordY=>pointList.map(([pointItem,pointItem2])=>at(pointItem,garmentImportCoordY,pointItem2))),dispatchOutlineLines=[],dispatchOutlineStride=Math.max(1,Math.floor((pointList.length-1)/8));
 for(const ringItem of dispatchOutlineRings)for(let ringIndex=1;ringIndex<ringItem.length;ringIndex++)dispatchOutlineLines.push([ringItem[ringIndex-1],ringItem[ringIndex]]);
 for(let dispatchOutlineIndex=0;dispatchOutlineIndex<pointList.length-1;dispatchOutlineIndex+=dispatchOutlineStride)dispatchOutlineLines.push([dispatchOutlineRings[0][dispatchOutlineIndex],dispatchOutlineRings[1][dispatchOutlineIndex]]);
 return dispatchOutlineLines;
}
function onArc(onArcProf,onArcComponentU){const {points:pointList,arc:onArcArc,L:onArcL}=onArcProf;let onArcSample=Math.abs(onArcComponentU)%onArcL;if(onArcComponentU>0)onArcSample=onArcL-onArcSample;let onArcComponentIndex=0;while(onArcComponentIndex<onArcArc.length-2&&onArcSample>onArcArc[onArcComponentIndex+1])onArcComponentIndex++;const onArcFraction=(onArcSample-onArcArc[onArcComponentIndex])/(onArcArc[onArcComponentIndex+1]-onArcArc[onArcComponentIndex]);return {p:pointList[onArcComponentIndex].map((pointItem,pointIndex)=>pointItem*(1-onArcFraction)+pointList[onArcComponentIndex+1][pointIndex]*onArcFraction),k:onArcComponentIndex,t:onArcFraction};}
export function placePanel(garmentPanel,placePanelDispatches,placePanelShift,placePanelProtect=false){
 const panelArrangement=garmentPanel.arrangement,panelRest=garmentPanel.rest;let placePanelLowerBound=[Infinity,Infinity],placePanelUpperBound=[-Infinity,-Infinity];for(let restIndex=0;restIndex<panelRest.length;restIndex++) {let placePanelComponentIndex=restIndex%2;placePanelLowerBound[placePanelComponentIndex]=Math.min(placePanelLowerBound[placePanelComponentIndex],panelRest[restIndex]);placePanelUpperBound[placePanelComponentIndex]=Math.max(placePanelUpperBound[placePanelComponentIndex],panelRest[restIndex]);}
 const placePanelCenter=garmentPanel.placementCenter||placePanelLowerBound.map((lowerBoundItem,lowerBoundIndex)=>(lowerBoundItem+placePanelUpperBound[lowerBoundIndex])*.5),placePanelUv=Array.from({length:garmentPanel.n},(garmentImportUnused,garmentImportIndex)=>[(panelRest[2*garmentImportIndex]-placePanelCenter[0])*.001,(panelRest[2*garmentImportIndex+1]-placePanelCenter[1])*.001]);
 if(!panelArrangement.name)return placePanelUv.map(([uvItem,uvItem2])=>sub(transform(panelArrangement.B,[uvItem,uvItem2,0]),placePanelShift));
 const placePanelDispatch=placePanelDispatches.find(dispatchItem=>dispatchItem.name===panelArrangement.name);if(!placePanelDispatch)throw Error('Missing avatar dispatch '+panelArrangement.name);
 const placePanelM=[...placePanelDispatch.matrix.map(matrixItem=>[...matrixItem.slice(0,3),matrixItem[3]*.001]),[0,0,0,1]],placePanelScales=[0,1,2].map(garmentImportInnerIndex=>norm(placePanelM.slice(0,3).map(sliceElement=>sliceElement[garmentImportInnerIndex])));
 if(placePanelScales.some(scaleItem=>scaleItem<1e-8))throw Error('Degenerate dispatch transform');

 let placePanelPr=profile(placePanelDispatch,Math.max(.001,placePanelDispatch.dx*placePanelScales[0]+2*panelArrangement.offset),Math.max(.001,placePanelDispatch.dz*placePanelScales[2]+2*panelArrangement.offset));
 let arArc=panelArrangement.arc;if(Math.abs(placePanelScales[0]-placePanelScales[2])>=1.1920929e-7){const placePanelFace=2*(placePanelDispatch.dx+placePanelDispatch.dz)*arArc;const placePanelCoordX2=placePanelFace>0?Math.min(placePanelFace,placePanelDispatch.dx)*placePanelScales[0]:-Math.max(Math.abs(placePanelFace)-placePanelDispatch.dz,0)*placePanelScales[0];const placePanelCoordZ2=placePanelFace>0?Math.max(placePanelFace-placePanelDispatch.dx,0)*placePanelScales[2]:Math.max(placePanelFace,-placePanelDispatch.dz)*placePanelScales[2];arArc=.5*(placePanelCoordX2+placePanelCoordZ2)/(placePanelScales[0]*placePanelDispatch.dx+placePanelScales[2]*placePanelDispatch.dz);}
 const placePanelFirst=-panelArrangement.angle*Math.PI/180,placePanelCa=Math.cos(placePanelFirst),placePanelSa=Math.sin(placePanelFirst);


 const coords = placePanelUv.map(([x,y]) => {
  const u = panelArrangement.rx ? -x : x, v = panelArrangement.ry ? -y : y;
  return [placePanelCa*u-placePanelSa*v, placePanelSa*u+placePanelCa*v];
 });
 let left=Infinity, right=-Infinity;
 for (const [u] of coords) { left=Math.min(left,u); right=Math.max(right,u); }
 const targetHeight=placePanelDispatch.height*.001*placePanelScales[1];
 const coverage=dispatchCoverage(garmentPanel,placePanelDispatch,placePanelPr,targetHeight,right-left,placePanelProtect,profile,onArc);
 const mirror=placePanelDispatch.name.endsWith('_R') && placePanelDispatches.some(d=>d.name===placePanelDispatch.name.slice(0,-2)+'_L');
 const anchorFraction=arArc*(mirror?-1:1);
 const placePanelWrapScale=coverage?.sourceWrap ?? (placePanelProtect && panelArrangement.mode===1
  ? garmentPanel.placementWrapScale || Math.max(1,(right-left)/(.98*placePanelPr.L)) : 1);
 if (!coverage && placePanelWrapScale>1) placePanelPr={
  points:placePanelPr.points.map(p=>mul(p,placePanelWrapScale)),
  arc:placePanelPr.arc.map(s=>s*placePanelWrapScale), L:placePanelPr.L*placePanelWrapScale
 };
 const referenceAnchor=anchorFraction*(coverage?.circumference ?? placePanelPr.L);
 const authored=panelArrangement.surfaceRange&&placePanelDispatch.policy===0?authoredCoordinates(panelArrangement.surfaceRange,placePanelPr):null;
 const mapArc=(u,v)=>authored?authored.arc(u,v):coverage?coverage.transferArc(referenceAnchor+u):referenceAnchor+u;
 const dataOffset=mapArc(0),placePanelVertical=targetHeight*(authored?authored.level(0):panelArrangement.height);
 const placePanelReference=mapArc(panelArrangement.ref<=1?left:right)+dataOffset;
 const placePanelAnchor=onArc(placePanelPr,dataOffset);let placePanelCoordX,placePanelCoordZ;
 if(placePanelAnchor.t<1.1920929e-7||Math.abs(placePanelAnchor.t-1)<1.1920929e-7){placePanelCoordZ=unit([placePanelAnchor.p[0],0,placePanelAnchor.p[1]]);placePanelCoordX=unit(cross([0,1,0],placePanelCoordZ));}else{const placePanelDifference=sub(placePanelPr.points[placePanelAnchor.k],placePanelPr.points[placePanelAnchor.k+1]);placePanelCoordX=unit([placePanelDifference[0],0,placePanelDifference[1]]);placePanelCoordZ=unit(cross(placePanelCoordX,[0,1,0]));}
 const placePanelLocal=Array.from({length:3},(garmentImportUnused,garmentImportIndex)=>[placePanelCoordX[garmentImportIndex],garmentImportIndex===1?1:0,placePanelCoordZ[garmentImportIndex],[placePanelAnchor.p[0],placePanelVertical,placePanelAnchor.p[1]][garmentImportIndex]]);placePanelLocal.push([0,0,0,1]);const placePanelF=mm(placePanelM,placePanelLocal);
 for(let placePanelInnerIndex=0;placePanelInnerIndex<3;placePanelInnerIndex++){const placePanelElementCount=norm(placePanelF.slice(0,3).map(sliceElement=>sliceElement[placePanelInnerIndex]));if(placePanelElementCount<1e-8)throw Error('Degenerate dispatch anchor');for(let placePanelIndex=0;placePanelIndex<3;placePanelIndex++)placePanelF[placePanelIndex][placePanelInnerIndex]/=placePanelElementCount;}
 const localTransform=panelArrangement.B.map(row=>row.slice());
 if(coverage){localTransform[0][3]*=coverage.arcRatio;localTransform[1][3]*=coverage.heightRatio;}
 const placePanelW=panelArrangement.mode===1?mm(mm(placePanelF,localTransform),inverse(placePanelF)):mm(placePanelF,localTransform),placePanelBasis=placePanelM.map((mItem,mIndex)=>mIndex===3?mItem:mItem.map((resultItem,resultIndex)=>resultIndex<3?resultItem/placePanelScales[resultIndex]:resultItem));
 const placePanelPlaced=coords.map(([u,v])=>{
  const garmentImportComponentU=mapArc(u,v),garmentImportVertex=authored?targetHeight*authored.level(v)-placePanelVertical:v*(coverage?.heightRatio??1);
  if(panelArrangement.mode!==1)return sub(transform(placePanelW,[u*(coverage?.arcRatio??1),garmentImportVertex,0]),placePanelShift);
  let onArcPoint=onArc(placePanelPr,garmentImportComponentU).p;const garmentImportDifference=-.010*Math.abs(garmentImportComponentU-placePanelReference)/placePanelPr.L,garmentImportLower=norm(onArcPoint);if(garmentImportLower+garmentImportDifference<=0)onArcPoint=[0,0];else if(placePanelDispatch.policy===0)onArcPoint=mul(onArcPoint,(garmentImportLower+garmentImportDifference)/garmentImportLower);return sub(transform(placePanelW,transform(placePanelBasis,[onArcPoint[0],garmentImportVertex+placePanelVertical,onArcPoint[1]])),placePanelShift);});
 placePanelPlaced.wrapScale=placePanelWrapScale;
 if(coverage) placePanelPlaced.coverage={region:placePanelDispatch.name,arcScale:coverage.arcRatio,heightScale:coverage.heightRatio,
   fromMM:[left*1000,right*1000],toMM:[(mapArc(left)-dataOffset)*1000,(mapArc(right)-dataOffset)*1000]};
 return placePanelPlaced;
}



export function clearInitialPenetration(clearInitialPenetrationPoint,clearInitialPenetrationSdf,clearInitialPenetrationGap=.007,clearInitialPenetrationBudget=.04){
 let clearInitialPenetrationCoordX=clearInitialPenetrationPoint.slice(),clearInitialPenetrationRemaining=clearInitialPenetrationBudget,clearInitialPenetrationDifference=clearInitialPenetrationSdf(...clearInitialPenetrationCoordX);
 for(let clearInitialPenetrationComponentIndex=0;clearInitialPenetrationComponentIndex<8&&clearInitialPenetrationRemaining>1e-6&&Number.isFinite(clearInitialPenetrationDifference)&&clearInitialPenetrationDifference<clearInitialPenetrationGap;clearInitialPenetrationComponentIndex++){
  const clearInitialPenetrationEntry=.004,clearInitialPenetrationGrad=[0,1,2].map(garmentImportIndex=>{const garmentImportFirst=clearInitialPenetrationCoordX.slice(),garmentImportSecond=clearInitialPenetrationCoordX.slice();garmentImportFirst[garmentImportIndex]+=clearInitialPenetrationEntry;garmentImportSecond[garmentImportIndex]-=clearInitialPenetrationEntry;return clearInitialPenetrationSdf(...garmentImportFirst)-clearInitialPenetrationSdf(...garmentImportSecond);}),clearInitialPenetrationLower=norm(clearInitialPenetrationGrad);
  let clearInitialPenetrationNext=null,clearInitialPenetrationBest=clearInitialPenetrationDifference,distanceValue=0;
  if(Number.isFinite(clearInitialPenetrationLower)&&clearInitialPenetrationLower>1e-7){
   const clearInitialPenetrationStep=Math.min(clearInitialPenetrationRemaining,.012,Math.max(.001,clearInitialPenetrationGap-clearInitialPenetrationDifference));
   for(const clearInitialPenetrationFace of [1,.5,.25]){const clearInitialPenetrationSample=clearInitialPenetrationCoordX.map((coordXItem,coordXIndex)=>coordXItem+clearInitialPenetrationGrad[coordXIndex]/clearInitialPenetrationLower*clearInitialPenetrationStep*clearInitialPenetrationFace),clearInitialPenetrationVertex=clearInitialPenetrationSdf(...clearInitialPenetrationSample);if(Number.isFinite(clearInitialPenetrationVertex)&&clearInitialPenetrationVertex>clearInitialPenetrationBest+1e-6){clearInitialPenetrationNext=clearInitialPenetrationSample;clearInitialPenetrationBest=clearInitialPenetrationVertex;distanceValue=clearInitialPenetrationStep*clearInitialPenetrationFace;break;}}
  }
  if(!clearInitialPenetrationNext){
   for(const clearInitialPenetrationStep of [.004,.012,.024,.04])if(clearInitialPenetrationStep<=clearInitialPenetrationRemaining+1e-9)for(let clearInitialPenetrationIndex=0;clearInitialPenetrationIndex<3;clearInitialPenetrationIndex++)for(const clearInitialPenetrationSign of [-1,1]){
    const clearInitialPenetrationSample=clearInitialPenetrationCoordX.slice();clearInitialPenetrationSample[clearInitialPenetrationIndex]+=clearInitialPenetrationSign*clearInitialPenetrationStep;const clearInitialPenetrationVertex=clearInitialPenetrationSdf(...clearInitialPenetrationSample);
    if(Number.isFinite(clearInitialPenetrationVertex)&&clearInitialPenetrationVertex>clearInitialPenetrationBest+1e-6){clearInitialPenetrationNext=clearInitialPenetrationSample;clearInitialPenetrationBest=clearInitialPenetrationVertex;distanceValue=clearInitialPenetrationStep;}
   }
  }
  if(!clearInitialPenetrationNext)break;clearInitialPenetrationCoordX=clearInitialPenetrationNext;clearInitialPenetrationDifference=clearInitialPenetrationBest;clearInitialPenetrationRemaining-=distanceValue;
 }
 return clearInitialPenetrationCoordX;
}
function finishInitialRelease(finishInitialReleasePart,targetAvatar,finishInitialReleaseSdf,isEnabled){if(isEnabled&&finishInitialReleaseSdf&&finishInitialReleasePart.initialReference){
 const finishInitialReleasePasses=[];for(let finishInitialReleaseIndex=0;finishInitialReleaseIndex<3;finishInitialReleaseIndex++){const finishInitialReleaseResult=release(finishInitialReleasePart,targetAvatar,{sdf:finishInitialReleaseSdf});finishInitialReleasePasses.push(finishInitialReleaseResult);if(!finishInitialReleaseResult.after||finishInitialReleaseResult.after>=finishInitialReleaseResult.before)break;}
 const hasChanged=new Set(finishInitialReleasePasses.flatMap(garmentImportResult=>garmentImportResult.panels.filter(panelItem=>panelItem.applied).map(candidateItem=>candidateItem.slot)));finishInitialReleasePart.initialRelease={before:finishInitialReleasePasses[0].before,after:finishInitialReleasePasses.at(-1).after,checkMs:finishInitialReleasePasses.reduce((garmentImportSample,garmentImportResult)=>garmentImportSample+garmentImportResult.checkMs,0),releaseMs:finishInitialReleasePasses.reduce((garmentImportSample,garmentImportResult)=>garmentImportSample+garmentImportResult.releaseMs,0),passes:finishInitialReleasePasses.length,panels:finishInitialReleasePasses.flatMap((garmentImportResult,garmentImportIndex)=>garmentImportResult.panels.map(panelItem=>({...panelItem,pass:garmentImportIndex+1}))),changedVertices:(finishInitialReleasePart.materialPanels||[]).filter(garmentImportPoint=>hasChanged.has(garmentImportPoint.slot)).reduce((garmentImportElementCount,garmentImportPoint)=>garmentImportElementCount+garmentImportPoint.count,0)};
 if(finishInitialReleasePart.initialRelease.changedVertices){finishInitialReleasePart.contactRest=finishInitialReleasePart.p.slice();finishInitialReleasePart.placement+=' · release '+finishInitialReleasePart.initialRelease.before+' → '+finishInitialReleasePart.initialRelease.after;}
 }delete finishInitialReleasePart.initialReference;delete finishInitialReleasePart.placementGuides;return finishInitialReleasePart;}
export function buildImportedGarment(importedGarmentDoc,targetAvatar,{protect:importedGarmentProtect=false,sdf:importedGarmentSdf=null,releaseInitial:importedGarmentReleaseInitial=importedGarmentProtect}={}){
 if(importedGarmentDoc.simulationMesh){

  const configOptions={protect:importedGarmentProtect,sdf:importedGarmentSdf,releaseInitial:false},importedGarment=buildImportedGarment({...importedGarmentDoc,simulationMesh:null},targetAvatar,configOptions),importedGarment2=buildImportedGarment(importedGarmentDoc.simulationMesh.source,targetAvatar,configOptions);
  const importedGarmentPart2=attachDisplayMesh(importedGarment,importedGarment2,importedGarmentDoc);return importedGarmentReleaseInitial?finishInitialRelease(importedGarmentPart2,targetAvatar,importedGarmentSdf,true):importedGarmentPart2;
 }
 const importedGarmentPoint=[],importedGarmentResult=[],importedGarmentIndexBuffer=[],importedGarmentEdges=[],importedGarmentLines=[],importedGarmentSeamPaths=[],importedGarmentSeamLinks=[],importedGarmentWeldPairs=[],importedGarmentOwners=new Map(),importedGarmentSeen=new Set(),importedGarmentMaterialPanels=[];let importedGarmentExpanded=0,importedGarmentMoved=0,importedGarmentRemaining=0,importedGarmentMaxShift=0;
 function edge(edgeFirst,edgeSecond,edgeL,edgeComponentIndex){if(edgeFirst===edgeSecond)return;const lookupKey=Math.min(edgeFirst,edgeSecond)+':'+Math.max(edgeFirst,edgeSecond)+':'+edgeComponentIndex;if(importedGarmentSeen.has(lookupKey))return;importedGarmentSeen.add(lookupKey);importedGarmentEdges.push([edgeFirst,edgeSecond,edgeL,edgeComponentIndex]);if(edgeComponentIndex===0||edgeComponentIndex===4)importedGarmentLines.push(edgeFirst,edgeSecond);if(edgeComponentIndex===4)importedGarmentSeamLinks.push(edgeFirst,edgeSecond);}
 const importedGarmentPlacementIssues=[], dispatchCoverageBySlot=new Map();
 const importedGarmentUnresolved=new Set();
 for(const panelItem of importedGarmentDoc.panels){
  const arrangementName=panelItem.arrangement.name;



  let importedGarmentArea=0;for(let indexOffset=0;indexOffset<panelItem.idx.length;indexOffset+=3){const [importedGarmentFirst,importedGarmentSecond,importedGarmentComponent]=panelItem.idx.slice(indexOffset,indexOffset+3);importedGarmentArea+=Math.abs((panelItem.rest[2*importedGarmentSecond]-panelItem.rest[2*importedGarmentFirst])*(panelItem.rest[2*importedGarmentComponent+1]-panelItem.rest[2*importedGarmentFirst+1])-(panelItem.rest[2*importedGarmentSecond+1]-panelItem.rest[2*importedGarmentFirst+1])*(panelItem.rest[2*importedGarmentComponent]-panelItem.rest[2*importedGarmentFirst]))*.5;}
  const importedGarmentNeckNeighbour=/^Head(?:_|$)/.test(arrangementName)&&importedGarmentArea<45000&&importedGarmentDoc.seams.some(seamItem=>{const garmentImportSide=seamItem[0].slot===panelItem.slot?seamItem[1]:seamItem[1].slot===panelItem.slot?seamItem[0]:null;return garmentImportSide&&/^Neck(?:_|$)/.test(importedGarmentDoc.panels.find(panelItem2=>panelItem2.slot===garmentImportSide.slot)?.arrangement.name||'');});
  if(!arrangementName||!(targetAvatar.dispatches||[]).some(garmentImportPoint=>garmentImportPoint.name===arrangementName)||importedGarmentNeckNeighbour){
   importedGarmentUnresolved.add(panelItem.slot);
   importedGarmentPlacementIssues.push({code:importedGarmentNeckNeighbour?'COLLAR_REQUIRES_NECK_PLACEMENT':arrangementName?'DISPATCH_NOT_FOUND':'DISPATCH_UNASSIGNED',panel:panelItem.slot,dispatch:arrangementName||null,parents:importedGarmentDoc.seams.flatMap(garmentImportPair=>garmentImportPair[0].slot===panelItem.slot?[garmentImportPair[1].slot]:garmentImportPair[1].slot===panelItem.slot?[garmentImportPair[0].slot]:[]),message:'초기 배치에 필요한 PAN이 없습니다. 봉제 연결을 통한 부속 배치가 필요합니다.'});
  }
 }
 const restDistance=(restDistanceFirst,restDistanceSecond)=>Math.hypot(importedGarmentResult[4*restDistanceFirst]-importedGarmentResult[4*restDistanceSecond],importedGarmentResult[4*restDistanceFirst+1]-importedGarmentResult[4*restDistanceSecond+1],importedGarmentResult[4*restDistanceFirst+2]-importedGarmentResult[4*restDistanceSecond+2]);
 for(const panelItem of importedGarmentDoc.panels){
  const startOffset=importedGarmentPoint.length/4,importedGarmentShift=targetAvatar.dispatchShift||[0,0,0];


  const importedGarmentArrangement=importedGarmentUnresolved.has(panelItem.slot)?{...panelItem,arrangement:{...panelItem.arrangement,name:''}}:panelItem;
  const importedGarmentPlaced=placePanel(importedGarmentArrangement,targetAvatar.dispatches||[],importedGarmentShift,importedGarmentProtect);
  if(importedGarmentPlaced.coverage)dispatchCoverageBySlot.set(panelItem.slot,importedGarmentPlaced.coverage);
  importedGarmentOwners.set(panelItem.slot,{start:startOffset,panel:panelItem,placementPanel:panelItem,wrapScale:importedGarmentPlaced.wrapScale});importedGarmentMaterialPanels.push({slot:panelItem.slot,start:startOffset,count:panelItem.n,fitRegion:panelItem.arrangement.name,grainAngle:panelItem.grainAngle,material:panelItem.material||{}});if(importedGarmentPlaced.wrapScale>1)importedGarmentExpanded++;
  for(let elementIndex=0;elementIndex<panelItem.n;elementIndex++){if(!importedGarmentPlaced[elementIndex].every(Number.isFinite))throw Error('Nonfinite placement');importedGarmentPoint.push(...importedGarmentPlaced[elementIndex],1);importedGarmentResult.push(panelItem.rest[2*elementIndex]*.001,panelItem.rest[2*elementIndex+1]*.001,0,1);}
  const importedGarmentShared=new Map();
  for(let indexOffset=0;indexOffset<panelItem.idx.length;indexOffset+=3){const [importedGarmentFirst,importedGarmentSecond,importedGarmentComponent]=panelItem.idx.slice(indexOffset,indexOffset+3).map(sliceElement=>sliceElement+startOffset);importedGarmentIndexBuffer.push(importedGarmentFirst,importedGarmentSecond,importedGarmentComponent);
   for(const [importedGarmentComponentU,importedGarmentVertex,importedGarmentWeight] of [[importedGarmentFirst,importedGarmentSecond,importedGarmentComponent],[importedGarmentSecond,importedGarmentComponent,importedGarmentFirst],[importedGarmentComponent,importedGarmentFirst,importedGarmentSecond]]){edge(importedGarmentComponentU,importedGarmentVertex,restDistance(importedGarmentComponentU,importedGarmentVertex),0);const lookupKey=Math.min(importedGarmentComponentU,importedGarmentVertex)+':'+Math.max(importedGarmentComponentU,importedGarmentVertex);if(importedGarmentShared.has(lookupKey)){const importedGarmentSample=importedGarmentShared.get(lookupKey);edge(importedGarmentSample,importedGarmentWeight,restDistance(importedGarmentSample,importedGarmentWeight),2);}else importedGarmentShared.set(lookupKey,importedGarmentWeight);}
  }
 }


 const importedGarmentAttached=[];
 for(let sizeIndex=0;sizeIndex<importedGarmentDoc.panels.length&&importedGarmentUnresolved.size;sizeIndex++){
  let hasChanged=false;
  for(const importedGarmentSlot of [...importedGarmentUnresolved]){
   const importedGarmentChild=importedGarmentOwners.get(importedGarmentSlot),configOptions=[];
   for(const valueItem of importedGarmentOwners.values())if(!importedGarmentUnresolved.has(valueItem.panel.slot)&&(!/^Head(?:_|$)/.test(importedGarmentChild.panel.arrangement.name)||/^Neck(?:_|$)/.test(valueItem.panel.arrangement.name))){
    const importedGarmentSample=registerSewnPanel(importedGarmentChild.panel,{...valueItem.placementPanel,placementWrapScale:valueItem.wrapScale},importedGarmentDoc.seams);
    if(importedGarmentSample)configOptions.push({...importedGarmentSample,parent:valueItem});
   }
   configOptions.sort((garmentImportFirst,garmentImportSecond)=>garmentImportFirst.rms-garmentImportSecond.rms||garmentImportSecond.pairs-garmentImportFirst.pairs);const optionEntry=configOptions[0];if(!optionEntry)continue;
   const pointList=placePanel(optionEntry.panel,targetAvatar.dispatches||[],targetAvatar.dispatchShift||[0,0,0],importedGarmentProtect);
   for(let pointIndex=0;pointIndex<pointList.length;pointIndex++)for(let importedGarmentComponentIndex=0;importedGarmentComponentIndex<3;importedGarmentComponentIndex++)importedGarmentPoint[4*(importedGarmentChild.start+pointIndex)+importedGarmentComponentIndex]=pointList[pointIndex][importedGarmentComponentIndex];
   if(pointList.coverage)dispatchCoverageBySlot.set(importedGarmentSlot,pointList.coverage);
   importedGarmentChild.placementPanel=optionEntry.panel;importedGarmentChild.wrapScale=pointList.wrapScale;importedGarmentUnresolved.delete(importedGarmentSlot);hasChanged=true;
   importedGarmentAttached.push({panel:importedGarmentSlot,parent:optionEntry.parent.panel.slot,rmsMM:optionEntry.rms});
  }
  if(!hasChanged)break;
 }



 const importedGarmentPlacementLandmarks=alignSewnLandmarks(importedGarmentPoint,importedGarmentOwners,importedGarmentDoc.seams,targetAvatar.dispatches||[],targetAvatar.dispatchShift||[0,0,0],importedGarmentAttached);
 const savedAttachmentCount=placeSewnAttachments(importedGarmentPoint,importedGarmentOwners,importedGarmentDoc.seams,importedGarmentUnresolved,importedGarmentAttached);
 for(let importedGarmentIndex=importedGarmentPlacementIssues.length-1;importedGarmentIndex>=0;importedGarmentIndex--)if(!importedGarmentUnresolved.has(importedGarmentPlacementIssues[importedGarmentIndex].panel))importedGarmentPlacementIssues.splice(importedGarmentIndex,1);

 const importedGarmentInitialReference=importedGarmentProtect&&importedGarmentSdf?Float32Array.from(importedGarmentPoint):null,importedGarmentPlacementGuides=[];
 if(importedGarmentInitialReference)for(const valueItem of importedGarmentOwners.values()){const importedGarmentDispatch=(targetAvatar.dispatches||[]).find(garmentImportPoint=>garmentImportPoint.name===valueItem.placementPanel.arrangement.name);if(importedGarmentDispatch)importedGarmentPlacementGuides.push({slot:valueItem.panel.slot,axis:unit(importedGarmentDispatch.matrix.map(matrixItem=>matrixItem[1])),origin:importedGarmentDispatch.matrix.map((matrixItem,matrixIndex)=>matrixItem[3]*.001-(targetAvatar.dispatchShift?.[matrixIndex]||0)),outward:unit(importedGarmentDispatch.matrix.map(matrixItem=>matrixItem[2])),diameter:Math.max(importedGarmentDispatch.dx,importedGarmentDispatch.dz)*.001});}

 if(importedGarmentProtect&&importedGarmentSdf)for(const valueItem of importedGarmentOwners.values()){const importedGarmentDispatch=(targetAvatar.dispatches||[]).find(garmentImportPoint=>garmentImportPoint.name===valueItem.placementPanel.arrangement.name),importedGarmentAxis=importedGarmentDispatch?unit(importedGarmentDispatch.matrix.map(matrixItem=>matrixItem[1])):null,importedGarmentGuide=importedGarmentDispatch?{axis:importedGarmentAxis,origin:importedGarmentDispatch.matrix.map((matrixItem,matrixIndex)=>matrixItem[3]*.001-(targetAvatar.dispatchShift?.[matrixIndex]||0)),diameter:Math.max(importedGarmentDispatch.dx,importedGarmentDispatch.dz)*.001}:null;for(let elementIndex=0;elementIndex<valueItem.panel.n;elementIndex++){const importedGarmentIndex=valueItem.start+elementIndex,importedGarmentBefore=importedGarmentPoint.slice(4*importedGarmentIndex,4*importedGarmentIndex+3);let importedGarmentSample=clearInitialPenetration(importedGarmentBefore,importedGarmentSdf);importedGarmentSample=repairInitialOverlap(targetAvatar,importedGarmentSample,importedGarmentSdf,.007,importedGarmentGuide&&{...importedGarmentGuide,source:importedGarmentBefore})||importedGarmentSample;const importedGarmentDelta=norm(sub(importedGarmentSample,importedGarmentBefore));if(importedGarmentDelta>1e-6){importedGarmentMoved++;importedGarmentMaxShift=Math.max(importedGarmentMaxShift,importedGarmentDelta);}if(importedGarmentSdf(...importedGarmentSample)<0)importedGarmentRemaining++;for(let importedGarmentComponentIndex=0;importedGarmentComponentIndex<3;importedGarmentComponentIndex++)importedGarmentPoint[4*importedGarmentIndex+importedGarmentComponentIndex]=importedGarmentSample[importedGarmentComponentIndex];}}

 const usable=usableSide=>{const usableOffset=importedGarmentOwners.get(usableSide.slot);return !!usableOffset&&usableSide.ids.every(elementId=>elementId<usableOffset.panel.n);};
 function path(pathSide){const pathOffset=importedGarmentOwners.get(pathSide.slot);return pathSide.ids.map(elementId=>elementId+pathOffset.start);}
 function arc(arcIdentifiers){const arcFirst=[0];for(let identifierIndex=1;identifierIndex<arcIdentifiers.length;identifierIndex++)arcFirst.push(arcFirst.at(-1)+restDistance(arcIdentifiers[identifierIndex-1],arcIdentifiers[identifierIndex]));const arcL=arcFirst.at(-1);return arcFirst.map(firstComponent=>arcL>0?firstComponent/arcL:0);}
 function nearest(nearestFirst,nearestFraction){let nearestIndex=0;while(nearestIndex+1<nearestFirst.length&&Math.abs(nearestFirst[nearestIndex+1]-nearestFraction)<Math.abs(nearestFirst[nearestIndex]-nearestFraction))nearestIndex++;return nearestIndex;}


 for(const [seamItem,seamItem2] of importedGarmentDoc.seams){if(!usable(seamItem)||!usable(seamItem2))continue;const importedGarmentFirst=path(seamItem),importedGarmentSecond=path(seamItem2),importedGarmentAa=arc(importedGarmentFirst),importedGarmentBb=arc(importedGarmentSecond);if(importedGarmentFirst.length===importedGarmentSecond.length)for(let firstIndex=0;firstIndex<importedGarmentFirst.length;firstIndex++)importedGarmentWeldPairs.push([importedGarmentFirst[firstIndex],importedGarmentSecond[firstIndex]]);for(const importedGarmentSide of [importedGarmentFirst,importedGarmentSecond])for(let sideIndex=1;sideIndex<importedGarmentSide.length;sideIndex++)importedGarmentSeamPaths.push(importedGarmentSide[sideIndex-1],importedGarmentSide[sideIndex]);if(importedGarmentFirst.length===importedGarmentSecond.length){for(let firstIndex=0;firstIndex<importedGarmentFirst.length;firstIndex++)edge(importedGarmentFirst[firstIndex],importedGarmentSecond[firstIndex],0,4);}else{for(let firstIndex=0;firstIndex<importedGarmentFirst.length;firstIndex++)edge(importedGarmentFirst[firstIndex],importedGarmentSecond[nearest(importedGarmentBb,importedGarmentAa[firstIndex])],0,4);for(let secondIndex=0;secondIndex<importedGarmentSecond.length;secondIndex++)edge(importedGarmentFirst[nearest(importedGarmentAa,importedGarmentBb[secondIndex])],importedGarmentSecond[secondIndex],0,4);}}
 const importedGarmentFasteners=(importedGarmentDoc.fasteners||[]).map(garmentImportFace=>({kind:garmentImportFace.kind,ids:garmentImportFace.anchors.flatMap(garmentImportFirst=>{const garmentImportOffset=importedGarmentOwners.get(garmentImportFirst.slot);return Array.from(garmentImportOffset.panel.idx.slice(3*garmentImportFirst.triangle,3*garmentImportFirst.triangle+3),garmentImportIndex=>garmentImportIndex+garmentImportOffset.start);}),weights:garmentImportFace.anchors.flatMap((garmentImportFirst,garmentImportInnerIndex)=>garmentImportFirst.weights.map(weightItem=>garmentImportInnerIndex?-weightItem:weightItem))}));
 const importedGarmentContactRest=new Float32Array(importedGarmentPoint);
 const importedGarmentPart={dispatchCoverage:Object.fromEntries(dispatchCoverageBySlot),initialReference:importedGarmentInitialReference,placementGuides:importedGarmentPlacementGuides,materialImportVersion:importedGarmentDoc.materialImportVersion,simulation:importedGarmentDoc.simulation,attachedPanels:importedGarmentAttached,placementIssues:importedGarmentPlacementIssues,placementLandmarks:importedGarmentPlacementLandmarks,placementPipeline:'2d-dispatch',contactRest:importedGarmentContactRest,appearance:{records:importedGarmentDoc.appearance,images:importedGarmentDoc.images,panels:importedGarmentDoc.panels},fasteners:importedGarmentFasteners,weldPairs:importedGarmentWeldPairs,name:'imported',p:new Float32Array(importedGarmentPoint),r:new Float32Array(importedGarmentResult),idx:new Uint32Array(importedGarmentIndexBuffer),lines:new Uint32Array(importedGarmentLines),seamPaths:new Uint32Array(importedGarmentSeamPaths),seamLinks:new Uint32Array(importedGarmentSeamLinks),edges:importedGarmentEdges,materialPanels:importedGarmentMaterialPanels,placement:importedGarmentDoc.source+' · '+importedGarmentDoc.panels.length+' panels · '+savedAttachmentCount+' saved 3D / '+(importedGarmentDoc.panels.length-importedGarmentUnresolved.size)+' dispatch · '+importedGarmentEdges.filter(edgeItem=>edgeItem[3]===4).length+' seams · '+importedGarmentAttached.length+' sewn attachments · '+importedGarmentUnresolved.size+' unresolved panels'+(importedGarmentProtect?' · placement expanded '+importedGarmentExpanded+' / moved '+importedGarmentMoved+' / inside '+importedGarmentRemaining+' / max shift '+(importedGarmentMaxShift*1000).toFixed(1)+' mm':'')};
 return importedGarmentReleaseInitial?finishInitialRelease(importedGarmentPart,targetAvatar,importedGarmentSdf,true):importedGarmentPart;
}
