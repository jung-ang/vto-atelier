 
const decoder=new TextDecoder('utf-8',{fatal:true}),encoder=new TextEncoder(),tags=new Map();
function tagBytes(tagBytesSample){if(!tags.has(tagBytesSample))tags.set(tagBytesSample,encoder.encode(tagBytesSample));return tags.get(tagBytesSample);}
export class Bytes {
 constructor(constructorData){this.data=constructorData instanceof Uint8Array?constructorData:new Uint8Array(constructorData);this.view=new DataView(this.data.buffer,this.data.byteOffset,this.data.byteLength);this.length=this.data.length;}
 bounds(boundsPoint,boundsElementCount){if(!Number.isSafeInteger(boundsPoint)||!Number.isSafeInteger(boundsElementCount)||boundsPoint<0||boundsElementCount<0||boundsPoint+boundsElementCount>this.length)throw Error('Binary range '+boundsPoint+' + '+boundsElementCount);}
 u8(u8Point){this.bounds(u8Point,1);return this.data[u8Point];}
 u16(u16Point){this.bounds(u16Point,2);return this.view.getUint16(u16Point,true);}
 u32(u32Point){this.bounds(u32Point,4);return this.view.getUint32(u32Point,true);}
 f32(f32Point){this.bounds(f32Point,4);return this.view.getFloat32(f32Point,true);}
 str(strPoint,strElementCount){this.bounds(strPoint,strElementCount);return decoder.decode(this.data.subarray(strPoint,strPoint+strElementCount));}
 sub(subPoint,endOffset){this.bounds(subPoint,endOffset-subPoint);return new Bytes(this.data.subarray(subPoint,endOffset));}
 match(matchSample,matchPoint){const matchFirst=tagBytes(matchSample);if(matchPoint<0||matchPoint+matchFirst.length>this.length)return false;for(let firstIndex=0;firstIndex<matchFirst.length;firstIndex++)if(this.data[matchPoint+firstIndex]!==matchFirst[firstIndex])return false;return true;}
 find(findSample,startOffset=0,endOffset=this.length){const findFirst=tagBytes(findSample);startOffset=Math.max(0,startOffset);endOffset=Math.min(endOffset,this.length);while(startOffset<=endOffset-findFirst.length){const findPoint=this.data.indexOf(findFirst[0],startOffset);if(findPoint<0||findPoint>endOffset-findFirst.length)return -1;if(this.match(findSample,findPoint))return findPoint;startOffset=findPoint+1;}return -1;}
 hits(hitsSample,startOffset=0,endOffset=this.length){const outputBuffer=[];for(let hitsPoint=this.find(hitsSample,startOffset,endOffset);hitsPoint>=0;hitsPoint=this.find(hitsSample,hitsPoint+hitsSample.length,endOffset))outputBuffer.push(hitsPoint);return outputBuffer;}
 last(lastSample,startOffset=0,endOffset=this.length){let lastFound=-1;for(const hitItem of this.hits(lastSample,startOffset,endOffset))lastFound=hitItem;return lastFound;}
 floats(floatsPoint,floatsElementCount){this.bounds(floatsPoint,floatsElementCount*4);return Array.from({length:floatsElementCount},(binaryUnused,binaryIndex)=>this.f32(floatsPoint+4*binaryIndex));}
 uints(uintsPoint,uintsElementCount){this.bounds(uintsPoint,uintsElementCount*4);return Array.from({length:uintsElementCount},(binaryUnused,binaryIndex)=>this.u32(uintsPoint+4*binaryIndex));}
}
export function arrays(arraysSecond,arraysTag,arraysAllowZero=false){
 const outputBuffer=[];
 for(const hitItem of arraysSecond.hits(arraysTag)){
  let arraysPoint=hitItem+arraysTag.length;if(arraysPoint+5>arraysSecond.length)continue;const arraysElementCount=arraysSecond.u32(arraysPoint);
  if(arraysElementCount>100000||(!arraysElementCount&&!arraysAllowZero)||arraysSecond.u8(arraysPoint+4)!==0x16)continue;arraysPoint+=5;
  if(arraysPoint+4*arraysElementCount>arraysSecond.length)continue;const arraysSizes=arraysSecond.uints(arraysPoint,arraysElementCount);
  if(arraysSizes.some(sizeItem=>sizeItem<32||sizeItem>100000000))continue;
  let arraysCursor=arraysPoint+4*arraysElementCount;if(arraysCursor+arraysSizes.reduce((binaryFirst,binaryCoordX)=>binaryFirst+binaryCoordX,0)>arraysSecond.length)continue;
  const arraysSpans=arraysSizes.map(sizeItem=>{const binaryFirst=arraysCursor;arraysCursor+=sizeItem;return [binaryFirst,arraysCursor];});outputBuffer.push({hit:hitItem,spans:arraysSpans});
 }
 return outputBuffer;
}
export function largest(largestFirst){return largestFirst.reduce((binaryBest,binaryCoordX)=>!binaryBest||binaryCoordX.spans.length>binaryBest.spans.length?binaryCoordX:binaryBest,null);}
export function raw(rawSecond,rawTag,startOffset=0,endOffset=rawSecond.length,rawFloat=false,rawRequired=true){
 const rawPoint=rawSecond.find(rawTag,startOffset,endOffset);
 if(rawPoint<0||rawPoint+rawTag.length+4>endOffset){if(rawRequired)throw Error(rawTag+' missing');return null;}
 const rawVertex=rawFloat?rawSecond.f32(rawPoint+rawTag.length):rawSecond.u32(rawPoint+rawTag.length);
 if(!Number.isFinite(rawVertex)){if(rawRequired)throw Error(rawTag+' nonfinite');return null;}return rawVertex;
}
export function nameBetween(nameBetweenSecond,nameBetweenTag,nameBetweenStop,startOffset=0,endOffset=nameBetweenSecond.length,nameBetweenEmpty=false){
 const nameBetweenPoint=nameBetweenSecond.find(nameBetweenTag,startOffset,endOffset);if(nameBetweenPoint<0)throw Error(nameBetweenTag+' missing');const nameBetweenSample=nameBetweenSecond.find(nameBetweenStop,nameBetweenPoint+nameBetweenTag.length,endOffset);
 if(nameBetweenSample<0||nameBetweenSample-nameBetweenPoint>150)throw Error(nameBetweenTag+' sentinel missing');
 const entryName=nameBetweenSecond.str(nameBetweenPoint+nameBetweenTag.length,nameBetweenSample-nameBetweenPoint-nameBetweenTag.length);
 if((!entryName&&!nameBetweenEmpty)||entryName.length>96||[...entryName].some(binaryComponent=>binaryComponent.charCodeAt(0)<32))throw Error('Invalid '+nameBetweenTag);return entryName;
}
export function chunks(chunksFirst,chunksElementCount){const outputBuffer=[];for(let firstIndex=0;firstIndex<chunksFirst.length;firstIndex+=chunksElementCount)outputBuffer.push(chunksFirst.slice(firstIndex,firstIndex+chunksElementCount));return outputBuffer;}
export function finite(finiteFirst){return finiteFirst.every(Number.isFinite);}
