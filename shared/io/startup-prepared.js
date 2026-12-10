import {SEAM_SAMPLE_VERSION} from '../../garment/seam-sampling.js';
import {PLACEMENT_LANDMARK_VERSION} from '../../garment/placement-landmarks.js';
import {validateCPUFit} from '../../simulation/cpu-fit-state.js';
import {decodeStartupGraph} from './startup-graph.js';
import {fetchAsset} from './asset-store.js';
import {decodePrepared} from './precomputed.js';
const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
export async function loadStartupPrepared(options,onProgress=()=>{}){
 const url=new URL('../../assets/default-startup.json',import.meta.url),response=await fetchAsset(url);
 if(!response.ok)return null;const entry=await response.json();
 if(entry.enabled===false||entry.version!==1||entry.file!=='base.startup.bin.gz'||JSON.stringify(entry.options)!==JSON.stringify(options))return null;
 let completed=0;const total=Object.keys(entry.sources).length+3;onProgress(0,total);
 const [packed]=await Promise.all([
  fetchAsset(new URL(entry.file,url)).then(async r=>{if(!r.ok)throw Error('준비 파일을 불러오지 못했습니다.');const bytes=new Uint8Array(await r.arrayBuffer());if(await hash(bytes)!==entry.sha256)throw Error('준비 파일 무결성 검사 실패');onProgress(++completed,total);return bytes;}),
  ...Object.entries(entry.sources).map(async([path,expected])=>{
   if(!/^assets\/(maker-default\.man|garment\/UNICLO_Shirts_L\.garment|animations\/walk-forward-loop\.bvh)$/.test(path))throw Error('잘못된 준비 파일 원본 경로');
   const r=await fetchAsset(new URL('../../'+path,import.meta.url));if(!r.ok||await hash(await r.arrayBuffer())!==expected)throw Error('원본 에셋이 변경되어 다시 준비해야 합니다.');onProgress(++completed,total);
  })
 ]);
 const data=decodeStartupGraph(decodePrepared(await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()));
 onProgress(++completed,total);
 if(data.version!==1||!data.avatar?.cpuStaticCollisionMesh||data.parts?.length!==2||JSON.stringify(data.sources)!==JSON.stringify(entry.sources))throw Error('준비 데이터 구성이 올바르지 않습니다.');
 if(data.parts[0]?.seamSampleVersion!==SEAM_SAMPLE_VERSION)throw Error('Prepared seam topology revision mismatch');
 if(data.parts[0]?.placementLandmarks?.version!==PLACEMENT_LANDMARK_VERSION)throw Error('Prepared placement version mismatch');
 if(!data.mesh?.p||!data.workerMesh)throw Error('준비된 메쉬가 없습니다.');
 validateCPUFit(data.fitState,data.mesh.p.length,data.mesh.groups);
 const images=new Map();
 for(const part of [...data.parts,...(data.mesh?.groups||[]),...(data.mesh?.display?.groups||[])]){
  for(const [name,image]of part.appearance?.images||[])if(image.bytes&&!images.has(name))images.set(name,await createImageBitmap(new Blob([image.bytes])));
  if(part.appearance)part.appearance.images=images;
  if(part.displayMesh?.appearance)part.displayMesh.appearance.images=images;
 }
 if(data.fitChecksum!==entry.fitChecksum||data.fitIdentity!==entry.fitIdentity)throw Error('저장 착장 연결 정보가 다릅니다.');
 onProgress(++completed,total);return data;
}
