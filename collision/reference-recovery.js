 
 
 
export function referenceRecoveryMask(meshData,referenceRecoveryMaskFaces,nodeList,referenceRecoveryMaskExcluded,referenceRecoveryMaskReuse=null){
 const referenceRecoveryMaskCount=meshData.p.length/4,referenceRecoveryMaskMask=referenceRecoveryMaskReuse?.mask?.slice()||new Uint32Array(referenceRecoveryMaskCount);
 if(!meshData.contactRest)return referenceRecoveryMaskMask;
 if(!referenceRecoveryMaskExcluded){referenceRecoveryMaskMask.fill(1);return referenceRecoveryMaskMask;}
 const meshContactRest=meshData.contactRest,referenceRecoveryMaskBoxes=new Float64Array(nodeList.length*6),referenceRecoveryMaskR=.013;
 const at=(atIndex,atComponentIndex)=>meshContactRest[4*atIndex+atComponentIndex];
 for(let nodeIndex=0;nodeIndex<nodeList.length;nodeIndex++){
  const [nodeEntry,nodeEntry2,nodeEntry3,nodeEntry4]=nodeList[nodeIndex],referenceRecoveryMaskOff=6*nodeIndex;
  for(let referenceRecoveryMaskComponentIndex=0;referenceRecoveryMaskComponentIndex<3;referenceRecoveryMaskComponentIndex++){
   if(nodeEntry4){const faceEntry=referenceRecoveryMaskFaces[nodeEntry3];referenceRecoveryMaskBoxes[referenceRecoveryMaskOff+referenceRecoveryMaskComponentIndex]=Math.min(...faceEntry.map(faceItem=>at(faceItem,referenceRecoveryMaskComponentIndex)));referenceRecoveryMaskBoxes[referenceRecoveryMaskOff+referenceRecoveryMaskComponentIndex+3]=Math.max(...faceEntry.map(faceItem=>at(faceItem,referenceRecoveryMaskComponentIndex)));}
   else{referenceRecoveryMaskBoxes[referenceRecoveryMaskOff+referenceRecoveryMaskComponentIndex]=Math.min(referenceRecoveryMaskBoxes[6*nodeEntry+referenceRecoveryMaskComponentIndex],referenceRecoveryMaskBoxes[6*nodeEntry2+referenceRecoveryMaskComponentIndex]);referenceRecoveryMaskBoxes[referenceRecoveryMaskOff+referenceRecoveryMaskComponentIndex+3]=Math.max(referenceRecoveryMaskBoxes[6*nodeEntry+referenceRecoveryMaskComponentIndex+3],referenceRecoveryMaskBoxes[6*nodeEntry2+referenceRecoveryMaskComponentIndex+3]);}
  }
 }
 const adjacent=(adjacentIndex,adjacentInnerIndex)=>{if(adjacentIndex===adjacentInnerIndex)return true;for(let excludedIndex=referenceRecoveryMaskExcluded[adjacentIndex];excludedIndex<referenceRecoveryMaskExcluded[adjacentIndex+1];excludedIndex++)if(referenceRecoveryMaskExcluded[excludedIndex]===adjacentInnerIndex)return true;return false;};
 for(let elementIndex=0;elementIndex<referenceRecoveryMaskCount;elementIndex++){
  const referenceRecoveryMaskPoint=[at(elementIndex,0),at(elementIndex,1),at(elementIndex,2)],referenceRecoveryMaskStack=[nodeList.length-1];
  while(referenceRecoveryMaskStack.length){
   const treeNode=referenceRecoveryMaskStack.pop(),referenceRecoveryMaskBox=6*treeNode;if(referenceRecoveryMaskReuse&&referenceRecoveryMaskReuse.nodeOwners[treeNode]===referenceRecoveryMaskReuse.vertexOwners[elementIndex])continue;if([0,1,2].some(referenceRecoveryComponentIndex=>referenceRecoveryMaskPoint[referenceRecoveryComponentIndex]+referenceRecoveryMaskR<referenceRecoveryMaskBoxes[referenceRecoveryMaskBox+referenceRecoveryComponentIndex]||referenceRecoveryMaskPoint[referenceRecoveryComponentIndex]-referenceRecoveryMaskR>referenceRecoveryMaskBoxes[referenceRecoveryMaskBox+referenceRecoveryComponentIndex+3]))continue;
   const [nodeEntry,nodeEntry2,nodeEntry3,nodeEntry4]=nodeList[treeNode];if(!nodeEntry4){referenceRecoveryMaskStack.push(nodeEntry,nodeEntry2);continue;}const faceEntry=referenceRecoveryMaskFaces[nodeEntry3];

   if(faceEntry.some(faceItem=>adjacent(elementIndex,faceItem)))continue;
   const referenceRecoveryMaskFirst=[at(faceEntry[0],0),at(faceEntry[0],1),at(faceEntry[0],2)],referenceRecoveryMaskComponentU=[0,1,2].map(referenceRecoveryComponentIndex=>at(faceEntry[1],referenceRecoveryComponentIndex)-referenceRecoveryMaskFirst[referenceRecoveryComponentIndex]),referenceRecoveryMaskVertex=[0,1,2].map(referenceRecoveryComponentIndex=>at(faceEntry[2],referenceRecoveryComponentIndex)-referenceRecoveryMaskFirst[referenceRecoveryComponentIndex]),referenceRecoveryMaskSample=referenceRecoveryMaskPoint.map((pointItem,pointIndex)=>pointItem-referenceRecoveryMaskFirst[pointIndex]);
   const dot=(dotCoordX,dotCoordY)=>dotCoordX.reduce((referenceRecoverySample,referenceRecoveryVertex,referenceRecoveryComponentIndex)=>referenceRecoverySample+referenceRecoveryVertex*dotCoordY[referenceRecoveryComponentIndex],0),referenceRecoveryMaskElementCount=[referenceRecoveryMaskComponentU[1]*referenceRecoveryMaskVertex[2]-referenceRecoveryMaskComponentU[2]*referenceRecoveryMaskVertex[1],referenceRecoveryMaskComponentU[2]*referenceRecoveryMaskVertex[0]-referenceRecoveryMaskComponentU[0]*referenceRecoveryMaskVertex[2],referenceRecoveryMaskComponentU[0]*referenceRecoveryMaskVertex[1]-referenceRecoveryMaskComponentU[1]*referenceRecoveryMaskVertex[0]],referenceRecoveryMaskNn=dot(referenceRecoveryMaskElementCount,referenceRecoveryMaskElementCount),referenceRecoveryMaskDistance=dot(referenceRecoveryMaskSample,referenceRecoveryMaskElementCount);
   if(referenceRecoveryMaskDistance*referenceRecoveryMaskDistance>referenceRecoveryMaskR*referenceRecoveryMaskR*referenceRecoveryMaskNn)continue;
   const referenceRecoveryMaskUu=dot(referenceRecoveryMaskComponentU,referenceRecoveryMaskComponentU),referenceRecoveryMaskUv=dot(referenceRecoveryMaskComponentU,referenceRecoveryMaskVertex),referenceRecoveryMaskVv=dot(referenceRecoveryMaskVertex,referenceRecoveryMaskVertex),referenceRecoveryMaskDenominator=referenceRecoveryMaskUu*referenceRecoveryMaskVv-referenceRecoveryMaskUv*referenceRecoveryMaskUv;
   if(referenceRecoveryMaskDenominator<=1e-20){referenceRecoveryMaskMask[elementIndex]=1;for(const faceItem of faceEntry)referenceRecoveryMaskMask[faceItem]=1;break;}
   const referenceRecoveryMaskCoordY=(referenceRecoveryMaskVv*dot(referenceRecoveryMaskSample,referenceRecoveryMaskComponentU)-referenceRecoveryMaskUv*dot(referenceRecoveryMaskSample,referenceRecoveryMaskVertex))/referenceRecoveryMaskDenominator,referenceRecoveryMaskCoordZ=(referenceRecoveryMaskUu*dot(referenceRecoveryMaskSample,referenceRecoveryMaskVertex)-referenceRecoveryMaskUv*dot(referenceRecoveryMaskSample,referenceRecoveryMaskComponentU))/referenceRecoveryMaskDenominator;
   if(referenceRecoveryMaskCoordY>=-.001&&referenceRecoveryMaskCoordZ>=-.001&&referenceRecoveryMaskCoordY+referenceRecoveryMaskCoordZ<=1.001){referenceRecoveryMaskMask[elementIndex]=1;for(const faceItem of faceEntry)referenceRecoveryMaskMask[faceItem]=1;break;}
  }
 }
 return referenceRecoveryMaskMask;
}
