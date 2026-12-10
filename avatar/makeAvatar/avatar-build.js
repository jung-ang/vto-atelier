 
 
 
 
import {forward, poseFittingLimbs, jointAt} from './anny-pack.js';
import {writeMan} from './man-writer.js';
import {fitBodyPlacement} from './placement-regions.js';
import {fitArmDispatches} from './arm-placement.js';
 
export const ANNY_BONES_BY_LANDMARK = {Joint: ['root'], Pelvis: ['root'], Spine: ['spine05'], Spine3: ['spine01'], Neck: ['neck01'], Neck1: ['neck02'], Head_Tip: ['head']};
for (const [avatarBuildSample, avatarBuildFirst] of [['Left', 'L'], ['Right', 'R']]) Object.assign(ANNY_BONES_BY_LANDMARK, {[avatarBuildSample + '_Shoulder']: ['clavicle.' + avatarBuildFirst], [avatarBuildSample + '_Arm']: ['upperarm01.' + avatarBuildFirst], [avatarBuildSample + '_ForeArm_middie']: ['lowerarm01.' + avatarBuildFirst, 'wrist.' + avatarBuildFirst], [avatarBuildSample + '_Hand']: ['wrist.' + avatarBuildFirst], [avatarBuildSample + '_thigh']: ['upperleg01.' + avatarBuildFirst], [avatarBuildSample + '_shin']: ['lowerleg01.' + avatarBuildFirst], [avatarBuildSample + '_ankle']: ['foot.' + avatarBuildFirst]});
const sub = (subFirst, subSecond) => subFirst.map((firstComponent, firstIndex) => firstComponent - subSecond[firstIndex]), add = (addFirst, addSecond) => addFirst.map((firstComponent, firstIndex) => firstComponent + addSecond[firstIndex]), scale = (scaleFirst, scaleSample) => scaleFirst.map(firstComponent => firstComponent * scaleSample), norm = normFirst => Math.hypot(...normFirst), unit = unitFirst => scale(unitFirst, 1 / norm(unitFirst));
const cross = (crossFirst, crossSecond) => [crossFirst[1] * crossSecond[2] - crossFirst[2] * crossSecond[1], crossFirst[2] * crossSecond[0] - crossFirst[0] * crossSecond[2], crossFirst[0] * crossSecond[1] - crossFirst[1] * crossSecond[0]];
export function bodyHeight(bodyHeightVertices) { let bodyHeightLowerBound = Infinity, bodyHeightUpperBound = -Infinity; for (let vertexIndex = 1; vertexIndex < bodyHeightVertices.length; vertexIndex += 3) { bodyHeightLowerBound = Math.min(bodyHeightLowerBound, bodyHeightVertices[vertexIndex]); bodyHeightUpperBound = Math.max(bodyHeightUpperBound, bodyHeightVertices[vertexIndex]); } return bodyHeightUpperBound - bodyHeightLowerBound; }

export function annyJoints(annyJointsPack, annyJointsBody) {
  const outputBuffer = {}; for (const [entryName, skeletonBones] of Object.entries(ANNY_BONES_BY_LANDMARK)) outputBuffer[entryName] = scale(skeletonBones.map(boneItem => jointAt(annyJointsPack, annyJointsBody.joints, boneItem)).reduce(add), 1 / skeletonBones.length);
  let annyJointsTop = -Infinity; for (let vertexIndex = 1; vertexIndex < annyJointsBody.vertices.length; vertexIndex += 3) annyJointsTop = Math.max(annyJointsTop, annyJointsBody.vertices[vertexIndex]); outputBuffer.Head_Tip = [outputBuffer.Head_Tip[0], annyJointsTop, outputBuffer.Head_Tip[2]];
  return outputBuffer;
}
export const hipCentre = hipCentreInnerIndex => scale(add(hipCentreInnerIndex.Left_thigh, hipCentreInnerIndex.Right_thigh), .5);
 
export function computeCorrectedJointPositions(pack, body, convention) {
  const jointPositions = annyJoints(pack, body), height = bodyHeight(body.vertices), outputBuffer = {};
  for (const [entryName, position] of Object.entries(jointPositions)) outputBuffer[entryName] = add(position, scale(convention.correction[entryName] || [0, 0, 0], height));
  return outputBuffer;
}
const rows = rowsMatrix => [0, 1, 2, 3].map(avatarBuildIndex => [0, 1, 2, 3].map(avatarBuildInnerIndex => rowsMatrix[4 * avatarBuildInnerIndex + avatarBuildIndex])), colMajor = colMajorR => [0, 1, 2, 3].flatMap(avatarBuildInnerIndex => colMajorR.map(rItem => rItem[avatarBuildInnerIndex]));
const mul = (mulA, mulB) => mulA.map(aItem => mulB[0].map((bItem, bIndex) => aItem.reduce((avatarBuildSample, avatarBuildCoordX, avatarBuildComponentIndex) => avatarBuildSample + avatarBuildCoordX * mulB[avatarBuildComponentIndex][bIndex], 0)));
 
function jointFrame(jointFrameP0, jointFrameP1, jointFrameHint) { const jointFrameCoordY = unit(sub(jointFrameP1, jointFrameP0)), jointFrameCoordX = unit(cross(jointFrameCoordY, jointFrameHint)), jointFrameCoordZ = cross(jointFrameCoordX, jointFrameCoordY), jointFrameOffset = scale(add(jointFrameP0, jointFrameP1), .5); return [[jointFrameCoordX[0], jointFrameCoordY[0], jointFrameCoordZ[0], jointFrameOffset[0]], [jointFrameCoordX[1], jointFrameCoordY[1], jointFrameCoordZ[1], jointFrameOffset[1]], [jointFrameCoordX[2], jointFrameCoordY[2], jointFrameCoordZ[2], jointFrameOffset[2]], [0, 0, 0, 1]]; }
const rigidInverse = rigidInverseF => { const rigidInverseR = [0, 1, 2].map(avatarBuildIndex => [0, 1, 2].map(avatarBuildInnerIndex => rigidInverseF[avatarBuildInnerIndex][avatarBuildIndex])), rigidInverseFraction = rigidInverseR.map(rItem => -(rItem[0] * rigidInverseF[0][3] + rItem[1] * rigidInverseF[1][3] + rItem[2] * rigidInverseF[2][3])); return [[...rigidInverseR[0], rigidInverseFraction[0]], [...rigidInverseR[1], rigidInverseFraction[1]], [...rigidInverseR[2], rigidInverseFraction[2]], [0, 0, 0, 1]]; };
 
export function placeDispatches(placeDispatchesJoints, placeDispatchesConvention, {fitLength:placeDispatchesFitLength=false}={}) {
   
  return (placeDispatchesConvention.dispatches ?? []).map(avatarBuildPoint => {
    const avatarBuildT0 = scale(placeDispatchesConvention.joints[avatarBuildPoint.joint0], 1000), avatarBuildT1 = scale(placeDispatchesConvention.joints[avatarBuildPoint.joint1], 1000), avatarBuildN0 = scale(placeDispatchesJoints[avatarBuildPoint.joint0], 1000), avatarBuildN1 = scale(placeDispatchesJoints[avatarBuildPoint.joint1], 1000), avatarBuildM = rows(avatarBuildPoint.matrix);
    const avatarBuildDirection = sub(avatarBuildT1, avatarBuildT0), avatarBuildHint = [2, 0, 1].map(avatarBuildComponentIndex => [avatarBuildM[0][avatarBuildComponentIndex], avatarBuildM[1][avatarBuildComponentIndex], avatarBuildM[2][avatarBuildComponentIndex]]).find(mapItem => norm(cross(avatarBuildDirection, mapItem)) > 1e-5 * norm(avatarBuildDirection) * norm(mapItem));
    const avatarBuildPlaced = mul(mul(jointFrame(avatarBuildN0, avatarBuildN1, avatarBuildHint), rigidInverse(jointFrame(avatarBuildT0, avatarBuildT1, avatarBuildHint))), avatarBuildM), avatarBuildLengthScale=placeDispatchesFitLength?norm(sub(avatarBuildN1,avatarBuildN0))/norm(avatarBuildDirection):1, avatarBuildCoordY=unit(sub(avatarBuildN1,avatarBuildN0)), avatarBuildCentre=scale(add(avatarBuildN0,avatarBuildN1),.5), avatarBuildAlong=avatarBuildPlaced.slice(0,3).reduce((avatarBuildSample,avatarBuildResult,avatarBuildComponentIndex)=>avatarBuildSample+(avatarBuildResult[3]-avatarBuildCentre[avatarBuildComponentIndex])*avatarBuildCoordY[avatarBuildComponentIndex],0);
    for(let avatarBuildComponentIndex=0;avatarBuildComponentIndex<3;avatarBuildComponentIndex++)avatarBuildPlaced[avatarBuildComponentIndex][3]+=avatarBuildCoordY[avatarBuildComponentIndex]*avatarBuildAlong*(avatarBuildLengthScale-1);
    return {...avatarBuildPoint, height:avatarBuildPoint.height*avatarBuildLengthScale, matrix: colMajor(avatarBuildPlaced)};
  });
}
 
 
 
export async function buildAvatar(avatarPack, avatarConventions, parameters, {dispatchSize:avatarDispatchSize = 'scale', rig:skeletonRig = true} = {}) {
  const conventionEntry = avatarConventions[parameters.sex]; if (!conventionEntry) throw Error('No dispatch convention for ' + parameters.sex);
  const avatarRest = forward(avatarPack, {...parameters.phenotypes, gender: parameters.sex === 'female' ? 1 : 0}, parameters.local || {}), avatarBody = poseFittingLimbs(avatarPack, avatarRest, conventionEntry.limbs);
  return buildFromBody(avatarPack, conventionEntry, avatarBody, {name: parameters.name, dispatchSize:avatarDispatchSize, rig:skeletonRig});
}
 
 
export async function buildFromBody(fromBodyPack, fromBodyConvention, fromBodyBody, {name:entryName, dispatchSize:fromBodyDispatchSize = 'scale', rig:skeletonRig = true, editorState} = {}) {
  const fromBodyJoints = computeCorrectedJointPositions(fromBodyPack, fromBodyBody, fromBodyConvention);
  const fromBodySkeleton = skeletonRig ? buildRig(fromBodyPack, fromBodyBody) : null;
  const placementRegions=buildPlacementRegions(fromBodyPack,fromBodyBody,fromBodyConvention,{dispatchSize:fromBodyDispatchSize,skeleton:fromBodySkeleton});
  const binaryBytes = await writeMan({positions: fromBodyBody.vertices, triangles: fromBodyBody.faces || fromBodyPack.faces, dispatches:placementRegions, rig: fromBodySkeleton, name:entryName,editorState,generator:fromBodyDispatchSize==='scale'&&fromBodySkeleton?'VTO avatar/ placement-v2 (Anny-based; wrist-band-v1)':undefined});
  return {bytes:binaryBytes, body:fromBodyBody, joints:fromBodyJoints, dispatches:placementRegions, rig: fromBodySkeleton, height: bodyHeight(fromBodyBody.vertices)};
}
 
export function buildPlacementRegions(placementRegionsPack,placementRegionsBody,placementRegionsConvention,{dispatchSize:placementRegionsDispatchSize='scale',skeleton:placementRegionsSkeleton=buildRig(placementRegionsPack,placementRegionsBody)}={}){
  let placementRegionsDispatches=placeDispatches(computeCorrectedJointPositions(placementRegionsPack,placementRegionsBody,placementRegionsConvention),placementRegionsConvention,{fitLength:placementRegionsDispatchSize==='scale'});
  if(placementRegionsDispatchSize==='scale')placementRegionsDispatches=scaleDispatches({positions:placementRegionsBody.vertices,arms:bodyArmMask(placementRegionsPack,placementRegionsBody)},placementRegionsDispatches);
  if(placementRegionsDispatchSize==='scale'&&placementRegionsSkeleton){
    const placementRegionsArms=bodyArmMask(placementRegionsPack,placementRegionsBody),triangleList=placementRegionsBody.faces||placementRegionsPack.faces,placementRegionsCore=[];
    for(let triangleIndex=0;triangleIndex<triangleList.length;triangleIndex+=3)if(![triangleList[triangleIndex],triangleList[triangleIndex+1],triangleList[triangleIndex+2]].some(avatarBuildInnerIndex=>placementRegionsArms[avatarBuildInnerIndex]))placementRegionsCore.push(triangleList[triangleIndex],triangleList[triangleIndex+1],triangleList[triangleIndex+2]);
    const placementRegionsPlacement={positions:placementRegionsBody.vertices,rig:placementRegionsSkeleton,dispatches:placementRegionsDispatches.map(dispatchItem=>({...dispatchItem,matrix:rows(dispatchItem.matrix).slice(0,3)}))};
    fitBodyPlacement(placementRegionsPlacement,{positions:placementRegionsBody.vertices,triangles:placementRegionsCore});
    placementRegionsDispatches=placementRegionsPlacement.dispatches.map(dispatchItem=>({...dispatchItem,matrix:colMajor([...dispatchItem.matrix,[0,0,0,1]])}));
    placementRegionsDispatches=fitArmDispatches({...placementRegionsBody,faces:triangleList},placementRegionsSkeleton,placementRegionsDispatches,placementRegionsArms);
  }
  return placementRegionsDispatches;
}
 
 
export const VTO_NAME = {root: 'Joint', spine05: 'Spine', spine04: 'Spine1', spine03: 'Spine2', spine01: 'Spine3', neck01: 'Neck', neck02: 'Neck1', head: 'Head'};
for (const [avatarBuildSample, avatarBuildFirst] of [['Left', 'L'], ['Right', 'R']]) Object.assign(VTO_NAME, {
  ['upperleg01.' + avatarBuildFirst]: avatarBuildSample + '_thigh', ['upperleg02.' + avatarBuildFirst]: avatarBuildSample + '_thigh1', ['lowerleg01.' + avatarBuildFirst]: avatarBuildSample + '_shin', ['lowerleg02.' + avatarBuildFirst]: avatarBuildSample + '_shin1', ['foot.' + avatarBuildFirst]: avatarBuildSample + '_ankle', ['toe3-1.' + avatarBuildFirst]: avatarBuildSample + '_toe',
  ['clavicle.' + avatarBuildFirst]: avatarBuildSample + '_Shoulder', ['upperarm01.' + avatarBuildFirst]: avatarBuildSample + '_Arm', ['upperarm02.' + avatarBuildFirst]: avatarBuildSample + '_Arm_middle', ['lowerarm01.' + avatarBuildFirst]: avatarBuildSample + '_ForeArm', ['lowerarm02.' + avatarBuildFirst]: avatarBuildSample + '_ForeArm_middie', ['wrist.' + avatarBuildFirst]: avatarBuildSample + '_Hand',
  ['finger3-1.' + avatarBuildFirst]: avatarBuildSample + '_HandMiddle1', ['finger3-2.' + avatarBuildFirst]: avatarBuildSample + '_HandMiddle2', ['finger3-3.' + avatarBuildFirst]: avatarBuildSample + '_HandMiddle3'});
 
 
 
export function buildRig(rigPack, rigBody) {
  const {header:recordHeader, data:rigData} = rigPack, bonesLength = recordHeader.bones.length, vertexCount2 = rigBody.vertices.length/3, source = sourceVertex => rigBody.sourceIndices?.[sourceVertex] ?? sourceVertex, P = pIndex => [rigBody.joints[3 * pIndex], rigBody.joints[3 * pIndex + 1], rigBody.joints[3 * pIndex + 2]];
  const nodeList = recordHeader.bones.map((boneItem, boneIndex) => ({id: boneIndex + 1, name: VTO_NAME[boneItem] || boneItem, parent: recordHeader.parents[boneIndex] < 0 ? null : recordHeader.parents[boneIndex] + 1, p: P(boneIndex)}));
  if (recordHeader.parents.filter(parentItem => parentItem < 0).length !== 1) throw Error('Anny rig must have one root');
   
  const tip = tipBone => { const boneEntry = rigPack.bone[tipBone], tipHeight = P(boneEntry), tipDifference = sub(tipHeight, P(recordHeader.parents[boneEntry])), tipComponentU = unit(tipDifference); let tipBest = tipHeight, tipFar = 0;
    for (let nvIndex = 0; nvIndex < vertexCount2; nvIndex++) if (rigData.skinIndex[4 * source(nvIndex)] === boneEntry) { const tipSample = [rigBody.vertices[3 * nvIndex], rigBody.vertices[3 * nvIndex + 1], rigBody.vertices[3 * nvIndex + 2]], tipFraction = (tipSample[0] - tipHeight[0]) * tipComponentU[0] + (tipSample[1] - tipHeight[1]) * tipComponentU[1] + (tipSample[2] - tipHeight[2]) * tipComponentU[2]; if (tipFraction > tipFar) { tipFar = tipFraction; tipBest = add(tipHeight, scale(tipComponentU, tipFraction)); } }
    return tipBest; };
  let rigTop = -Infinity; for (let vertexIndex = 1; vertexIndex < rigBody.vertices.length; vertexIndex += 3) rigTop = Math.max(rigTop, rigBody.vertices[vertexIndex]);
  const rigHead = P(rigPack.bone.head), add_ = (entryName, addParentBone, addPoint) => nodeList.push({id: 1001 + nodeList.length - bonesLength, name:entryName, parent: rigPack.bone[addParentBone] + 1, p:addPoint});
  add_('Pelvis', 'root', P(rigPack.bone.root)); add_('Head_Tip', 'head', [rigHead[0], rigTop, rigHead[2]]);
  for (const [rigSample, rigFirst] of [['Left', 'L'], ['Right', 'R']]) { add_(rigSample + '_HandMiddle_Tip', 'finger3-3.' + rigFirst, tip('finger3-3.' + rigFirst)); add_(rigSample + '_toe_Tip', 'toe3-3.' + rigFirst, tip('toe3-3.' + rigFirst)); }
  const rigInfluence = Array.from({length: vertexCount2}, (avatarBuildUnused, avatarBuildVertex) => { const outputBuffer = []; for (let avatarBuildComponentIndex = 0; avatarBuildComponentIndex < 4; avatarBuildComponentIndex++) { const skinWeightEntry = rigData.skinWeight[4 * source(avatarBuildVertex) + avatarBuildComponentIndex]; if (skinWeightEntry) outputBuffer.push([rigData.skinIndex[4 * source(avatarBuildVertex) + avatarBuildComponentIndex], skinWeightEntry / 255]); } return outputBuffer; });
  return {nodes:nodeList, skinIds: recordHeader.bones.map((boneItem, boneIndex) => boneIndex + 1), influence:rigInfluence};
}
 
 
 
 
const CENTRAL = /^(Body|Skirt|Neck|Head|Head_Vertical)(_[LR])?$/;
 
export function armMask(armMaskCount, blendWeights, armMaskInArm) { const armMaskMatrix = new Uint8Array(armMaskCount); for (let elementIndex = 0; elementIndex < armMaskCount; elementIndex++) { let armMaskFirst = 0, armMaskFraction = 0; for (const [weightItem, weightItem2] of blendWeights(elementIndex)) { armMaskFraction += weightItem2; if (armMaskInArm[weightItem]) armMaskFirst += weightItem2; } armMaskMatrix[elementIndex] = armMaskFraction > 0 && armMaskFirst / armMaskFraction >= .5 ? 1 : 0; } return armMaskMatrix; }
const subtree = (parentIndices, subtreeRoots) => { const subtreeKids = parentIndices.map(() => []); parentIndices.forEach((parentItem, parentIndex) => { if (parentItem >= 0) subtreeKids[parentItem].push(parentIndex); }); const outputBuffer = new Uint8Array(parentIndices.length), subtreeStack = [...subtreeRoots]; while (subtreeStack.length) { const subtreeSecond = subtreeStack.pop(); outputBuffer[subtreeSecond] = 1; subtreeStack.push(...subtreeKids[subtreeSecond]); } return outputBuffer; };
const annyMasks = new WeakMap();
export function annyArmMask(annyArmMaskPack) {
  if (!annyMasks.has(annyArmMaskPack)) { const {header:recordHeader, data:annyArmMaskData} = annyArmMaskPack, annyArmMaskInArm = subtree(recordHeader.parents, [annyArmMaskPack.bone['upperarm01.L'], annyArmMaskPack.bone['upperarm01.R']]);
    annyMasks.set(annyArmMaskPack, armMask(recordHeader.vertexCount, avatarBuildVertex => [0, 1, 2, 3].map(avatarBuildComponentIndex => [annyArmMaskData.skinIndex[4 * avatarBuildVertex + avatarBuildComponentIndex], annyArmMaskData.skinWeight[4 * avatarBuildVertex + avatarBuildComponentIndex]]), annyArmMaskInArm)); }
  return annyMasks.get(annyArmMaskPack);
}
export function bodyArmMask(bodyArmMaskPack,bodyArmMaskBody) {
  const bodyArmMaskMask=annyArmMask(bodyArmMaskPack);
  return bodyArmMaskBody.sourceIndices ? Uint8Array.from(bodyArmMaskBody.sourceIndices,avatarBuildIndex=>bodyArmMaskMask[avatarBuildIndex]) : bodyArmMaskMask;
}
 
export function rigArmMask(rigArmMaskBody) {
  const {rig:skeletonRig, packed:rigArmMaskPacked} = rigArmMaskBody, rigArmMaskIndex = new Map(skeletonRig.nodes.map((currentNode, nodeIndex) => [currentNode.id, nodeIndex])), parentIndices = skeletonRig.nodes.map(currentNode => rigArmMaskIndex.has(currentNode.parent) ? rigArmMaskIndex.get(currentNode.parent) : -1);
  const rigArmMaskRoots = ['left_arm', 'right_arm'].map(avatarBuildElementCount => skeletonRig.nodes.findIndex(currentNode => currentNode.name.split(':').at(-1).toLowerCase() === avatarBuildElementCount)); if (rigArmMaskRoots.some(rootItem => rootItem < 0)) throw Error('Rig without Left_Arm/Right_Arm');
  const rigArmMaskNodeInArm = subtree(parentIndices, rigArmMaskRoots), rigArmMaskInArm = skeletonRig.ids.map(elementId => rigArmMaskNodeInArm[rigArmMaskIndex.get(elementId)]);
  return armMask(rigArmMaskBody.positions.length / 3, avatarBuildVertex => [0, 1, 2, 3].map(avatarBuildComponentIndex => [(rigArmMaskPacked[2 * avatarBuildVertex] >>> (8 * avatarBuildComponentIndex)) & 255, (rigArmMaskPacked[2 * avatarBuildVertex + 1] >>> (8 * avatarBuildComponentIndex)) & 255]), rigArmMaskInArm);
}
 
export function dispatchExtents(dispatchExtentsBody, dispatchExtentsDispatches) {
  return dispatchExtentsDispatches.map(dispatchItem => {
    const avatarBuildM = rows(dispatchItem.matrix), avatarBuildOffset = [avatarBuildM[0][3], avatarBuildM[1][3], avatarBuildM[2][3]], avatarBuildCentral = CENTRAL.test(dispatchItem.name), bodyPositions = dispatchExtentsBody.positions, avatarBuildSide = /_L$/.test(dispatchItem.name) ? 1 : /_R$/.test(dispatchItem.name) ? -1 : 0;
    const avatarBuildRx = dispatchItem.dx / 2 * (avatarBuildCentral ? 1.5 : 1.25), avatarBuildRz = dispatchItem.dz / 2 * (avatarBuildCentral ? 1.5 : 1.25), avatarBuildXs = [], avatarBuildZs = [];
    for (let ptIndex = 0; ptIndex < bodyPositions.length; ptIndex += 3) {
      if (avatarBuildCentral && dispatchExtentsBody.arms[ptIndex / 3]) continue;
      const avatarBuildArm=/^(Arm|Wrist)_[LR]$/.test(dispatchItem.name);if(avatarBuildArm&&!dispatchExtentsBody.arms[ptIndex/3])continue;
      if (!avatarBuildCentral && avatarBuildSide && bodyPositions[ptIndex] * avatarBuildSide <= 0) continue;
      const avatarBuildDifference = [bodyPositions[ptIndex] * 1000 - avatarBuildOffset[0], bodyPositions[ptIndex + 1] * 1000 - avatarBuildOffset[1], bodyPositions[ptIndex + 2] * 1000 - avatarBuildOffset[2]], avatarBuildLx = avatarBuildM[0][0] * avatarBuildDifference[0] + avatarBuildM[1][0] * avatarBuildDifference[1] + avatarBuildM[2][0] * avatarBuildDifference[2], avatarBuildLy = avatarBuildM[0][1] * avatarBuildDifference[0] + avatarBuildM[1][1] * avatarBuildDifference[1] + avatarBuildM[2][1] * avatarBuildDifference[2], avatarBuildLz = avatarBuildM[0][2] * avatarBuildDifference[0] + avatarBuildM[1][2] * avatarBuildDifference[1] + avatarBuildM[2][2] * avatarBuildDifference[2];
      if (Math.abs(avatarBuildLy) > dispatchItem.height / 2 || (!avatarBuildArm&&!/^Body_[LR]$/.test(dispatchItem.name)&&(avatarBuildLx / avatarBuildRx) ** 2 + (avatarBuildLz / avatarBuildRz) ** 2 > 1)) continue; avatarBuildXs.push(Math.abs(avatarBuildLx)); avatarBuildZs.push(Math.abs(avatarBuildLz));
    }
    const q = sampleFirst => { if (sampleFirst.length < 20) return null; sampleFirst.sort((avatarBuildCoordX, avatarBuildCoordY) => avatarBuildCoordX - avatarBuildCoordY); return sampleFirst[Math.floor(.98 * (sampleFirst.length - 1))]; };
    return {x: q(avatarBuildXs), z: q(avatarBuildZs), count: avatarBuildXs.length};
  });
}
export function scaleDispatches(scaleDispatchesBody, scaleDispatchesDispatches) {
  const scaleDispatchesExt = dispatchExtents(scaleDispatchesBody, scaleDispatchesDispatches), clamp = clampResult => Math.min(1.8, Math.max(.6, clampResult));
  return scaleDispatchesDispatches.map((dispatchItem, dispatchIndex) => { const extEntry = scaleDispatchesExt[dispatchIndex], pointExtent = dispatchItem.extent; if (!pointExtent || !extEntry.x || !extEntry.z || !pointExtent.x || !pointExtent.z) return dispatchItem; const avatarBuildKx = clamp(extEntry.x / pointExtent.x), avatarBuildKz = clamp(extEntry.z / pointExtent.z); return {...dispatchItem, dx: dispatchItem.dx * avatarBuildKx, dz: dispatchItem.dz * avatarBuildKz, corners: dispatchItem.corners && dispatchItem.corners.map((cornerItem, cornerIndex) => cornerItem * (cornerIndex % 2 ? avatarBuildKz : avatarBuildKx)), scaled: [avatarBuildKx, avatarBuildKz]}; });
}
