 
 
 
const TYPES = {uint8: Uint8Array, uint16: Uint16Array, int16: Int16Array, float32: Float32Array};
export function loadPack(dataBuffer) {
  const binaryBytes = dataBuffer instanceof Uint8Array ? dataBuffer : new Uint8Array(dataBuffer), loadPackView = new DataView(binaryBytes.buffer, binaryBytes.byteOffset, binaryBytes.byteLength);
  if (String.fromCharCode(...binaryBytes.subarray(0, 4)) !== 'ANPK') throw Error('Not an Anny pack');
  const uint32 = loadPackView.getUint32(4, true), recordHeader = JSON.parse(new TextDecoder().decode(binaryBytes.subarray(8, 8 + uint32))), loadPackBase = 8 + uint32, loadPackData = {};
  for (const sectionItem of recordHeader.sections) { const tYPESEntry = TYPES[sectionItem.dtype]; if (!tYPESEntry) throw Error('Unsupported section type ' + sectionItem.dtype); const loadPackElementCount = sectionItem.shape.reduce((annyPackFirst, annyPackSecond) => annyPackFirst * annyPackSecond, 1), startOffset = binaryBytes.byteOffset + loadPackBase + sectionItem.offset; loadPackData[sectionItem.name] = new tYPESEntry(binaryBytes.buffer.slice(startOffset, startOffset + loadPackElementCount * tYPESEntry.BYTES_PER_ELEMENT)); }
  if (recordHeader.mode !== 'corners') throw Error('Unsupported pack mode ' + recordHeader.mode);
  const loadPackLocal = new Map(); let loadPackAt = 0;
  recordHeader.local.forEach((localItem, localIndex2) => { loadPackLocal.set(localItem.change + (localItem.sign > 0 ? '+' : '-'), {index: localIndex2, start: loadPackAt, count: localItem.count, scale: loadPackData.localDelta instanceof Int16Array ? localItem.scale / 32767 : 1}); loadPackAt += localItem.count; });
  return {header:recordHeader, data:loadPackData, local:loadPackLocal, faces: Uint32Array.from(loadPackData.faces), bone: Object.fromEntries(recordHeader.bones.map((boneItem, boneIndex) => [boneItem, boneIndex])), changes: [...new Set(recordHeader.local.map(localItem => localItem.change))]};
}
 
function weights1D(fieldValue, weights1DAnchors) {
  const anchorsLength = weights1DAnchors.length, weights1DWeight = new Float64Array(anchorsLength), weights1DVertex = Math.min(weights1DAnchors[anchorsLength - 1], Math.max(weights1DAnchors[0], fieldValue)); let weights1DIndex = 1; while (weights1DIndex < anchorsLength - 1 && weights1DAnchors[weights1DIndex] < weights1DVertex) weights1DIndex++;
  const weights1DFirst = (weights1DVertex - weights1DAnchors[weights1DIndex - 1]) / (weights1DAnchors[weights1DIndex] - weights1DAnchors[weights1DIndex - 1]); weights1DWeight[weights1DIndex - 1] = 1 - weights1DFirst; weights1DWeight[weights1DIndex] = weights1DFirst; return weights1DWeight;
}
 
 
export function forward(forwardPack, forwardPhenotypes = {}, forwardLocal = {}) {
  const {header:recordHeader, data:forwardData} = forwardPack, headerVertexCount = recordHeader.vertexCount, bonesLength = recordHeader.bones.length, headerRank = recordHeader.rank;
  let forwardLambda = new Float64Array([1]);
  recordHeader.phenotypes.forEach((phenotypeItem, phenotypeIndex) => { const annyPackWeight = weights1D(forwardPhenotypes[phenotypeItem] ?? .5, recordHeader.anchors[phenotypeIndex]), annyPackNext = new Float64Array(forwardLambda.length * annyPackWeight.length); for (let lambdaIndex = 0; lambdaIndex < forwardLambda.length; lambdaIndex++) for (let weightIndex = 0; weightIndex < annyPackWeight.length; weightIndex++) annyPackNext[lambdaIndex * annyPackWeight.length + weightIndex] = forwardLambda[lambdaIndex] * annyPackWeight[weightIndex]; forwardLambda = annyPackNext; });
  const coordinates = new Float64Array(headerRank); for (let lambdaIndex = 0; lambdaIndex < forwardLambda.length; lambdaIndex++) if (forwardLambda[lambdaIndex]) for (let resultIndex = 0; resultIndex < headerRank; resultIndex++) coordinates[resultIndex] += forwardLambda[lambdaIndex] * forwardData.cornerProjection[lambdaIndex * headerRank + resultIndex];
  const forwardVertices = new Float32Array(forwardData.template), forwardJoints = new Float32Array(forwardData.jointTemplate), forwardQuantised = forwardData.basis instanceof Int16Array;
  for (let resultIndex = 0; resultIndex < headerRank; resultIndex++) { const forwardFace = coordinates[resultIndex] * (forwardQuantised ? recordHeader.basisScale[resultIndex] / 32767 : 1), forwardOffset = resultIndex * headerVertexCount * 3; for (let forwardIndex = 0; forwardIndex < headerVertexCount * 3; forwardIndex++) forwardVertices[forwardIndex] += forwardFace * forwardData.basis[forwardOffset + forwardIndex]; const forwardOj = resultIndex * bonesLength * 3; for (let forwardIndex = 0; forwardIndex < bonesLength * 3; forwardIndex++) forwardJoints[forwardIndex] += coordinates[resultIndex] * forwardData.jointBasis[forwardOj + forwardIndex]; }
  for (const [forwardChange, fieldValue] of Object.entries(forwardLocal)) { if (!fieldValue) continue; const forwardSample = forwardPack.local.get(forwardChange + (fieldValue > 0 ? '+' : '-')); if (!forwardSample) throw Error('Unknown local change ' + forwardChange); const forwardComponent = Math.abs(fieldValue), forwardFace = forwardComponent * forwardSample.scale;
    for (let elementIndex = 0; elementIndex < forwardSample.count; elementIndex++) { const forwardVertex = forwardData.localIndex[forwardSample.start + elementIndex] * 3, forwardDifference = (forwardSample.start + elementIndex) * 3; forwardVertices[forwardVertex] += forwardFace * forwardData.localDelta[forwardDifference]; forwardVertices[forwardVertex + 1] += forwardFace * forwardData.localDelta[forwardDifference + 1]; forwardVertices[forwardVertex + 2] += forwardFace * forwardData.localDelta[forwardDifference + 2]; }
    const forwardOj = forwardSample.index * bonesLength * 3; for (let forwardIndex = 0; forwardIndex < bonesLength * 3; forwardIndex++) forwardJoints[forwardIndex] += forwardComponent * forwardData.localJoints[forwardOj + forwardIndex]; }
  return {vertices:forwardVertices, joints:forwardJoints};
}
export const jointAt = (jointAtPack, jointAtJoints, entryName) => { const boneEntry = jointAtPack.bone[entryName]; if (boneEntry === undefined) throw Error('Unknown bone ' + entryName); return [jointAtJoints[3 * boneEntry], jointAtJoints[3 * boneEntry + 1], jointAtJoints[3 * boneEntry + 2]]; };
 
export function armAngle(armAnglePack, armAngleJoints, armAngleSide = 'L') { const armAngleFirst = jointAt(armAnglePack, armAngleJoints, 'upperarm01.' + armAngleSide), armAngleWeight = jointAt(armAnglePack, armAngleJoints, 'wrist.' + armAngleSide); return Math.atan2(armAngleFirst[1] - armAngleWeight[1], Math.abs(armAngleWeight[0] - armAngleFirst[0])) * 180 / Math.PI; }
const LIMBS = {arm: ['upperarm01', 'wrist'], leg: ['upperleg01', 'foot']};
 
 
 
export function poseLimbs(poseLimbsPack, poseLimbsBody, poseLimbsDirections, {straightenArms:poseLimbsStraightenArms=false}={}) {
  const {header:recordHeader, data:poseLimbsData} = poseLimbsPack, headerVertexCount = recordHeader.vertexCount, bonesLength = recordHeader.bones.length, poseLimbsChildren = recordHeader.parents.map(() => []);
  recordHeader.parents.forEach((parentItem, parentIndex) => { if (parentItem >= 0) poseLimbsChildren[parentItem].push(parentIndex); });
  let poseLimbsCurrent = {vertices: new Float32Array(poseLimbsBody.vertices), joints: new Float32Array(poseLimbsBody.joints)};
  const poseLimbsLimbs=poseLimbsStraightenArms?{forearm:['lowerarm01','wrist'],...LIMBS}:LIMBS;
  for (const poseLimbsSide of ['L', 'R']) for (const [poseLimbsLimb, [poseLimbsRootName, poseLimbsEndName]] of Object.entries(poseLimbsLimbs)) {
     
    const targetValue = poseLimbsLimb==='forearm'?jointAt(poseLimbsPack,poseLimbsCurrent.joints,'lowerarm01.'+poseLimbsSide).map((jointAtItem,jointAtIndex)=>jointAtItem-jointAt(poseLimbsPack,poseLimbsCurrent.joints,'upperarm01.'+poseLimbsSide)[jointAtIndex]):poseLimbsDirections[poseLimbsSide]?.[poseLimbsLimb]; if (!targetValue) continue;
    const rootNode = poseLimbsPack.bone[poseLimbsRootName + '.' + poseLimbsSide], poseLimbsInLimb = new Uint8Array(bonesLength), poseLimbsStack = [rootNode]; while (poseLimbsStack.length) { const poseLimbsSecond2 = poseLimbsStack.pop(); poseLimbsInLimb[poseLimbsSecond2] = 1; poseLimbsStack.push(...poseLimbsChildren[poseLimbsSecond2]); }
    const poseLimbsPoint = jointAt(poseLimbsPack, poseLimbsCurrent.joints, poseLimbsRootName + '.' + poseLimbsSide), poseLimbsEntry = jointAt(poseLimbsPack, poseLimbsCurrent.joints, poseLimbsEndName + '.' + poseLimbsSide), poseLimbsFirst = unit3(poseLimbsEntry.map((listEntry, entryIndex) => listEntry - poseLimbsPoint[entryIndex])), poseLimbsSecond = unit3(targetValue);
    const poseLimbsVertex = [poseLimbsFirst[1] * poseLimbsSecond[2] - poseLimbsFirst[2] * poseLimbsSecond[1], poseLimbsFirst[2] * poseLimbsSecond[0] - poseLimbsFirst[0] * poseLimbsSecond[2], poseLimbsFirst[0] * poseLimbsSecond[1] - poseLimbsFirst[1] * poseLimbsSecond[0]], poseLimbsComponent = poseLimbsFirst[0] * poseLimbsSecond[0] + poseLimbsFirst[1] * poseLimbsSecond[1] + poseLimbsFirst[2] * poseLimbsSecond[2], poseLimbsS2 = poseLimbsVertex[0] * poseLimbsVertex[0] + poseLimbsVertex[1] * poseLimbsVertex[1] + poseLimbsVertex[2] * poseLimbsVertex[2];
    if (poseLimbsS2 < 1e-16) continue;
    const poseLimbsK = [[0, -poseLimbsVertex[2], poseLimbsVertex[1]], [poseLimbsVertex[2], 0, -poseLimbsVertex[0]], [-poseLimbsVertex[1], poseLimbsVertex[0], 0]], poseLimbsFace = (1 - poseLimbsComponent) / poseLimbsS2, poseLimbsR = [0, 1, 2].map(annyPackIndex => [0, 1, 2].map(annyPackInnerIndex => (annyPackIndex === annyPackInnerIndex ? 1 : 0) + poseLimbsK[annyPackIndex][annyPackInnerIndex] + poseLimbsFace * (poseLimbsK[annyPackIndex][0] * poseLimbsK[0][annyPackInnerIndex] + poseLimbsK[annyPackIndex][1] * poseLimbsK[1][annyPackInnerIndex] + poseLimbsK[annyPackIndex][2] * poseLimbsK[2][annyPackInnerIndex])));
    const turn = (turnCoordX, turnCoordY, turnCoordZ) => { const turnDifference = [turnCoordX - poseLimbsPoint[0], turnCoordY - poseLimbsPoint[1], turnCoordZ - poseLimbsPoint[2]]; return poseLimbsR.map((rItem, rIndex) => poseLimbsPoint[rIndex] + rItem[0] * turnDifference[0] + rItem[1] * turnDifference[1] + rItem[2] * turnDifference[2]); };
    const poseLimbsVertices = new Float32Array(poseLimbsCurrent.vertices), poseLimbsJoints = new Float32Array(poseLimbsCurrent.joints);
    for (let nvIndex = 0; nvIndex < headerVertexCount; nvIndex++) { let poseLimbsWeight = 0, poseLimbsTotal = 0; for (let poseLimbsComponentIndex = 0; poseLimbsComponentIndex < 4; poseLimbsComponentIndex++) { poseLimbsTotal += poseLimbsData.skinWeight[4 * nvIndex + poseLimbsComponentIndex]; if (poseLimbsInLimb[poseLimbsData.skinIndex[4 * nvIndex + poseLimbsComponentIndex]]) poseLimbsWeight += poseLimbsData.skinWeight[4 * nvIndex + poseLimbsComponentIndex]; } if (!poseLimbsWeight) continue; poseLimbsWeight /= poseLimbsTotal; const poseLimbsSample = turn(poseLimbsCurrent.vertices[3 * nvIndex], poseLimbsCurrent.vertices[3 * nvIndex + 1], poseLimbsCurrent.vertices[3 * nvIndex + 2]); for (let poseLimbsComponentIndex = 0; poseLimbsComponentIndex < 3; poseLimbsComponentIndex++) poseLimbsVertices[3 * nvIndex + poseLimbsComponentIndex] += poseLimbsWeight * (poseLimbsSample[poseLimbsComponentIndex] - poseLimbsCurrent.vertices[3 * nvIndex + poseLimbsComponentIndex]); }
    for (let nbIndex = 0; nbIndex < bonesLength; nbIndex++) if (poseLimbsInLimb[nbIndex]) poseLimbsJoints.set(turn(poseLimbsCurrent.joints[3 * nbIndex], poseLimbsCurrent.joints[3 * nbIndex + 1], poseLimbsCurrent.joints[3 * nbIndex + 2]), 3 * nbIndex);
    poseLimbsCurrent = {vertices:poseLimbsVertices, joints:poseLimbsJoints};
  }
  return poseLimbsCurrent;
}
const unit3 = unit3First => { const unit3ElementCount = Math.hypot(unit3First[0], unit3First[1], unit3First[2]); return unit3First.map(firstComponent => firstComponent / unit3ElementCount); };

 
 
export function poseFittingLimbs(poseFittingLimbsPack,poseFittingLimbsBody,poseFittingLimbsDirections){
 const poseFittingLimbsFirst=Math.PI/4;
 return poseLimbs(poseFittingLimbsPack,poseFittingLimbsBody,{L:{...poseFittingLimbsDirections.L,arm:[Math.cos(poseFittingLimbsFirst),-Math.sin(poseFittingLimbsFirst),0]},R:{...poseFittingLimbsDirections.R,arm:[-Math.cos(poseFittingLimbsFirst),-Math.sin(poseFittingLimbsFirst),0]}},{straightenArms:true});
}
