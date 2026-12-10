import {fetchAsset} from './asset-store.js';
 
 
const TYPES={Float32Array,Float64Array,Uint32Array,Int32Array,Uint16Array,Int16Array,Uint8Array,Int8Array,Uint8ClampedArray};
export function encodePrepared(fieldValue){
 const encodePreparedChunks=[];let binaryBytes=0;
 const encodePreparedJson=JSON.stringify(fieldValue,(precomputedUnused,precomputedVertex)=>{
  if(typeof precomputedVertex==='number'&&!Number.isFinite(precomputedVertex))return {$vtoNumber:String(precomputedVertex)};
  if(precomputedVertex instanceof Map)return {$vtoMap:[...precomputedVertex]};
  if(precomputedVertex instanceof ArrayBuffer||ArrayBuffer.isView(precomputedVertex)){
   const precomputedRaw=precomputedVertex instanceof ArrayBuffer?new Uint8Array(precomputedVertex):new Uint8Array(precomputedVertex.buffer,precomputedVertex.byteOffset,precomputedVertex.byteLength),dataOffset=binaryBytes;
   encodePreparedChunks.push({offset:dataOffset,raw:precomputedRaw});binaryBytes+=Math.ceil(precomputedRaw.length/8)*8;return {$vtoArray:precomputedVertex instanceof ArrayBuffer?'ArrayBuffer':precomputedVertex.constructor.name,offset:dataOffset,bytes:precomputedRaw.length};
  }return precomputedVertex;
 });
 const encodePreparedMetadata=new TextEncoder().encode(encodePreparedJson),startOffset=Math.ceil((16+encodePreparedMetadata.length)/8)*8,outputBuffer=new Uint8Array(startOffset+binaryBytes),recordHeader=new DataView(outputBuffer.buffer);
 outputBuffer.set(new TextEncoder().encode('VTOPREP1'));recordHeader.setUint32(8,encodePreparedMetadata.length,true);recordHeader.setUint32(12,binaryBytes,true);outputBuffer.set(encodePreparedMetadata,16);
 for(const chunkItem of encodePreparedChunks)outputBuffer.set(chunkItem.raw,startOffset+chunkItem.offset);return outputBuffer;
}
 
export function decodePrepared(decodePreparedRaw){
 const binaryBytes=decodePreparedRaw instanceof Uint8Array?decodePreparedRaw:new Uint8Array(decodePreparedRaw),decodePreparedHeight=new DataView(binaryBytes.buffer,binaryBytes.byteOffset,binaryBytes.byteLength);
 if(binaryBytes.length<16||new TextDecoder().decode(binaryBytes.subarray(0,8))!=='VTOPREP1')throw Error('Invalid prepared file');
 const uint32=decodePreparedHeight.getUint32(8,true),startOffset=Math.ceil((16+uint32)/8)*8;if(startOffset+decodePreparedHeight.getUint32(12,true)!==binaryBytes.length)throw Error('Truncated prepared file');
 return JSON.parse(new TextDecoder().decode(binaryBytes.subarray(16,16+uint32)),(precomputedUnused,precomputedVertex)=>{
  if(precomputedVertex?.$vtoNumber)return {Infinity:Infinity,'-Infinity':-Infinity,NaN:NaN}[precomputedVertex.$vtoNumber];
  if(precomputedVertex?.$vtoMap)return new Map(precomputedVertex.$vtoMap);
  if(precomputedVertex?.$vtoArray){if(!Number.isSafeInteger(precomputedVertex.offset)||!Number.isSafeInteger(precomputedVertex.bytes)||precomputedVertex.offset<0||precomputedVertex.bytes<0||startOffset+precomputedVertex.offset+precomputedVertex.bytes>binaryBytes.length)throw Error('Prepared array bounds');
   const precomputedAt=binaryBytes.byteOffset+startOffset+precomputedVertex.offset;if(precomputedVertex.$vtoArray==='ArrayBuffer')return binaryBytes.buffer.slice(precomputedAt,precomputedAt+precomputedVertex.bytes);
   const tYPESEntry=TYPES[precomputedVertex.$vtoArray];if(!tYPESEntry||precomputedAt%tYPESEntry.BYTES_PER_ELEMENT||precomputedVertex.bytes%tYPESEntry.BYTES_PER_ELEMENT)throw Error('Prepared array type/alignment');return new tYPESEntry(binaryBytes.buffer,precomputedAt,precomputedVertex.bytes/tYPESEntry.BYTES_PER_ELEMENT);
  }return precomputedVertex;
 });
}
export async function loadPrepared(resourceUrl){
 const assetResponse=await fetchAsset(resourceUrl);if(!assetResponse.ok)throw Error('Prepared file HTTP '+assetResponse.status);
 const loadPreparedStream=resourceUrl.toString().endsWith('.gz')?assetResponse.body.pipeThrough(new DecompressionStream('gzip')):assetResponse.body;
 return decodePrepared(await new Response(loadPreparedStream).arrayBuffer());
}
