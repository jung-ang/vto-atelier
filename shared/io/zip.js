import {Bytes} from './binary.js';
export const MAX_FILE=75*1024*1024;
const MAX_DECODE=200*1024*1024;
export async function readFile(localFile){if(localFile.size<=0||localFile.size>MAX_FILE)throw Error('File must be 1–75 MiB');return new Uint8Array(await localFile.arrayBuffer());}
const crcTable=Uint32Array.from({length:256},(zipUnused,zipIndex)=>{let zipComponent=zipIndex;for(let zipComponentIndex=0;zipComponentIndex<8;zipComponentIndex++)zipComponent=(zipComponent>>>1)^((zipComponent&1)?0xedb88320:0);return zipComponent>>>0;});
export function crc32(binaryBytes){let crc32Crc=0xffffffff;for(let byteIndex=0;byteIndex<binaryBytes.length;byteIndex++)crc32Crc=(crc32Crc>>>8)^crcTable[(crc32Crc^binaryBytes[byteIndex])&255];return (crc32Crc^0xffffffff)>>>0;}
export function zipArchive(zipArchiveData){
 const zipArchiveSecond=new Bytes(zipArchiveData);let endOffset=-1;
 for(let maximumIndex=zipArchiveSecond.length-22;maximumIndex>=Math.max(0,zipArchiveSecond.length-65557);maximumIndex--)if(zipArchiveSecond.u32(maximumIndex)===0x06054b50&&maximumIndex+22+zipArchiveSecond.u16(maximumIndex+20)===zipArchiveSecond.length){endOffset=maximumIndex;break;}
 if(endOffset<0)throw Error('ZIP central directory missing');
 const zipArchiveCount=zipArchiveSecond.u16(endOffset+10),elementSize=zipArchiveSecond.u32(endOffset+12),zipArchiveRecordedOffset=zipArchiveSecond.u32(endOffset+16);
  
 const dataOffset=endOffset-elementSize,zipArchivePrefix=dataOffset-zipArchiveRecordedOffset;
 if(zipArchiveSecond.u16(endOffset+4)||zipArchiveSecond.u16(endOffset+6)||zipArchiveSecond.u16(endOffset+8)!==zipArchiveCount||zipArchiveCount===65535||zipArchiveRecordedOffset===0xffffffff||elementSize===0xffffffff||zipArchivePrefix<0)throw Error('Unsupported multi-disk/ZIP64 archive');
 let zipArchivePoint=dataOffset;const zipArchiveMatches=[];
 for(let elementIndex=0;elementIndex<zipArchiveCount;elementIndex++){
  if(zipArchivePoint+46>dataOffset+elementSize||zipArchiveSecond.u32(zipArchivePoint)!==0x02014b50)throw Error('Invalid ZIP directory');
  const zipArchiveFlags=zipArchiveSecond.u16(zipArchivePoint+8),zipArchiveMethod=zipArchiveSecond.u16(zipArchivePoint+10),zipArchiveCrc=zipArchiveSecond.u32(zipArchivePoint+16),zipArchivePacked=zipArchiveSecond.u32(zipArchivePoint+20),zipArchiveUnpacked=zipArchiveSecond.u32(zipArchivePoint+24),zipArchiveNl=zipArchiveSecond.u16(zipArchivePoint+28),zipArchiveXl=zipArchiveSecond.u16(zipArchivePoint+30),zipArchiveCl=zipArchiveSecond.u16(zipArchivePoint+32),zipArchiveLocal=zipArchiveSecond.u32(zipArchivePoint+42)+zipArchivePrefix;
  const zipArchiveNext=zipArchivePoint+46+zipArchiveNl+zipArchiveXl+zipArchiveCl;if(zipArchiveNext>dataOffset+elementSize)throw Error('Truncated ZIP directory');
  const entryName=new TextDecoder().decode(zipArchiveSecond.data.subarray(zipArchivePoint+46,zipArchivePoint+46+zipArchiveNl));
  zipArchiveMatches.push({name:entryName,flags:zipArchiveFlags,method:zipArchiveMethod,crc:zipArchiveCrc,packed:zipArchivePacked,unpacked:zipArchiveUnpacked,local:zipArchiveLocal});
  zipArchivePoint=zipArchiveNext;
 }
 return {entries:zipArchiveMatches.map(matcheItem=>({name:matcheItem.name,size:matcheItem.unpacked})),async read(entryName){
 const zipFound=zipArchiveMatches.filter(matcheItem=>matcheItem.name===entryName);if(zipFound.length!==1)throw Error('Ambiguous/missing ZIP member '+entryName);
 const foundEntry=zipFound[0];if(foundEntry.flags&1||foundEntry.unpacked>MAX_DECODE||foundEntry.packed>MAX_DECODE)throw Error('Encrypted or oversized ZIP member');
 if(zipArchiveSecond.u32(foundEntry.local)!==0x04034b50||zipArchiveSecond.u16(foundEntry.local+8)!==foundEntry.method)throw Error('Invalid local ZIP header');
 const startOffset=foundEntry.local+30+zipArchiveSecond.u16(foundEntry.local+26)+zipArchiveSecond.u16(foundEntry.local+28);zipArchiveSecond.bounds(startOffset,foundEntry.packed);
 if(startOffset+foundEntry.packed>dataOffset)throw Error('ZIP member overlaps directory');
 const zipCompressed=zipArchiveSecond.data.subarray(startOffset,startOffset+foundEntry.packed);let outputBuffer;
 if(foundEntry.method===0)outputBuffer=zipCompressed.slice();
 else if(foundEntry.method===8){
  const currentReader=new Blob([zipCompressed]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
  outputBuffer=new Uint8Array(foundEntry.unpacked);let zipCursor=0;
  try{while(true){const {done:zipDone,value:fieldValue}=await currentReader.read();if(zipDone)break;if(zipCursor+fieldValue.length>outputBuffer.length)throw Error('ZIP decompression exceeds declared size');outputBuffer.set(fieldValue,zipCursor);zipCursor+=fieldValue.length;}if(zipCursor!==outputBuffer.length)throw Error('ZIP decoded size mismatch');}
  catch(caughtFailure){await currentReader.cancel().catch(()=>{});throw caughtFailure;}finally{currentReader.releaseLock();}
 }else throw Error('Unsupported ZIP compression '+foundEntry.method);
 if(outputBuffer.length!==foundEntry.unpacked||crc32(outputBuffer)!==foundEntry.crc)throw Error('ZIP size/CRC mismatch');
 return {name:foundEntry.name,bytes:outputBuffer};
 }};
}
export async function zipMember(zipMemberData,suffix){
 const zipMemberArchive=zipArchive(zipMemberData),zipMemberMatches=zipMemberArchive.entries.filter(listEntry=>listEntry.name.toLowerCase().endsWith(suffix));
 if(zipMemberMatches.length!==1)throw Error('Expected one '+suffix+' member, found '+zipMemberMatches.length);
 return zipMemberArchive.read(zipMemberMatches[0].name);
}
