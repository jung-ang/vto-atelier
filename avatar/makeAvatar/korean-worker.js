import {fetchAsset,connectWorkerAssetClient} from '../../shared/io/asset-store.js';
connectWorkerAssetClient();
 
import {createKoreanStudio} from './korean-studio.js';
const base = new URL('./', import.meta.url), get = async (getPath, getKind) => { const assetResponse = await fetchAsset(new URL(getPath, base)); if (!assetResponse.ok) throw Error(getPath + ' (' + assetResponse.status + ')'); return assetResponse[getKind](); };
const studio = createKoreanStudio(koreanWorkerPoint => get(koreanWorkerPoint, 'arrayBuffer'), koreanWorkerPoint => get(koreanWorkerPoint, 'json'));
self.onmessage = async ({data: koreanWorkerMatrix}) => {
  try {
    const koreanWorkerSample = await studio;
    if (koreanWorkerMatrix.type === 'init') { const {n:sampleModel, rank:sampleModel2, variance:sampleModel3, labels:sampleModel4, mean:sampleModel5, min:sampleModel6, max:sampleModel7, presets:sampleModel8} = koreanWorkerSample.model; self.postMessage({type: 'ready', ...(koreanWorkerMatrix.preview ? {} : {faces: koreanWorkerSample.faces}), features: koreanWorkerSample.features, model: {n:sampleModel, rank:sampleModel2, variance:sampleModel3, labels:sampleModel4, mean:sampleModel5, min:sampleModel6, max:sampleModel7, presets:sampleModel8}}); }
    else if (koreanWorkerMatrix.type === 'measureCurrent') self.postMessage({type:'measuredCurrent',id:koreanWorkerMatrix.id,state:koreanWorkerSample.measureCurrent(koreanWorkerMatrix.params.source)});
    else if (koreanWorkerMatrix.type === 'preview') {
      const preview = koreanWorkerSample.preview(koreanWorkerMatrix.params);
      const transfer = [preview.vertices.buffer, preview.joints.buffer];
      if (preview.faces) transfer.push(preview.faces.buffer);
      self.postMessage({type: 'preview', id: koreanWorkerMatrix.id, ...preview}, transfer);
    }
    else if (koreanWorkerMatrix.type === 'shape') { const koreanWorkerFraction = performance.now(), koreanWorkerResult = koreanWorkerSample.shape(koreanWorkerMatrix.params); self.postMessage({type: 'shape', id: koreanWorkerMatrix.id, ...koreanWorkerResult, ms: performance.now() - koreanWorkerFraction}, [koreanWorkerResult.vertices.buffer, koreanWorkerResult.dispatches.buffer, koreanWorkerResult.bones.buffer]); }
    else if (koreanWorkerMatrix.type === 'fit') { const koreanWorkerFraction = performance.now(), koreanWorkerResult = koreanWorkerSample.fit(koreanWorkerMatrix.params, koreanWorkerMatrix.params.fitKeys, koreanWorkerPoint => self.postMessage({type: 'progress', id: koreanWorkerMatrix.id, ...koreanWorkerPoint, ms: performance.now() - koreanWorkerFraction})); self.postMessage({type: 'fit', id: koreanWorkerMatrix.id, ...koreanWorkerResult, ms: performance.now() - koreanWorkerFraction}); }
    else if (koreanWorkerMatrix.type === 'build') { const koreanWorkerFraction = performance.now(), koreanWorkerResult = await koreanWorkerSample.build(koreanWorkerMatrix.params); self.postMessage({type: 'built', id: koreanWorkerMatrix.id, bytes: koreanWorkerResult.bytes, height: koreanWorkerResult.height, ms: performance.now() - koreanWorkerFraction}, [koreanWorkerResult.bytes.buffer]); }
  } catch (caughtFailure) { self.postMessage({type: 'error', id: koreanWorkerMatrix.id, request: koreanWorkerMatrix.type, message: caughtFailure.message}); }
};
