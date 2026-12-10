import {sampleSeams,SEAM_SAMPLE_VERSION} from './seam-sampling.js';
import {decodePrepared} from '../shared/io/precomputed.js';
import {decodeStartupGraph} from '../shared/io/startup-graph.js';
import {fetchAsset} from '../shared/io/asset-store.js';

export const GARMENT_BAKE_REVISION = 4;
export const sha256 = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), value => value.toString(16).padStart(2, '0')).join('');

export function validateBakedMesh(data, doc) {
  if (data?.revision !== GARMENT_BAKE_REVISION || data.seamVersion !== SEAM_SAMPLE_VERSION || data.kind !== 'physics-mesh' || data.spacing !== 20 || Object.keys(data).some(key => !['revision', 'kind', 'spacing', 'panels', 'seamVersion'].includes(key))) throw Error('Baked physics mesh revision mismatch');
  if (!Array.isArray(data.panels) || data.panels.length !== doc.panels.length) throw Error('Invalid baked physics panels');
  const slots = new Set();
  for (let index = 0; index < data.panels.length; index++) {
    const baked = data.panels[index], source = doc.panels[index];
    if (!baked || baked.slot !== source.slot || slots.has(baked.slot) || Object.keys(baked).some(key => !['slot', 'retained', 'idx', 'sourceTriangles', 'stats'].includes(key))) throw Error('Invalid baked panel identity');
    slots.add(baked.slot);
    if (!(baked.retained instanceof Uint32Array) || baked.retained.length < 3 || baked.retained.length > source.n || baked.retained.some((vertex, i) => vertex >= source.n || i > 0 && vertex <= baked.retained[i - 1])) throw Error('Invalid baked vertex selection');
    if (!(baked.idx instanceof Uint32Array) || !baked.idx.length || baked.idx.length % 3 || baked.idx.some(vertex => vertex >= baked.retained.length)) throw Error('Invalid baked physics triangles');
    if (!(baked.sourceTriangles instanceof Uint32Array) || baked.sourceTriangles.length !== baked.idx.length / 3 || baked.sourceTriangles.some((triangle, i) => triangle >= source.idx.length / 3 || i > 0 && triangle <= baked.sourceTriangles[i - 1])) throw Error('Invalid baked triangle mapping');
    const stats = baked.stats;
    if (!stats || stats.source !== source.n || stats.physical !== baked.retained.length || stats.collapsed !== source.n - baked.retained.length || !Number.isInteger(stats.target) || stats.target < 0 || stats.target > source.n) throw Error('Invalid baked physics counts');
  }
  const retainedSets=new Map(data.panels.map(panel=>[panel.slot,new Set(panel.retained)]));
  for (const pair of sampleSeams(doc, data.spacing).seams) for (const side of pair) {
    const panel = data.panels.find(panel => panel.slot === side.slot);
    const retained = retainedSets.get(side.slot);
    if (side.ids.some(vertex => !retained.has(vertex))) throw Error('Baked mesh removed a seam vertex');
  }
  for (const pair of doc.seams) for(let i=0;i<pair[0].ids.length;i++) {
    const kept=pair.map(side=>retainedSets.get(side.slot).has(side.ids[i]));
    if(kept[0]!==kept[1])throw Error('Baked mesh removed only one side of a seam');
  }
  for (const closure of doc.fasteners || []) for (const anchor of closure.anchors) {
    const panel = data.panels.find(panel => panel.slot === anchor.slot);
    if (!panel || !panel.sourceTriangles.includes(anchor.triangle)) throw Error('Baked mesh removed an attachment triangle');
  }
  return data;
}

export function garmentPrecomputeURL(name) {
  if (!/^[^/\\?#]+\.garment$/i.test(name)) throw Error('Invalid garment filename');
  return new URL('../assets/garment-precompute/' + encodeURIComponent(name.replace(/\.garment$/i, '.bin.gz')), import.meta.url);
}

export async function readBakedGarment(bytes, doc, {name, url, fetcher=fetchAsset}={}) {
  doc.precomputation = {status: 'absent'};
  try {
    const address=url||garmentPrecomputeURL(name),response=await fetcher(address);
    if (response.status===404) return;
    if (!response.ok) throw Error('Precompute HTTP '+response.status);
    const raw=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    if (raw.byteLength>64*1024*1024) throw Error('Precompute too large');
    const metadata=decodePrepared(raw);
    if (metadata.format!=='VTO-GARMENT-PRECOMPUTE' || metadata.version !== 1 || !(metadata.payload instanceof Uint8Array) || !/^[a-f0-9]{64}$/.test(metadata.checksum || '') || !/^[a-f0-9]{64}$/.test(metadata.sourceHash || '')) throw Error('Invalid baked envelope');
    if (await sha256(metadata.payload) !== metadata.checksum) throw Error('Baked checksum mismatch');
    if (await sha256(bytes) !== metadata.sourceHash) throw Error('Baked source mismatch');
    doc.bakedGarment = validateBakedMesh(decodeStartupGraph(decodePrepared(metadata.payload)), doc);
    doc.precomputation = {status: 'validated', kind: 'physics-mesh', revision: GARMENT_BAKE_REVISION};
  } catch (error) {
    doc.precomputation = {status: 'rejected', reason: error.message};
  }
}

export function restoreBakedPanels(doc, spacing) {
  const data = doc.bakedGarment;
  if (!data || data.spacing !== spacing) return null;
  const results = new Map();
  for (let index = 0; index < data.panels.length; index++) {
    const baked = data.panels[index], source = doc.panels[index], count = baked.retained.length;
    const unchanged = count === source.n;
    const map = unchanged ? new Uint32Array(source.n) : new Int32Array(source.n).fill(-1);
    const triangleMap = unchanged ? new Uint32Array(source.idx.length / 3) : new Int32Array(source.idx.length / 3).fill(-1);
    const rest = unchanged ? source.rest : new Float32Array(count * 2);
    const savedPositions = unchanged ? source.savedPositions : source.savedPositions ? new Float32Array(count * 3) : null;
    for (let vertex = 0; vertex < count; vertex++) {
      const original = baked.retained[vertex];
      map[original] = vertex;
      if (!unchanged) {
        rest.set(source.rest.subarray(2 * original, 2 * original + 2), 2 * vertex);
        if (savedPositions) savedPositions.set(source.savedPositions.subarray(3 * original, 3 * original + 3), 3 * vertex);
      }
    }
    for (let triangle = 0; triangle < baked.sourceTriangles.length; triangle++) triangleMap[baked.sourceTriangles[triangle]] = triangle;
    const panel = unchanged ? source : {...source, n: count, rest, idx: baked.idx, savedPositions};
    results.set(source.slot, {panel, retained: baked.retained, map, triangleMap, stats: baked.stats});
  }
  return results;
}
