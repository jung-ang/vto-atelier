import {SEAM_SAMPLE_VERSION} from '../garment/seam-sampling.js';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {gzipSync,gunzipSync} from 'node:zlib';
import {readGarment} from '../garment/garment-package.js';
import {prepareSimulationGarment} from '../garment/simulation-mesh.js';
import {encodePrepared} from '../shared/io/precomputed.js';
import {encodeStartupGraph} from '../shared/io/startup-graph.js';
import {buildAssetManifest} from './build-asset-manifest.mjs';
import {GARMENT_BAKE_REVISION,sha256,validateBakedMesh} from '../garment/baked-garment.js';

export async function bakeGarmentFile(input,output){
  const bytes=await fs.readFile(input),raw=bytes[0]===31&&bytes[1]===139?gunzipSync(bytes):bytes;
  const doc=await readGarment(new File([bytes],path.basename(input)),{decodeImages:false,precompute:false});
  const prepared=prepareSimulationGarment(doc,{spacing:20});
  const panels=[...prepared.simulationMesh.results].map(([slot,result])=>({slot,retained:result.retained,idx:result.panel.idx,sourceTriangles:Uint32Array.from(Array.from(result.triangleMap.keys()).filter(i=>result.triangleMap[i]>=0)),stats:result.stats}));
  const mesh=validateBakedMesh({revision:GARMENT_BAKE_REVISION,seamVersion:SEAM_SAMPLE_VERSION,kind:'physics-mesh',spacing:20,panels},doc);
  const payload=encodePrepared(encodeStartupGraph(mesh));
  const envelope={format:'VTO-GARMENT-PRECOMPUTE',version:1,sourceHash:await sha256(raw),checksum:await sha256(payload),payload};
  await fs.mkdir(path.dirname(output),{recursive:true});await fs.writeFile(output,gzipSync(encodePrepared(envelope),{level:9}));
  return {issues:prepared.simulationMesh.stats.issues,file:path.basename(input),panels:panels.length,physicalVertices:panels.reduce((n,p)=>n+p.retained.length,0)};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const root=fileURLToPath(new URL('../',import.meta.url)),folder=path.join(root,'assets/garment');
  const names=process.argv.slice(2).length?process.argv.slice(2):await fs.readdir(folder);
  for(const name of names){if(!/^[^/\\]+\.garment$/i.test(name))throw Error('Expected garment filename');console.log(JSON.stringify(await bakeGarmentFile(path.join(folder,name),path.join(root,'assets/garment-precompute',name.replace(/\.garment$/i,'.bin.gz')))));}
  await buildAssetManifest(root);
}
