import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {gzipSync,gunzipSync} from 'node:zlib';
import {readGarment,decodeGarmentPackage} from '../garment/garment-package.js';
import {garmentPrecomputeURL} from '../garment/baked-garment.js';
import {prepareSimulationGarment} from '../garment/simulation-mesh.js';
import {decodePrepared,encodePrepared} from '../shared/io/precomputed.js';
const assets=new URL('../assets/',import.meta.url),items=JSON.parse(await fs.readFile(new URL('wardrobe.json',assets))).items;
const fetcher=async url=>{try{return new Response(await fs.readFile(url));}catch(error){if(error.code==='ENOENT')return new Response('',{status:404});throw error;}};
for(const item of items){const bytes=await fs.readFile(new URL('garment/'+item.path,assets)),raw=gunzipSync(bytes),json=JSON.parse(raw.subarray(16,16+raw.readUInt32LE(8)));assert(!Object.hasOwn(json,'precomputed'));const doc=await readGarment(new File([bytes],item.path),{decodeImages:false,fetcher});assert.equal(doc.precomputation.status,'validated',item.path);}
const name='charcoal-highneck-jacket.garment',bytes=await fs.readFile(new URL('garment/'+name,assets)),sidecar=await fs.readFile(garmentPrecomputeURL(name)),file=()=>new File([bytes],name);
const valid=await readGarment(file(),{decodeImages:false,fetcher}),cached=prepareSimulationGarment(valid,{spacing:20});assert(cached.simulationMesh.stats.baked);
const missing=await readGarment(file(),{decodeImages:false,fetcher:async()=>new Response('',{status:404})});assert.equal(missing.precomputation.status,'absent');const computed=prepareSimulationGarment(missing,{spacing:20});assert(!computed.simulationMesh.stats.baked);
function same(a,b){assert.deepEqual(a.seams,b.seams);assert.deepEqual(a.fasteners,b.fasteners);for(let i=0;i<a.panels.length;i++){assert.deepEqual(a.panels[i].rest,b.panels[i].rest);assert.deepEqual(a.panels[i].idx,b.panels[i].idx);}}
same(cached,computed);
for(const fault of ['stale','checksum','revision','truncated']){
 let data=decodePrepared(gunzipSync(sidecar));
 if(fault==='stale')data.sourceHash='0'.repeat(64);
 if(fault==='checksum')data.checksum='0'.repeat(64);
 if(fault==='revision')data.version=99;
 const packed=fault==='truncated'?sidecar.subarray(0,20):gzipSync(encodePrepared(data));
 const doc=await readGarment(file(),{decodeImages:false,fetcher:async()=>new Response(packed)});assert.equal(doc.precomputation.status,'rejected',fault);assert(!doc.bakedGarment);same(prepareSimulationGarment(doc,{spacing:20}),computed);
}
const offline=await readGarment(file(),{decodeImages:false,fetcher:async()=>{throw Error('Offline');}});assert.equal(offline.precomputation.status,'rejected');same(prepareSimulationGarment(offline,{spacing:20}),computed);
assert.equal(decodeGarmentPackage(gunzipSync(bytes)).doc.panels.length,32);
assert.equal(garmentPrecomputeURL('olive-contrast-polo.garment').pathname.split('/').at(-1),'olive-contrast-polo.bin.gz');
console.log('PASS: '+items.length+' separate garment/precompute pairs; missing, stale, corrupt, unsupported and offline fallbacks; cached/runtime topology equality');
