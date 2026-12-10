 
 
 
 
import {normalizeAvatarEditorState} from '../../shared/avatar-editor-state.js';
import {jointAt, loadPack} from './anny-pack.js';
import {buildPlacementRegions, buildFromBody, bodyHeight} from './avatar-build.js';
import {prepareMesh, measureBody} from './tape.js';
import {fitBody} from './fit.js';
import {KOREAN_KEYS, predict, annyArgs, posedBody, poseAndScale} from './korean.js';
import {dispatchLines, boneLines} from './studio.js';
import {FAVORITE_FEATURES, applyFavoriteFeatures} from './favorite-features.js';
import {createMannequinFace} from './mannequin-face.js';
import {measureFavoriteFeatures} from './feature-measurements.js';
import {createLengthControls} from './length-controls.js';
 
const UNIT = KOREAN_KEYS.map(kOREANKEYSItem => kOREANKEYSItem === 'mass' ? 1 : 100);
export function measureAvatar(pack, body, step = .005) {
  const mesh = prepareMesh(body.vertices, body.faces || pack.faces, false);
  const dimensions = measureBody(mesh, step);
  return {
    measured: KOREAN_KEYS.map((key, index) => dimensions[key] * UNIT[index]),
    featureMeasured: measureFavoriteFeatures(pack, body, mesh, dimensions),
  };
}

function regionAnchors(pack, body) {
  const joint = name => jointAt(pack, body.joints, name);
  const between = (start, end, weight) => start.map((value, axis) => value + (end[axis] - value) * weight);
  const shoulder = joint('upperarm01.L');
  const neck = joint('neck01');
  return {
    shoulders: shoulder,
    torso: between(joint('spine01'), neck, .55),
    arms: between(shoulder, joint('lowerarm01.L'), .55),
    neck: between(neck, joint('head'), .48),
  };
}

export async function createKoreanStudio(koreanStudioLoadBinary, koreanStudioLoadJSON, {step:koreanStudioStep = .005} = {}) {
  const [dataBuffer, koreanStudioConventions, koreanStudioModel] = await Promise.all([koreanStudioLoadBinary('data/anny-adult.bin'), koreanStudioLoadJSON('data/dispatch-convention.json'), koreanStudioLoadJSON('data/korean-male.json')]);
  const koreanStudioPack = loadPack(dataBuffer), conventionsMale = koreanStudioConventions.male;
  const koreanStudioAvailable = new Set(koreanStudioPack.changes);
  const adjustLengths = createLengthControls(koreanStudioPack, conventionsMale.limbs);
  const previewFaceCache = {};
  let previewFaces;
  const resolve = ({vals:resolveVals, offset:dataOffset, refined:resolveRefined}) => { const resolvePoint = resolveRefined ? null : predict(koreanStudioModel, resolveVals, dataOffset); return {prediction: resolvePoint, args: resolveRefined || annyArgs(koreanStudioModel, resolvePoint.params)}; };
  const bodyOf = (params, faceCache) => {
    const resolved = resolve(params);
    const height = params.vals[0] / 100;
    if (params.independentLengths) {
      const profile = JSON.stringify([params.vals, params.offset, params.refined]);
      const result = adjustLengths(profile, resolved.args, params.features, height, params.changedFeature, params.lengthTargets);
      return {...resolved, ...result, body: createMannequinFace(koreanStudioPack, result.body, faceCache)};
    }
    const args = applyFavoriteFeatures(resolved.args, params.features, koreanStudioAvailable);
    const body = posedBody(koreanStudioPack, args, conventionsMale.limbs, height);
    return {...resolved, body: createMannequinFace(koreanStudioPack, body, faceCache)};
  };
  return {
    faces: koreanStudioPack.faces, model:koreanStudioModel, bone: koreanStudioPack.bone,
    features: FAVORITE_FEATURES.map(fAVORITEFEATURESItem => ({...fAVORITEFEATURESItem, available: fAVORITEFEATURESItem.changes.every(changeItem => koreanStudioAvailable.has(changeItem))})),

    measureCurrent({vertices, faces, rig}) {
      if (!vertices?.length || vertices.length % 3 || !faces?.length || faces.length % 3 || !vertices.every(Number.isFinite)) throw Error('Invalid current avatar');
      const dimensions = measureBody(prepareMesh(vertices, faces, false), koreanStudioStep);
      const vals = KOREAN_KEYS.map((key, index) => dimensions[key] * UNIT[index]);
      if (!vals.every(Number.isFinite)) throw Error('Current avatar dimensions unavailable');
      const joints = new Map((rig?.nodes ?? []).map(node => [node.name.toLowerCase().replace(/[^a-z0-9]/g, ''), node.p]));
      const distance = (a, b) => {
        const first = joints.get(a), second = joints.get(b);
        return first && second ? 100 * Math.hypot(...first.map((value, index) => value - second[index])) : NaN;
      };
      const arm = side => distance(side + 'arm', side + 'forearm') + distance(side + 'forearm', side + 'hand');
      const lengthTargets = Object.fromEntries(Object.entries({shoulders: distance('leftarm', 'rightarm'), armLength: (arm('left') + arm('right')) / 2, neckLength: distance('neck', 'head')}).filter(([, value]) => Number.isFinite(value) && value > 0));
      const state = normalizeAvatarEditorState({version: 1, vals, offset: new Array(koreanStudioModel.rank).fill(0), features: {}, lengthTargets, independentLengths: true});
      for (const key of ['shoulders', 'armLength', 'neckLength']) {
        try {bodyOf(state);return state;} catch {delete state.lengthTargets[key];}
      }
      return state;
    },
     
    shape(koreanStudioState) {
      const {prediction:koreanStudioPrediction, body:koreanStudioBody} = bodyOf(koreanStudioState), placementRegions = buildPlacementRegions(koreanStudioPack,koreanStudioBody,conventionsMale);
      let koreanStudioMeasured = null, koreanStudioFeatureMeasured = null, koreanStudioMeasureError = null; try { ({measured:koreanStudioMeasured,featureMeasured:koreanStudioFeatureMeasured} = measureAvatar(koreanStudioPack, koreanStudioBody, koreanStudioStep)); } catch (caughtFailure) { koreanStudioMeasureError = caughtFailure.message; }
      return {vertices: koreanStudioBody.vertices, faces:koreanStudioBody.faces, face: koreanStudioBody.face, measured:koreanStudioMeasured, featureMeasured:koreanStudioFeatureMeasured, measureError:koreanStudioMeasureError, height: bodyHeight(koreanStudioBody.vertices), dispatches: dispatchLines(placementRegions), bones: boneLines(koreanStudioPack, koreanStudioBody), supported: koreanStudioPrediction ? koreanStudioPrediction.supported : true, scores: koreanStudioPrediction?.scores ?? null};
    },

    preview(params) {
      const {body, prediction, lengths, adjustments, limited} = bodyOf(params, previewFaceCache);
      const faces = previewFaces === body.faces ? null : body.faces.slice();
      previewFaces = body.faces;
      return {vertices: body.vertices.slice(), faces, joints: body.joints.slice(),
        regionAnchors: regionAnchors(koreanStudioPack, body), supported: prediction?.supported ?? true,
        lengths, adjustments, limited};
    },
     
     
    fit(koreanStudioState, koreanStudioKeys = KOREAN_KEYS.filter(kOREANKEYSItem => kOREANKEYSItem !== 'height'), koreanStudioOnProgress) {
      const {args:koreanStudioArgumentsList} = resolve(koreanStudioState), koreanStudioH = koreanStudioState.vals[0] / 100, koreanStudioTargets = Object.fromEntries(KOREAN_KEYS.map((kOREANKEYSItem, kOREANKEYSIndex) => [kOREANKEYSItem, koreanStudioState.vals[kOREANKEYSIndex] / UNIT[kOREANKEYSIndex]]));
      const koreanStudioResult = fitBody(koreanStudioPack, 'male', koreanStudioTargets, koreanStudioKeys, {start: koreanStudioArgumentsList, onProgress:koreanStudioOnProgress, transform: koreanStudioSecond => poseAndScale(koreanStudioPack, koreanStudioSecond, conventionsMale.limbs, koreanStudioH)});
      return {phenotypes: koreanStudioResult.phenotypes, local: koreanStudioResult.local, evals: koreanStudioResult.evals};
    },
    async build(koreanStudioState) { const {body:koreanStudioBody} = bodyOf(koreanStudioState), koreanStudioSecond = await buildFromBody(koreanStudioPack, conventionsMale, koreanStudioBody, {name: koreanStudioState.name, editorState: normalizeAvatarEditorState({version: 1, ...koreanStudioState})}); return {bytes: koreanStudioSecond.bytes, height: koreanStudioSecond.height, built: koreanStudioSecond}; },
  };
}
