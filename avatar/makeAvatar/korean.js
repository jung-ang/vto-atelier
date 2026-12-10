 
 
 
 
 
 
 
import {forward, poseLimbs,poseFittingLimbs} from './anny-pack.js';
 
export const KOREAN_KEYS = ['height', 'mass', 'bust', 'waist', 'hip', 'thigh', 'neck', 'crotchHeight', 'waistHeight'];
 
export const V2_DIRECTIONS = {L: {arm: [.47, -.88, 0], leg: [.14, -.99, 0]}, R: {arm: [-.47, -.88, 0], leg: [-.14, -.99, 0]}};
 
 
export function predict(predictModel, predictVals, dataOffset) {
  let predictCoordZ = predictVals.map((valItem, valIndex) => (valItem - predictModel.mean[valIndex]) / predictModel.std[valIndex]);
  let distanceValue = predictModel.z.map(coordZItem => coordZItem.reduce((koreanSample, koreanVertex, koreanIndex) => koreanSample + (koreanVertex - predictCoordZ[koreanIndex]) ** 2, 0));
  let blendWeights = distanceValue.map(distItem => Math.exp(-distItem / 8) / (distItem + .03) ** 1.4);
  let predictSum = blendWeights.reduce((koreanSample, koreanVertex) => koreanSample + koreanVertex, 0) || 1;
  let predictStrength = Math.min(1, predictSum / .01);
  let predictComponent = dataOffset.map((offsetItem, offsetIndex) => Math.max(-5 * predictModel.pcStd[offsetIndex], Math.min(5 * predictModel.pcStd[offsetIndex], offsetItem * predictModel.pcStd[offsetIndex] + predictCoordZ.reduce((koreanSample, koreanVertex, koreanIndex) => koreanSample + koreanVertex * predictModel.reg[koreanIndex][offsetIndex], 0) + predictStrength * blendWeights.reduce((koreanSample, koreanWeight, koreanIndex) => koreanSample + koreanWeight * predictModel.res[koreanIndex][offsetIndex], 0) / predictSum)));
  const parameters = predictModel.paramMean.map((paramMeanItem, paramMeanIndex) => Math.max(paramMeanIndex < 3 ? 0 : -.85, Math.min(paramMeanIndex < 3 ? 1 : .85, paramMeanItem + predictComponent.reduce((koreanSample, koreanOffset, koreanComponentIndex) => koreanSample + koreanOffset * predictModel.basis[koreanComponentIndex][paramMeanIndex], 0) + predictStrength * blendWeights.reduce((koreanSample, koreanWeight, koreanIndex) => koreanSample + koreanWeight * predictModel.orth[koreanIndex][paramMeanIndex], 0) / predictSum)));
  return {params:parameters, scores: predictComponent, nearest: Math.min(...distanceValue), supported: !(Math.min(...distanceValue) > 14)};
}
 
export const annyArgs = (annyArgsModel, annyArgsPoint) => ({phenotypes: {gender: 0, age: .75, height: .5, weight: annyArgsPoint[0], muscle: annyArgsPoint[1], proportions: annyArgsPoint[2]}, local: Object.fromEntries(annyArgsModel.names.slice(3).map((sliceElement, sliceIndex) => [sliceElement, annyArgsPoint[sliceIndex + 3]]))});
 
 
export function scaleToHeight(scaleToHeightBody, scaleToHeightHeight, scaleFactor = null) {
  const scaleToHeightVertex = new Float32Array(scaleToHeightBody.vertices), scaleToHeightInnerIndex = new Float32Array(scaleToHeightBody.joints); let scaleToHeightLowerBound = Infinity, scaleToHeightUpperBound = -Infinity;
  for (let vertexIndex = 1; vertexIndex < scaleToHeightVertex.length; vertexIndex += 3) { scaleToHeightLowerBound = Math.min(scaleToHeightLowerBound, scaleToHeightVertex[vertexIndex]); scaleToHeightUpperBound = Math.max(scaleToHeightUpperBound, scaleToHeightVertex[vertexIndex]); }
  scaleFactor ??= scaleToHeightHeight / (scaleToHeightUpperBound - scaleToHeightLowerBound);
  for (let vertexIndex = 0; vertexIndex < scaleToHeightVertex.length; vertexIndex++) scaleToHeightVertex[vertexIndex] = (scaleToHeightVertex[vertexIndex] - (vertexIndex % 3 === 1 ? scaleToHeightLowerBound : 0)) * scaleFactor;
  for (let innerIndexIndex = 0; innerIndexIndex < scaleToHeightInnerIndex.length; innerIndexIndex++) scaleToHeightInnerIndex[innerIndexIndex] = (scaleToHeightInnerIndex[innerIndexIndex] - (innerIndexIndex % 3 === 1 ? scaleToHeightLowerBound : 0)) * scaleFactor;
  return {vertices: scaleToHeightVertex, joints: scaleToHeightInnerIndex, scale:scaleFactor};
}
 
export function v2Scale(v2ScalePack, v2ScaleRest, v2ScaleHeight) { const poseLimbsVertices = poseLimbs(v2ScalePack, v2ScaleRest, V2_DIRECTIONS).vertices; let v2ScaleLowerBound = Infinity, v2ScaleUpperBound = -Infinity; for (let vertexIndex = 1; vertexIndex < poseLimbsVertices.length; vertexIndex += 3) { v2ScaleLowerBound = Math.min(v2ScaleLowerBound, poseLimbsVertices[vertexIndex]); v2ScaleUpperBound = Math.max(v2ScaleUpperBound, poseLimbsVertices[vertexIndex]); } return v2ScaleHeight / (v2ScaleUpperBound - v2ScaleLowerBound); }
 
 
export const poseAndScale = (poseAndScalePack, poseAndScaleRest, poseAndScaleDirections, poseAndScaleHeight) => scaleToHeight(poseFittingLimbs(poseAndScalePack, poseAndScaleRest, poseAndScaleDirections), poseAndScaleHeight, v2Scale(poseAndScalePack, poseAndScaleRest, poseAndScaleHeight));
export const posedBody = (posedBodyPack, posedBodyArgumentsList, posedBodyDirections, posedBodyHeight) => poseAndScale(posedBodyPack, forward(posedBodyPack, posedBodyArgumentsList.phenotypes, posedBodyArgumentsList.local), posedBodyDirections, posedBodyHeight);
 
export function koreanBody(koreanBodyPack, koreanBodyModel, koreanBodyVals, dataOffset, koreanBodyDirections) {
  const koreanBodyPrediction = predict(koreanBodyModel, koreanBodyVals, dataOffset), koreanBodyArgumentsList = annyArgs(koreanBodyModel, koreanBodyPrediction.params);
  return {...koreanBodyPrediction, ...koreanBodyArgumentsList, body: posedBody(koreanBodyPack, koreanBodyArgumentsList, koreanBodyDirections, koreanBodyVals[0] / 100)};
}
