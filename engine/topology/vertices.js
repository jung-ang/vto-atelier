 
 
 
 
export function physicalVertices(physicalVerticesGroup){
 const groupCount=physicalVerticesGroup.count,physicalVerticesParent=Uint32Array.from({length:groupCount},(verticesUnused,verticesIndex)=>verticesIndex);
 const root=rootIndex=>{while(physicalVerticesParent[rootIndex]!==rootIndex){physicalVerticesParent[rootIndex]=physicalVerticesParent[physicalVerticesParent[rootIndex]];rootIndex=physicalVerticesParent[rootIndex];}return rootIndex;};
 for(const physicalVerticesPair of physicalVerticesGroup.weldPairs||[]){
  if(physicalVerticesPair.length!==2||physicalVerticesPair.some(pairItem=>!Number.isInteger(pairItem)||pairItem<0||pairItem>=groupCount))throw Error('Invalid physical equivalence');
  const physicalVerticesFirst=root(physicalVerticesPair[0]),physicalVerticesSecond=root(physicalVerticesPair[1]);if(physicalVerticesFirst!==physicalVerticesSecond)physicalVerticesParent[Math.max(physicalVerticesFirst,physicalVerticesSecond)]=Math.min(physicalVerticesFirst,physicalVerticesSecond);
 }
 const physicalVerticesIdentifiers=new Map(),physicalVerticesMembers=[],physicalVerticesMap=new Uint32Array(groupCount);
 for(let elementIndex=0;elementIndex<groupCount;elementIndex++){const physicalVerticesResult=root(elementIndex);if(!physicalVerticesIdentifiers.has(physicalVerticesResult)){physicalVerticesIdentifiers.set(physicalVerticesResult,physicalVerticesIdentifiers.size);physicalVerticesMembers.push([]);}const physicalVerticesInnerIndex=physicalVerticesIdentifiers.get(physicalVerticesResult);physicalVerticesMap[elementIndex]=physicalVerticesInnerIndex;physicalVerticesMembers[physicalVerticesInnerIndex].push(elementIndex);}
 return {map:physicalVerticesMap,members:physicalVerticesMembers,count:physicalVerticesMembers.length,renderCount:groupCount,removed:groupCount-physicalVerticesMembers.length,maxGroup:Math.max(0,...physicalVerticesMembers.map(memberItem=>memberItem.length))};
}

 
 
export function initializePhysicalPositions(initializePhysicalPositionsGroup,vertexPositions){
 const initializePhysicalPositionsTopology=physicalVertices(initializePhysicalPositionsGroup);
 for(const memberItem of initializePhysicalPositionsTopology.members){
  if(memberItem.length<2)continue;
  let particleMass=0;const initializePhysicalPositionsCoordX=[0,0,0];let initializePhysicalPositionsPin=null;
  for(const memberItem2 of memberItem){const initializePhysicalPositionsFirst=4*(initializePhysicalPositionsGroup.start+memberItem2),positionEntry=vertexPositions[initializePhysicalPositionsFirst+3];if(positionEntry===0){initializePhysicalPositionsPin=Array.from(vertexPositions.subarray(initializePhysicalPositionsFirst,initializePhysicalPositionsFirst+3));continue;}const initializePhysicalPositionsMatrix=1/positionEntry;particleMass+=initializePhysicalPositionsMatrix;for(let initializePhysicalPositionsComponentIndex=0;initializePhysicalPositionsComponentIndex<3;initializePhysicalPositionsComponentIndex++)initializePhysicalPositionsCoordX[initializePhysicalPositionsComponentIndex]+=initializePhysicalPositionsMatrix*vertexPositions[initializePhysicalPositionsFirst+initializePhysicalPositionsComponentIndex];}
  const initializePhysicalPositionsSample=initializePhysicalPositionsPin||initializePhysicalPositionsCoordX.map(coordXItem=>coordXItem/particleMass);
  for(const memberItem2 of memberItem)vertexPositions.set(initializePhysicalPositionsSample,4*(initializePhysicalPositionsGroup.start+memberItem2));
 }
 return initializePhysicalPositionsTopology;
}

 
 
 
 
 
 
export const SEAM_CAPTURE_DISTANCE=.01;
export function captureSewnVertices(captureSewnVerticesGroup,vertexPositions){
 const captureSewnVerticesCandidates=captureSewnVerticesGroup.weldCandidates??captureSewnVerticesGroup.weldPairs??[];
 if(!captureSewnVerticesGroup.weldCandidates){captureSewnVerticesGroup.weldCandidates=captureSewnVerticesCandidates;captureSewnVerticesGroup.weldPairs=[];}
 const captureSewnVerticesLocked=new Set(captureSewnVerticesGroup.weldPairs.map(([weldPairItem,weldPairItem2])=>Math.min(weldPairItem,weldPairItem2)+':'+Math.max(weldPairItem,weldPairItem2)));let captureSewnVerticesAdded=0;
 for(const [candidateItem,candidateItem2] of captureSewnVerticesCandidates){
  const lookupKey=Math.min(candidateItem,candidateItem2)+':'+Math.max(candidateItem,candidateItem2);if(captureSewnVerticesLocked.has(lookupKey))continue;
  const captureSewnVerticesIndex=4*(captureSewnVerticesGroup.start+candidateItem),captureSewnVerticesInnerIndex=4*(captureSewnVerticesGroup.start+candidateItem2);
  if(Math.hypot(...[0,1,2].map(verticesComponentIndex=>vertexPositions[captureSewnVerticesIndex+verticesComponentIndex]-vertexPositions[captureSewnVerticesInnerIndex+verticesComponentIndex]))<=SEAM_CAPTURE_DISTANCE){captureSewnVerticesGroup.weldPairs.push([candidateItem,candidateItem2]);captureSewnVerticesLocked.add(lookupKey);captureSewnVerticesAdded++;}
 }
 return captureSewnVerticesAdded;
}
