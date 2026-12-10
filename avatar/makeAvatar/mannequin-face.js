import {faceEnvelope} from './face-envelope.js';
 
 
 
function reuseFace(previous, pack, body, minY, maxY, cutoffY, headX) {
  if (previous?.pack !== pack || !Object.is(previous.minY, minY) || !Object.is(previous.maxY, maxY) || !Object.is(previous.cutoffY, cutoffY) || !Object.is(previous.headX, headX)) return null;
  const raw = body.vertices;
  const {previousVertices, sourceIndices, faces, face, capPositions} = previous;
  if (raw.length !== previousVertices.length) return null;
  const samePoint = index => Object.is(raw[index], previousVertices[index]) && Object.is(raw[index + 1], previousVertices[index + 1]) && Object.is(raw[index + 2], previousVertices[index + 2]);
  for (let index = 0; index < raw.length; index += 3) {
    if ((raw[index + 1] > cutoffY || previousVertices[index + 1] > cutoffY) && !samePoint(index)) return null;
  }
  for (const index of face.envelopeSourceIndices) {
    if (!samePoint(index * 3)) return null;
  }
  const vertices = new Float32Array(sourceIndices.length * 3);
  for (let vertex = 0; vertex < sourceIndices.length; vertex++) {
    const source = sourceIndices[vertex] * 3;
    const target = vertex * 3;
    vertices[target] = raw[source];
    vertices[target + 1] = raw[source + 1];
    vertices[target + 2] = raw[source + 2];
  }
  for (let vertex = 0; vertex < face.capVertices.length; vertex++) {
    const source = vertex * 3;
    const target = face.capVertices[vertex] * 3;
    vertices[target] = capPositions[source];
    vertices[target + 1] = capPositions[source + 1];
    vertices[target + 2] = capPositions[source + 2];
  }
  return {...body, vertices, sourceIndices, faces, face};
}

export function createMannequinFace(mannequinFacePack, mannequinFaceBody, cache) {
  const bodyVertices = mannequinFaceBody.vertices, boneHead = mannequinFacePack.bone.head;
  if (boneHead === undefined) throw Error('Mannequin face requires the Anny head joint');
  let mannequinFaceLow = Infinity, mannequinFaceTop = -Infinity;
  for (let sourceIndex = 1; sourceIndex < bodyVertices.length; sourceIndex += 3) { mannequinFaceLow = Math.min(mannequinFaceLow, bodyVertices[sourceIndex]); mannequinFaceTop = Math.max(mannequinFaceTop, bodyVertices[sourceIndex]); }
  const mannequinFaceHeight = mannequinFaceTop - mannequinFaceLow, centerX = mannequinFaceBody.joints[3 * boneHead], headHeight = mannequinFaceBody.joints[3 * boneHead + 1];




  const dataTemplate=mannequinFacePack.data.template;
  let mannequinFaceRefLow=Infinity,mannequinFaceRefTop=-Infinity;
  for(let referenceIndex=1;referenceIndex<dataTemplate.length;referenceIndex+=3){mannequinFaceRefLow=Math.min(mannequinFaceRefLow,dataTemplate[referenceIndex]);mannequinFaceRefTop=Math.max(mannequinFaceRefTop,dataTemplate[referenceIndex]);}
  const mannequinFaceRefBottom=mannequinFacePack.data.jointTemplate[3*boneHead+1]-.047*(mannequinFaceRefTop-mannequinFaceRefLow),mannequinFaceRefZ=[];
  for(let referenceIndex=0;referenceIndex<dataTemplate.length;referenceIndex+=3)if(dataTemplate[referenceIndex+1]>mannequinFaceRefBottom)mannequinFaceRefZ.push(dataTemplate[referenceIndex+2]);
  mannequinFaceRefZ.sort((mannequinFaceFirst,mannequinFaceSecond)=>mannequinFaceFirst-mannequinFaceSecond);
  const mannequinFaceRefCenterZ=(mannequinFaceRefZ[Math.floor((mannequinFaceRefZ.length-1)*.04)]+mannequinFaceRefZ[Math.floor((mannequinFaceRefZ.length-1)*.96)])/2;
  const selected=selectedIndex=>dataTemplate[3*selectedIndex+1]>mannequinFaceRefBottom&&dataTemplate[3*selectedIndex+2]>mannequinFaceRefCenterZ;
  let mannequinFaceBottom=Infinity;
  for(let mannequinFaceIndex=0;mannequinFaceIndex<bodyVertices.length/3;mannequinFaceIndex++)if(selected(mannequinFaceIndex))mannequinFaceBottom=Math.min(mannequinFaceBottom,bodyVertices[3*mannequinFaceIndex+1]);
  if (cache) {
    const existingFace = reuseFace(cache.previous, mannequinFacePack, mannequinFaceBody, mannequinFaceLow, mannequinFaceTop, mannequinFaceBottom, centerX);
    if (existingFace) return existingFace;
  }
  const mannequinFaceVertices = new Float32Array(bodyVertices);
  const centerY = (mannequinFaceBottom + mannequinFaceTop) / 2, mannequinFaceRy = (mannequinFaceTop - mannequinFaceBottom) / 2;
  const mannequinFaceXs = [], mannequinFaceZs = [];
  for (let sourceIndex = 0; sourceIndex < bodyVertices.length; sourceIndex += 3) if (bodyVertices[sourceIndex + 1] > mannequinFaceBottom && Math.abs(bodyVertices[sourceIndex] - centerX) < .08 * mannequinFaceHeight) { mannequinFaceXs.push(Math.abs(bodyVertices[sourceIndex] - centerX)); mannequinFaceZs.push(bodyVertices[sourceIndex + 2]); }
  if (mannequinFaceXs.length < 30 || !(mannequinFaceRy > 0)) throw Error('Cannot locate the head surface');
  mannequinFaceXs.sort((mannequinFaceFirst,mannequinFaceSecond) => mannequinFaceFirst-mannequinFaceSecond); mannequinFaceZs.sort((mannequinFaceFirst,mannequinFaceSecond) => mannequinFaceFirst-mannequinFaceSecond);
  const quantile = (quantileFirst, quantilePoint) => quantileFirst[Math.floor((quantileFirst.length - 1) * quantilePoint)];
  const mannequinFaceRx = Math.max(.025 * mannequinFaceHeight, quantile(mannequinFaceXs, .93)), mannequinFaceBack = quantile(mannequinFaceZs, .04), mannequinFaceFront = quantile(mannequinFaceZs, .96);
  const centerZ = (mannequinFaceBack + mannequinFaceFront) / 2, mannequinFaceRz = (mannequinFaceFront - mannequinFaceBack) / 2;
  const mannequinFaceParent = Array.from({length:bodyVertices.length/3},(mannequinFaceUnused,mannequinFaceIndex)=>mannequinFaceIndex);
  const find = findIndex => { while(mannequinFaceParent[findIndex]!==findIndex){mannequinFaceParent[findIndex]=mannequinFaceParent[mannequinFaceParent[findIndex]];findIndex=mannequinFaceParent[findIndex];}return findIndex; };
  const mannequinFaceKept = [], mannequinFaceRemoved = [];
  for (let faceIndex=0;faceIndex<mannequinFacePack.faces.length;faceIndex+=3) {
    const mannequinFaceTriangle=Array.from(mannequinFacePack.faces.subarray(faceIndex,faceIndex+3));
    if (mannequinFaceTriangle.every(selected)) mannequinFaceRemoved.push(mannequinFaceTriangle);
    else { mannequinFaceKept.push(mannequinFaceTriangle);mannequinFaceParent[find(mannequinFaceTriangle[0])]=find(mannequinFaceTriangle[1]);mannequinFaceParent[find(mannequinFaceTriangle[1])]=find(mannequinFaceTriangle[2]); }
  }
   
   
  const mannequinFaceSizes=new Map();for(const keptItem of mannequinFaceKept){const rootNode=find(keptItem[0]);mannequinFaceSizes.set(rootNode,(mannequinFaceSizes.get(rootNode)||0)+1);}
  const mannequinFaceLargest=[...mannequinFaceSizes].sort((mannequinFaceFirst,mannequinFaceSecond)=>mannequinFaceSecond[1]-mannequinFaceFirst[1])[0]?.[0];
  const mannequinFaceShell=mannequinFaceKept.filter(keptItem=>find(keptItem[0])===mannequinFaceLargest), mannequinFaceEdges=new Map(), mannequinFaceUsed=new Set(mannequinFaceShell.flat());
  for(const shellItem of mannequinFaceShell)for(let mannequinFaceComponentIndex=0;mannequinFaceComponentIndex<3;mannequinFaceComponentIndex++){
    const triangleEntry=shellItem[mannequinFaceComponentIndex],triangleEntry2=shellItem[(mannequinFaceComponentIndex+1)%3],lookupKey=Math.min(triangleEntry,triangleEntry2)+','+Math.max(triangleEntry,triangleEntry2);
    if(mannequinFaceEdges.has(lookupKey))mannequinFaceEdges.delete(lookupKey);else mannequinFaceEdges.set(lookupKey,[triangleEntry2,triangleEntry]);
  }
  const mannequinFaceNext=new Map(mannequinFaceEdges.values()), mannequinFaceBoundary=[], nextValue=mannequinFaceNext.keys().next().value;
  let mannequinFaceAt=nextValue;
  while(mannequinFaceAt!==undefined&&!mannequinFaceBoundary.includes(mannequinFaceAt)){mannequinFaceBoundary.push(mannequinFaceAt);mannequinFaceAt=mannequinFaceNext.get(mannequinFaceAt);}
  if(mannequinFaceAt!==nextValue||mannequinFaceBoundary.length!==mannequinFaceEdges.size||mannequinFaceBoundary.length<3)throw Error('Face cut did not produce one closed boundary');
  const mannequinFaceFree=[...new Set(mannequinFaceRemoved.flat())].filter(mannequinFaceIndex=>!mannequinFaceUsed.has(mannequinFaceIndex));
  const reserve = reservePoint => {
    let reserveBest=-1,reserveDistance=Infinity;
    for(const freeItem of mannequinFaceFree){const reserveDifference=(bodyVertices[3*freeItem]-reservePoint[0])**2+(bodyVertices[3*freeItem+1]-reservePoint[1])**2;if(reserveDifference<reserveDistance){reserveDistance=reserveDifference;reserveBest=freeItem;}}
    if(reserveBest<0)throw Error('No face vertex available for coarse cap');
    mannequinFaceFree.splice(mannequinFaceFree.indexOf(reserveBest),1);mannequinFaceVertices.set(reservePoint,3*reserveBest);return reserveBest;
  };
   
   
  let mannequinFaceNose=-1;
  for(let mannequinFaceIndex=0;mannequinFaceIndex<bodyVertices.length/3;mannequinFaceIndex++)if(bodyVertices[3*mannequinFaceIndex+1]>mannequinFaceBottom+.12*(mannequinFaceTop-mannequinFaceBottom)&&bodyVertices[3*mannequinFaceIndex+1]<mannequinFaceTop-.15*(mannequinFaceTop-mannequinFaceBottom)&&Math.abs(bodyVertices[3*mannequinFaceIndex]-centerX)<mannequinFaceRx*.30&&(mannequinFaceNose<0||bodyVertices[3*mannequinFaceIndex+2]>bodyVertices[3*mannequinFaceNose+2]))mannequinFaceNose=mannequinFaceIndex;
  if(mannequinFaceNose<0)throw Error('Cannot locate nose tip');
  const point=pointIndex=>Array.from(mannequinFaceVertices.subarray(pointIndex*3,pointIndex*3+3));
  const mannequinFaceCandidates=[...new Set([...mannequinFaceRemoved.flat(),...mannequinFaceBoundary])],mannequinFaceCloud=mannequinFaceCandidates.map(candidateItem=>Array.from(bodyVertices.subarray(candidateItem*3,candidateItem*3+3)));
  const mannequinFaceEnvelope=faceEnvelope(mannequinFaceCloud),mannequinFaceNoseTip=[centerX,bodyVertices[3*mannequinFaceNose+1],bodyVertices[3*mannequinFaceNose+2]];
   
   
   
  const mannequinFacePressDepth=mannequinFaceRz*.16,mannequinFacePressBlend=mannequinFaceRz*.24,mannequinFaceDepthCap=mannequinFaceNoseTip[2]-mannequinFacePressDepth;
  const pressedHeight=(pressedHeightCoordX,pressedHeightCoordY)=>{
    const pressedHeightCoordZ=mannequinFaceEnvelope.height(pressedHeightCoordX,pressedHeightCoordY),pressedHeightHeight=Math.max(0,1-Math.abs(pressedHeightCoordZ-mannequinFaceDepthCap)/mannequinFacePressBlend);
    return Math.min(pressedHeightCoordZ,mannequinFaceDepthCap)-pressedHeightHeight*pressedHeightHeight*mannequinFacePressBlend*.25;
  };
   
   
   
  const mannequinFaceBlurRadius=[mannequinFaceRx*.08,mannequinFaceRy*.055],mannequinFaceBlurKernel=[1,2,1];
  const surfaceHeight=(surfaceHeightCoordX,surfaceHeightCoordY,surfaceHeightResult)=>{
    const surfaceHeightCoordZ=pressedHeight(surfaceHeightCoordX,surfaceHeightCoordY),surfaceHeightFraction=Math.max(0,Math.min(1,(surfaceHeightResult-.72)/.22)),surfaceHeightWeight=1-surfaceHeightFraction*surfaceHeightFraction*(3-2*surfaceHeightFraction);
    if(!surfaceHeightWeight)return surfaceHeightCoordZ;
    let surfaceHeightSum=0;
    for(let surfaceHeightInnerIndex=-1;surfaceHeightInnerIndex<=1;surfaceHeightInnerIndex++)for(let surfaceHeightIndex=-1;surfaceHeightIndex<=1;surfaceHeightIndex++)surfaceHeightSum+=mannequinFaceBlurKernel[surfaceHeightIndex+1]*mannequinFaceBlurKernel[surfaceHeightInnerIndex+1]*pressedHeight(surfaceHeightCoordX+surfaceHeightIndex*mannequinFaceBlurRadius[0],surfaceHeightCoordY+surfaceHeightInnerIndex*mannequinFaceBlurRadius[1]);
    return surfaceHeightCoordZ+surfaceHeightWeight*(surfaceHeightSum/16-surfaceHeightCoordZ);
  };
  const mannequinFacePressedTip=[centerX,mannequinFaceNoseTip[1],surfaceHeight(centerX,mannequinFaceNoseTip[1],0)],mannequinFaceTip=reserve(mannequinFacePressedTip);
  const mannequinFaceContacts=new Set();
   
   
  for(const frontItem of mannequinFaceEnvelope.front)if(Math.abs(frontItem.n.reduce((mannequinFaceSample,mannequinFaceVertex,mannequinFaceComponentIndex)=>mannequinFaceSample+mannequinFaceVertex*mannequinFaceNoseTip[mannequinFaceComponentIndex],0)-frontItem.d)<.00015)for(const elementId of frontItem.ids)mannequinFaceContacts.add(mannequinFaceCandidates[elementId]);
  const mannequinFaceCap=[],mannequinFaceRings=[],mannequinFaceSteps=18;
   
   
  for(let stepIndex=1;stepIndex<=mannequinFaceSteps;stepIndex++){
    const mannequinFaceResult=.98*stepIndex/mannequinFaceSteps;
    mannequinFaceRings.push(mannequinFaceBoundary.map(boundaryItem=>{const mannequinFaceFirst=point(boundaryItem),mannequinFaceCoordX=centerX+(mannequinFaceFirst[0]-centerX)*mannequinFaceResult,mannequinFaceCoordY=mannequinFaceNoseTip[1]+(mannequinFaceFirst[1]-mannequinFaceNoseTip[1])*mannequinFaceResult;return reserve([mannequinFaceCoordX,mannequinFaceCoordY,surfaceHeight(mannequinFaceCoordX,mannequinFaceCoordY,mannequinFaceResult)]);}));
  }
   
  for(let boundaryIndex=0;boundaryIndex<mannequinFaceBoundary.length;boundaryIndex++)mannequinFaceCap.push([mannequinFaceTip,mannequinFaceRings[0][boundaryIndex],mannequinFaceRings[0][(boundaryIndex+1)%mannequinFaceBoundary.length]]);
  const stitch=(stitchInner,stitchOuter)=>{for(let boundaryIndex=0;boundaryIndex<mannequinFaceBoundary.length;boundaryIndex++){const stitchComponentIndex=(boundaryIndex+1)%mannequinFaceBoundary.length;mannequinFaceCap.push([stitchInner[boundaryIndex],stitchOuter[boundaryIndex],stitchOuter[stitchComponentIndex]],[stitchInner[boundaryIndex],stitchOuter[stitchComponentIndex],stitchInner[stitchComponentIndex]]);}};
  for(let ringIndex=1;ringIndex<mannequinFaceRings.length;ringIndex++)stitch(mannequinFaceRings[ringIndex-1],mannequinFaceRings[ringIndex]);
  const capLength=mannequinFaceCap.length;
  stitch(mannequinFaceRings.at(-1),mannequinFaceBoundary);
  const triangleList=[...mannequinFaceShell,...mannequinFaceCap].flat(),mannequinFaceSourceIndices=Uint32Array.from([...new Set(triangleList)].sort((mannequinFaceFirst,mannequinFaceSecond)=>mannequinFaceFirst-mannequinFaceSecond));
  const mannequinFaceRemap=new Int32Array(bodyVertices.length/3).fill(-1),mannequinFaceCompact=new Float32Array(mannequinFaceSourceIndices.length*3);
  mannequinFaceSourceIndices.forEach((sourceIndexItem,sourceIndexIndex)=>{mannequinFaceRemap[sourceIndexItem]=sourceIndexIndex;mannequinFaceCompact.set(mannequinFaceVertices.subarray(sourceIndexItem*3,sourceIndexItem*3+3),sourceIndexIndex*3);});
  const mannequinFaceCapVertices=[mannequinFaceTip,...mannequinFaceRings.flat()].map(mannequinFaceIndex=>mannequinFaceRemap[mannequinFaceIndex]);
  const mannequinFaceSupportPlanes=mannequinFaceEnvelope.front.map(frontItem=>({n:frontItem.n,d:frontItem.d}));
  const result = {...mannequinFaceBody,vertices:mannequinFaceCompact,sourceIndices:mannequinFaceSourceIndices,faces:Uint32Array.from(triangleList,mannequinFaceIndex=>mannequinFaceRemap[mannequinFaceIndex]),face:{style:'nose-tangent-envelope',bottom:mannequinFaceBottom,boundary:mannequinFaceBoundary.length,triangles:mannequinFaceCap.length,frontTriangles:capLength,removed:mannequinFacePack.faces.length/3-mannequinFaceShell.length,inserted:mannequinFaceCapVertices.length,center:[centerX,centerY,centerZ],radius:[mannequinFaceRx,mannequinFaceRy,mannequinFaceRz],collarRings:1,interpolation:'convex-support-envelope',noseTip:mannequinFaceNoseTip,pressedTip:mannequinFacePressedTip,pressDepth:mannequinFacePressDepth,pressBlend:mannequinFacePressBlend,finish:{method:'gaussian-depth',radius:mannequinFaceBlurRadius},capVertices:mannequinFaceCapVertices,frontVertices:mannequinFaceCapVertices,seamVertices:mannequinFaceBoundary.map(boundaryItem=>mannequinFaceRemap[boundaryItem]),planes:mannequinFaceEnvelope.front.length,supportPlanes:mannequinFaceSupportPlanes,envelopeSourceIndices:mannequinFaceCandidates,tangentContacts:[...mannequinFaceContacts].map(mannequinFaceIndex=>Array.from(bodyVertices.subarray(3*mannequinFaceIndex,3*mannequinFaceIndex+3)))}};
  if (cache) {
    const capPositions = new Float32Array(mannequinFaceCapVertices.length * 3);
    mannequinFaceCapVertices.forEach((vertex, index) => capPositions.set(result.vertices.subarray(vertex * 3, vertex * 3 + 3), index * 3));
    cache.previous = {pack: mannequinFacePack, minY: mannequinFaceLow, maxY: mannequinFaceTop, cutoffY: mannequinFaceBottom, headX: centerX, previousVertices: bodyVertices, sourceIndices: result.sourceIndices, faces: result.faces, face: result.face, capPositions};
  }
  return result;
}
