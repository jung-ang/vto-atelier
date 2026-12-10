 
 
const enc = new TextEncoder();
const TYPE = {bool: 1, i32: 4, u32: 5, f32: 6, mat4: 14, bytes: 15, list: 20, typed: 21, map: 22};
const concat = concatParts => { const outputBuffer = new Uint8Array(concatParts.reduce((manWriterSample, manWriterPoint) => manWriterSample + manWriterPoint.length, 0)); let concatOffset = 0; for (const partItem of concatParts) { outputBuffer.set(partItem, concatOffset); concatOffset += partItem.length; } return outputBuffer; };
const num = (numElementCount, numSet) => { const numSecond = new Uint8Array(numElementCount); numSet(new DataView(numSecond.buffer)); return numSecond; };
export const record = {
  u32: manWriterVertex => ({type: TYPE.u32, bytes: num(4, manWriterDifference => manWriterDifference.setUint32(0, manWriterVertex, true))}),
  i32: manWriterVertex => ({type: TYPE.i32, bytes: num(4, manWriterDifference => manWriterDifference.setInt32(0, manWriterVertex, true))}),
  f32: manWriterVertex => ({type: TYPE.f32, bytes: num(4, manWriterDifference => manWriterDifference.setFloat32(0, manWriterVertex, true))}),
  bool: manWriterVertex => ({type: TYPE.bool, bytes: Uint8Array.of(manWriterVertex ? 1 : 0)}),
  str: manWriterSample => ({type: TYPE.bytes, bytes: enc.encode(manWriterSample)}),
   
  mat4: manWriterMatrix => ({type: TYPE.mat4, bytes: new Uint8Array(Float32Array.from(manWriterMatrix).buffer)}),
  raw: manWriterTyped => ({type: TYPE.bytes, bytes: new Uint8Array(manWriterTyped.buffer.slice(manWriterTyped.byteOffset, manWriterTyped.byteOffset + manWriterTyped.byteLength))}),
  typedU32: manWriterFirst => ({type: TYPE.typed, bytes: concat([num(4, manWriterDifference => manWriterDifference.setUint32(0, manWriterFirst.length, true)), Uint8Array.of(5), new Uint8Array(Uint32Array.from(manWriterFirst).buffer)])}),
  typedF32: manWriterFirst => ({type: TYPE.typed, bytes: concat([num(4, manWriterDifference => manWriterDifference.setUint32(0, manWriterFirst.length, true)), Uint8Array.of(6), new Uint8Array(Float32Array.from(manWriterFirst).buffer)])}),
  map(entryList) {
    if (entryList.length > 255) throw Error('avatar record map too large');
    const manWriterKeys = entryList.map(([listEntry]) => enc.encode(listEntry)), manWriterHead = new Uint8Array(1 + 6 * entryList.length), manWriterView = new DataView(manWriterHead.buffer); manWriterHead[0] = entryList.length;
    entryList.forEach(([, listEntry], entryIndex) => { if (manWriterKeys[entryIndex].length > 255) throw Error('avatar record key too long'); manWriterHead[1 + entryIndex] = manWriterKeys[entryIndex].length; manWriterHead[1 + entryList.length + entryIndex] = listEntry.type; manWriterView.setUint32(1 + 2 * entryList.length + 4 * entryIndex, listEntry.bytes.length, true); });
    return {type: TYPE.map, bytes: concat([manWriterHead, ...entryList.flatMap(([, manWriterFace], manWriterIndex) => [manWriterKeys[manWriterIndex], manWriterFace.bytes])])};
  },
  list(itemList) {
    if (!itemList.length) return {type: TYPE.list, bytes: new Uint8Array(4)};
    const manWriterHead = new Uint8Array(5 + 4 * itemList.length), manWriterView = new DataView(manWriterHead.buffer); manWriterView.setUint32(0, itemList.length, true); manWriterHead[4] = itemList[0].type;
    itemList.forEach((listEntry, itemIndex) => { if (listEntry.type !== itemList[0].type) throw Error('Mixed avatar record list'); manWriterView.setUint32(5 + 4 * itemIndex, listEntry.bytes.length, true); });
    return {type: TYPE.list, bytes: concat([manWriterHead, ...itemList.map(listEntry => listEntry.bytes)])};
  },
};
 
function dispatchRecord(dispatchRecordPoint, dispatchRecordIdentifier) {
  const dispatchRecordElement = record.map([['qsName', record.str(dispatchRecordPoint.name)], ['qsTrimTypeUTF8', record.str('None')], ['qsTrimType', record.str('None')], ['qsNameUTF8', record.str(dispatchRecordPoint.name)], ['qsPatternTrimType', record.str('None')], ['qsItemNo', record.str('None')], ['qsPatternTrimTypeUTF8', record.str('None')], ['qsItemNoUTF8', record.str('None')], ['uiID', record.u32(dispatchRecordIdentifier)], ['bVisible', record.bool(false)], ['bEditable', record.bool(true)]]);
  const dispatchRecordComponent = dispatchRecordPoint.corners || [0, 0, 0, 0, 0, 0, 0, 0], dispatchRecordShape = record.map([['fCorner1Y', record.f32(dispatchRecordComponent[1])], ['fDiameterX', record.f32(dispatchRecordPoint.dx)], ['fCorner3Y', record.f32(dispatchRecordComponent[5])], ['fDiameterZ', record.f32(dispatchRecordPoint.dz)], ['fCorner1X', record.f32(dispatchRecordComponent[0])], ['fCorner2X', record.f32(dispatchRecordComponent[2])], ['fCorner2Y', record.f32(dispatchRecordComponent[3])], ['fCorner3X', record.f32(dispatchRecordComponent[4])], ['fCorner4X', record.f32(dispatchRecordComponent[6])], ['fCorner4Y', record.f32(dispatchRecordComponent[7])]]);
  return record.map([['qsJointName0UTF8', record.str(dispatchRecordPoint.joint0)], ['mapElement', dispatchRecordElement], ['qsJointName0', record.str(dispatchRecordPoint.joint0)], ['qsJointName1', record.str(dispatchRecordPoint.joint1)], ['qsJointName1UTF8', record.str(dispatchRecordPoint.joint1)], ['m4OffsetMatrix', record.mat4(dispatchRecordPoint.offset)], ['mapPanShapeData', dispatchRecordShape], ['m4Matrix', record.mat4(dispatchRecordPoint.matrix)], ['fHeight', record.f32(dispatchRecordPoint.height)], ['enShapePolicyType', record.i32(dispatchRecordPoint.policy)], ['fRadiusX', record.f32(dispatchRecordPoint.dx / 2)], ['fRadiusZ', record.f32(dispatchRecordPoint.dz / 2)]]);
}
 
 
 
 
 
export function encodeAvatar(body) {
  const positionsMm = Float32Array.from(body.positions, manWriterVertex => manWriterVertex * 1000), vertexCount = positionsMm.length / 3, triangleCount = body.triangles.length / 3, bodyRig = body.rig;
  const meshData = record.map([['uiVertexCount', record.u32(vertexCount)], ['uiTriangleCount', record.u32(triangleCount)], ['baPosition', record.raw(positionsMm)], ['baIndex', record.raw(Uint32Array.from(body.triangles))]]);
  const skinFields = [['mapElement', record.map([['qsNameUTF8', record.str('body')]])], ['mapMesh', meshData], ['uiJointCount', record.u32(bodyRig ? bodyRig.skinIds.length : 0)], ['arrJointIndexList', record.typedU32(bodyRig ? bodyRig.skinIds : [])]];
  if (bodyRig) {
    if (bodyRig.influence.length !== vertexCount) throw Error('One influence list per vertex required');
    skinFields.push(['listJointWeight', record.list(bodyRig.influence.map(influenceItem => record.map([['uiInfluenceCount', record.u32(influenceItem.length)], ['arrWeight', record.typedF32(influenceItem.map(infItem => infItem[1]))], ['arrJointIndex', record.typedU32(influenceItem.map(infItem => infItem[0]))]])))]);
  }
  const nodeList = bodyRig ? bodyRig.nodes : [{id: 1, name: 'Root', parent: null, p: [0, 0, 0]}], nodesById = new Map(nodeList.map(currentNode => [currentNode.id, currentNode])), childrenByParent = new Map();
  for (const currentNode of nodeList) { if (!childrenByParent.has(currentNode.parent)) childrenByParent.set(currentNode.parent, []); childrenByParent.get(currentNode.parent).push(currentNode); }
  const roots = childrenByParent.get(null) || []; if (roots.length !== 1) throw Error('Rig needs exactly one root node');
  const translate = translatePoint => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, translatePoint[0] * 1000, translatePoint[1] * 1000, translatePoint[2] * 1000, 1];
  const node = nodeSample => { const nodeParent = nodeSample.parent === null ? [0, 0, 0] : nodesById.get(nodeSample.parent).p, nodeFields = [['uiID', record.u32(nodeSample.id)], ['mapElement', record.map([['qsNameUTF8', record.str(nodeSample.name)]])], ['m4Matrix', record.mat4(translate(nodeSample.p.map((pointItem, pointIndex) => pointItem - nodeParent[pointIndex])))], ['m4LtoW', record.mat4(translate(nodeSample.p))]]; const nodeKids = childrenByParent.get(nodeSample.id); if (nodeKids) nodeFields.push(['listChildrenTransformer3D', record.list(nodeKids.map(node))]); return record.map(nodeFields); };
  return record.map([['qsNameUTF8', record.str(body.name || 'VTO avatar')], ['qsGeneratorUTF8', record.str(body.generator || 'VTO avatar/ (Anny-based)')], ...(body.editorState ? [['qsVTOEditorStateUTF8', record.str(JSON.stringify(body.editorState))]] : []), ['mapTransformer3D', node(roots[0])], ['listSkinController', record.list([record.map(skinFields)])], ['listPan', record.list(body.dispatches.map((dispatchItem, dispatchIndex) => dispatchRecord(dispatchItem, 1000 + dispatchIndex)))]]).bytes;
}
const CRC = (() => { const manWriterFraction = new Uint32Array(256); for (let manWriterElementCount = 0; manWriterElementCount < 256; manWriterElementCount++) { let manWriterComponent = manWriterElementCount; for (let manWriterComponentIndex = 0; manWriterComponentIndex < 8; manWriterComponentIndex++) manWriterComponent = manWriterComponent & 1 ? 0xedb88320 ^ (manWriterComponent >>> 1) : manWriterComponent >>> 1; manWriterFraction[manWriterElementCount] = manWriterComponent >>> 0; } return manWriterFraction; })();
const crc32 = crc32Second => { let crc32Component = 0xffffffff; for (let secondIndex = 0; secondIndex < crc32Second.length; secondIndex++) crc32Component = CRC[(crc32Component ^ crc32Second[secondIndex]) & 255] ^ (crc32Component >>> 8); return (crc32Component ^ 0xffffffff) >>> 0; };
async function deflateRaw(binaryBytes) { const deflateRawSample = new Blob([binaryBytes]).stream().pipeThrough(new CompressionStream('deflate-raw')); return new Uint8Array(await new Response(deflateRawSample).arrayBuffer()); }
 
export async function zipOne(entryName, binaryBytes) {
  const zipOneNameBytes = enc.encode(entryName), zipOnePacked = await deflateRaw(binaryBytes), zipOneCrc = crc32(binaryBytes);
  const zipOneLocal = num(30, manWriterDifference => { manWriterDifference.setUint32(0, 0x04034b50, true); manWriterDifference.setUint16(4, 20, true); manWriterDifference.setUint16(8, 8, true); manWriterDifference.setUint32(14, zipOneCrc, true); manWriterDifference.setUint32(18, zipOnePacked.length, true); manWriterDifference.setUint32(22, binaryBytes.length, true); manWriterDifference.setUint16(26, zipOneNameBytes.length, true); });
  const zipOneCentral = num(46, manWriterDifference => { manWriterDifference.setUint32(0, 0x02014b50, true); manWriterDifference.setUint16(4, 20, true); manWriterDifference.setUint16(6, 20, true); manWriterDifference.setUint16(10, 8, true); manWriterDifference.setUint32(16, zipOneCrc, true); manWriterDifference.setUint32(20, zipOnePacked.length, true); manWriterDifference.setUint32(24, binaryBytes.length, true); manWriterDifference.setUint16(28, zipOneNameBytes.length, true); manWriterDifference.setUint32(42, 0, true); });
  const zipOneDirOffset = 30 + zipOneNameBytes.length + zipOnePacked.length, zipOneDirSize = 46 + zipOneNameBytes.length;
  const endOffset = num(22, manWriterDifference => { manWriterDifference.setUint32(0, 0x06054b50, true); manWriterDifference.setUint16(8, 1, true); manWriterDifference.setUint16(10, 1, true); manWriterDifference.setUint32(12, zipOneDirSize, true); manWriterDifference.setUint32(16, zipOneDirOffset, true); });
  return concat([zipOneLocal, zipOneNameBytes, zipOnePacked, zipOneCentral, zipOneNameBytes, endOffset]);
}
export async function writeMan(manBody) { return zipOne('avatar.vtoavatar', encodeAvatar(manBody)); }
