import {fetchAsset} from './asset-store.js';
import {encodePrepared,decodePrepared} from './precomputed.js';
import {validateCPUFit} from '../../simulation/cpu-fit-state.js';
export const FIT_FORMAT='VTO-CPU-FITTED-1';
const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
export async function fittedIdentity(avatar,mesh,selection,settings,placement){
 const {threads,parallel,...physicalSettings}=settings;
 return digest(encodePrepared({revision:1,selection,physicalSettings,placement,
  avatar:{vertices:avatar.vertices,indices:avatar.indices,rig:avatar.rig,dispatches:avatar.dispatches},
  mesh:{r:mesh.r,idx:mesh.idx,edges:mesh.edges,groups:mesh.groups.map(g=>({slot:g.slot,asset:g.asset,count:g.count,materialPanels:g.materialPanels,simulation:g.simulation,topology:g.preparedTopology?.data}))}}));
}
export async function encodeFittedFile(identity,state,label){
 const payload=encodePrepared(state),checksum=await digest(payload);
 const bytes=encodePrepared({format:FIT_FORMAT,identity,checksum,label,createdAt:new Date().toISOString(),payload});
 return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
}
export async function decodeFittedFile(bytes,identity,mesh){
 if(bytes.byteLength>64*1024*1024)throw Error('착장 파일이 너무 큽니다.');
 const raw=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 if(raw.byteLength>128*1024*1024)throw Error('착장 데이터가 너무 큽니다.');
 const file=decodePrepared(raw);
 if(file.format!==FIT_FORMAT||file.identity!==identity)throw Error('아바타·옷·메쉬·물리 설정이 저장할 때와 다릅니다.');
 if(await digest(file.payload)!==file.checksum)throw Error('착장 파일 무결성 검사 실패');
 const state=decodePrepared(file.payload);validateCPUFit(state,mesh.p.length,mesh.groups);return {state,label:file.label,createdAt:file.createdAt};
}
let manifest;
export async function defaultFittedFile(){
 manifest??=fetchAsset(new URL('../../assets/default-fit.json',import.meta.url)).then(r=>r.ok?r.json():null).catch(()=>null);
 const entry=await manifest;
 return entry?.enabled===true&&entry.file==='base.fitted.bin.gz'?new URL('../../assets/base.fitted.bin.gz',import.meta.url):null;
}
