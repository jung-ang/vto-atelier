 
 
 
import {loadPack, forward, poseFittingLimbs} from './anny-pack.js';
import {buildPlacementRegions, buildAvatar, bodyHeight} from './avatar-build.js';
import {prepareMesh, measureBody} from './tape.js';
import {fitBody, fitLocals, PHENOTYPES} from './fit.js';
 
export const MEASURES = [
  {key: 'height', label: '키', unit: 100}, {key: 'mass', label: '몸무게 (kg)', unit: 1}, {key: 'bust', label: '가슴둘레', unit: 100}, {key: 'waist', label: '허리둘레', unit: 100},
  {key: 'hip', label: '엉덩이둘레', unit: 100}, {key: 'thigh', label: '허벅지둘레', unit: 100}, {key: 'neck', label: '목둘레', unit: 100},
  {key: 'crotchHeight', label: '다리 안쪽 높이 (가랑이~바닥)', unit: 100}, {key: 'waistHeight', label: '허리 높이 (허리~바닥)', unit: 100}];
export const DEFAULTS = {age: .75, muscle: .5, weight: .5, height: .5, proportions: .5};
 
export function dispatchLines(dispatchLinesDispatches) {
  const outputBuffer = [], dispatchLinesN = 32;
  for (const dispatchItem of dispatchLinesDispatches) { const pointMatrix = dispatchItem.matrix, at = (atCoordX, atCoordY, atCoordZ) => [0, 1, 2].map(studioIndex => (pointMatrix[studioIndex] * atCoordX + pointMatrix[4 + studioIndex] * atCoordY + pointMatrix[8 + studioIndex] * atCoordZ + pointMatrix[12 + studioIndex]) / 1000), dispatchLinesRx = dispatchItem.dx / 2, dispatchLinesRz = dispatchItem.dz / 2, dispatchLinesHeight = dispatchItem.height / 2;
    for (const dispatchLinesCoordY of [-dispatchLinesHeight, dispatchLinesHeight]) for (let dispatchLinesComponentIndex = 0; dispatchLinesComponentIndex < dispatchLinesN; dispatchLinesComponentIndex++) { const dispatchLinesFirst = 2 * Math.PI * dispatchLinesComponentIndex / dispatchLinesN, dispatchLinesSecond = 2 * Math.PI * (dispatchLinesComponentIndex + 1) / dispatchLinesN; outputBuffer.push(...at(dispatchLinesRx * Math.cos(dispatchLinesFirst), dispatchLinesCoordY, dispatchLinesRz * Math.sin(dispatchLinesFirst)), ...at(dispatchLinesRx * Math.cos(dispatchLinesSecond), dispatchLinesCoordY, dispatchLinesRz * Math.sin(dispatchLinesSecond))); }
    for (let dispatchLinesComponentIndex = 0; dispatchLinesComponentIndex < dispatchLinesN; dispatchLinesComponentIndex += 8) { const dispatchLinesFirst = 2 * Math.PI * dispatchLinesComponentIndex / dispatchLinesN; outputBuffer.push(...at(dispatchLinesRx * Math.cos(dispatchLinesFirst), -dispatchLinesHeight, dispatchLinesRz * Math.sin(dispatchLinesFirst)), ...at(dispatchLinesRx * Math.cos(dispatchLinesFirst), dispatchLinesHeight, dispatchLinesRz * Math.sin(dispatchLinesFirst))); } }
  return Float32Array.from(outputBuffer);
}
export function boneLines(boneLinesPack, boneLinesBody) { const outputBuffer = []; boneLinesPack.header.parents.forEach((parentItem, parentIndex) => { if (parentItem >= 0) outputBuffer.push(boneLinesBody.joints[3 * parentItem], boneLinesBody.joints[3 * parentItem + 1], boneLinesBody.joints[3 * parentItem + 2], boneLinesBody.joints[3 * parentIndex], boneLinesBody.joints[3 * parentIndex + 1], boneLinesBody.joints[3 * parentIndex + 2]); }); return Float32Array.from(outputBuffer); }
export async function createStudio(studioLoadBinary, studioLoadJSON) {
  const [dataBuffer, studioConventions] = await Promise.all([studioLoadBinary('data/anny-adult.bin'), studioLoadJSON('data/dispatch-convention.json')]);
  const studioPack = loadPack(dataBuffer);
  const posed = ({sex:posedSex, phenotypes:posedPhenotypes, local:posedLocal}) => { const conventionEntry = studioConventions[posedSex]; if (!conventionEntry) throw Error('Unknown sex ' + posedSex); return poseFittingLimbs(studioPack, forward(studioPack, {...DEFAULTS, ...posedPhenotypes, gender: posedSex === 'female' ? 1 : 0}, posedLocal || {}), conventionEntry.limbs); };
  const measure = measureBody2 => measureBody(prepareMesh(measureBody2.vertices, studioPack.faces, false));
  const boneLinesOf = boneLinesOfBody => boneLines(studioPack, boneLinesOfBody);
  return {
    faces: studioPack.faces, changes: studioPack.changes, fitLocals: fitLocals(studioPack), phenotypes: PHENOTYPES,
     
    shape(parameters) {
      const studioBody = posed(parameters), placementRegions = buildPlacementRegions(studioPack,studioBody,studioConventions[parameters.sex]);
      let studioMeasured = null, studioMeasureError = null; try { studioMeasured = measure(studioBody); } catch (caughtFailure) { studioMeasureError = caughtFailure.message; }
      return {vertices: studioBody.vertices, measured:studioMeasured, measureError:studioMeasureError, height: bodyHeight(studioBody.vertices), dispatches: dispatchLines(placementRegions), bones: boneLinesOf(studioBody)};
    },
     
    fit({sex:studioSex, targets:studioTargets, start:startOffset}, studioOnProgress) {
      const studioKeys = Object.keys(studioTargets); if (!studioKeys.length) throw Error('No measurements entered');
      return fitBody(studioPack, studioSex, studioTargets, studioKeys, {start:startOffset, onProgress:studioOnProgress, transform: studioBody => poseFittingLimbs(studioPack, studioBody, studioConventions[studioSex].limbs)});
    },
    async build({sex:studioSex, phenotypes:studioPhenotypes, local:studioLocal, name:entryName}) { const studioSecond = await buildAvatar(studioPack, studioConventions, {sex:studioSex, phenotypes: {...DEFAULTS, ...studioPhenotypes}, local:studioLocal, name:entryName}); return {bytes: studioSecond.bytes, height: studioSecond.height}; },
  };
}
