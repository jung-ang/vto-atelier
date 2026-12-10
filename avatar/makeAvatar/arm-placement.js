import {wristPlacement} from './wrist-placement.js';
 
 
export function fitArmDispatches(fitArmDispatchesBody,skeletonRig,fitArmDispatchesDispatches,fitArmDispatchesMask,{clearance:fitArmDispatchesClearance=.007}={}){
 const dot=(dotFirst,dotSecond)=>dotFirst.reduce((armPlacementSample,armPlacementCoordX,armPlacementComponentIndex)=>armPlacementSample+armPlacementCoordX*dotSecond[armPlacementComponentIndex],0),sub=(subFirst,subSecond)=>subFirst.map((firstComponent,firstIndex)=>firstComponent-subSecond[firstIndex]),unit=unitFirst=>{const unitLower=Math.hypot(...unitFirst);return unitFirst.map(firstComponent=>firstComponent/unitLower);},cross=(crossFirst,crossSecond)=>[crossFirst[1]*crossSecond[2]-crossFirst[2]*crossSecond[1],crossFirst[2]*crossSecond[0]-crossFirst[0]*crossSecond[2],crossFirst[0]*crossSecond[1]-crossFirst[1]*crossSecond[0]];
 const nodeList=new Map(skeletonRig.nodes.map(currentNode=>[currentNode.name,currentNode.p])),bodyVertices=fitArmDispatchesBody.vertices,bodyFaces=fitArmDispatchesBody.faces;
 return fitArmDispatchesDispatches.map(dispatchItem=>{
  if(!/^(Arm|Wrist)_[LR]$/.test(dispatchItem.name))return dispatchItem;
  const armPlacementFirst=nodeList.get(dispatchItem.joint0),armPlacementSecond=nodeList.get(dispatchItem.joint1);if(!armPlacementFirst||!armPlacementSecond)return dispatchItem;
  const armPlacementDelta=sub(armPlacementSecond,armPlacementFirst),spanLength=Math.hypot(...armPlacementDelta);if(spanLength<1e-5)return dispatchItem;
  const armPlacementCoordY=unit(armPlacementDelta),armPlacementOldX=dispatchItem.matrix.slice(0,3),armPlacementProjection=dot(armPlacementOldX,armPlacementCoordY),armPlacementCoordX=unit(armPlacementOldX.map((oldXItem,oldXIndex)=>oldXItem-armPlacementProjection*armPlacementCoordY[oldXIndex])),armPlacementCoordZ=cross(armPlacementCoordX,armPlacementCoordY),armPlacementSide=dispatchItem.name.endsWith('_L')?1:-1;
  const armPlacementWrist=dispatchItem.name.startsWith('Wrist_')?wristPlacement(bodyVertices,bodyFaces,fitArmDispatchesMask,armPlacementSide,armPlacementFirst,armPlacementCoordY,armPlacementCoordX,armPlacementCoordZ,spanLength,fitArmDispatchesClearance):null;
  const armPlacementOffset=armPlacementWrist?.origin||armPlacementFirst.map((firstComponent,firstIndex)=>(firstComponent+armPlacementSecond[firstIndex])/2),armPlacementHeight=armPlacementWrist?.height||spanLength,armPlacementSamples=armPlacementWrist?.samples||[];
   
  for(const armPlacementFraction of armPlacementWrist?[]:[.25,.35,.45,.55,.65,.75]){
   const armPlacementOrigin=armPlacementFirst.map((firstComponent,firstIndex)=>firstComponent+armPlacementFraction*armPlacementDelta[firstIndex]);
   for(let triangleIndex=0;triangleIndex<bodyFaces.length;triangleIndex+=3){const armPlacementIdentifiers=[bodyFaces[triangleIndex],bodyFaces[triangleIndex+1],bodyFaces[triangleIndex+2]];if(!armPlacementIdentifiers.every(elementId=>fitArmDispatchesMask[elementId])||armPlacementIdentifiers.some(elementId=>bodyVertices[3*elementId]*armPlacementSide<=0))continue;
    for(let armPlacementComponentIndex=0;armPlacementComponentIndex<3;armPlacementComponentIndex++){const identifierEntry=armPlacementIdentifiers[armPlacementComponentIndex],identifierEntry2=armPlacementIdentifiers[(armPlacementComponentIndex+1)%3],armPlacementComponentU=Array.from(bodyVertices.subarray(3*identifierEntry,3*identifierEntry+3)),armPlacementVertex=Array.from(bodyVertices.subarray(3*identifierEntry2,3*identifierEntry2+3)),deltaU=dot(sub(armPlacementComponentU,armPlacementOrigin),armPlacementCoordY),deltaV=dot(sub(armPlacementVertex,armPlacementOrigin),armPlacementCoordY);if(!((deltaU<=0&&deltaV>0)||(deltaV<=0&&deltaU>0)))continue;
     const armPlacementFace=deltaU/(deltaU-deltaV),armPlacementSample=armPlacementComponentU.map((componentUItem,componentUIndex)=>componentUItem+armPlacementFace*(armPlacementVertex[componentUIndex]-componentUItem)-armPlacementOrigin[componentUIndex]);armPlacementSamples.push([dot(armPlacementSample,armPlacementCoordX),dot(armPlacementSample,armPlacementCoordZ)]);
    }
   }
  }
  if(armPlacementSamples.length<12)return dispatchItem;
  const armPlacementRx=Math.max(...armPlacementSamples.map(sampleItem=>Math.abs(sampleItem[0])))+fitArmDispatchesClearance,armPlacementRz=Math.max(...armPlacementSamples.map(sampleItem=>Math.abs(sampleItem[1])))+fitArmDispatchesClearance;
  const armPlacementCover=Math.max(1,...armPlacementSamples.map(sampleItem=>Math.hypot(sampleItem[0]/armPlacementRx,sampleItem[1]/armPlacementRz))),deltaX=2*armPlacementRx*armPlacementCover*1000,deltaZ=2*armPlacementRz*armPlacementCover*1000;
   
   
   
  const armPlacementMidpoint=armPlacementFirst.map((firstComponent,firstIndex)=>(firstComponent+armPlacementSecond[firstIndex])/2),dataOffset=armPlacementWrist?[1,0,0,0,0,1,0,0,0,0,1,0,...[armPlacementCoordX,armPlacementCoordY,armPlacementCoordZ].map(armPlacementAxis=>dot(sub(armPlacementOffset,armPlacementMidpoint),armPlacementAxis)*1000),1]:dispatchItem.offset;
  return {...dispatchItem,height:armPlacementHeight*1000,dx:deltaX,dz:deltaZ,offset:dataOffset,matrix:[...armPlacementCoordX,0,...armPlacementCoordY,0,...armPlacementCoordZ,0,...armPlacementOffset.map(offsetItem=>offsetItem*1000),1],corners:dispatchItem.corners?.map((cornerItem,cornerIndex)=>cornerItem*(cornerIndex%2?deltaZ/dispatchItem.dz:deltaX/dispatchItem.dx)),placementMethod:armPlacementWrist?'surface-throat/forearm-band-v1':'actual-joint-axis/body-sections',wristPlacement:armPlacementWrist?.diagnostics,sectionSamples:armPlacementSamples.length};
 });
}
