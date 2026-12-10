 
export function map(mapSecond,mapAt,endOffset){
 const mapElementCount=mapSecond.u8(mapAt),mapHead=mapAt+1+6*mapElementCount;if(mapHead>endOffset)throw Error('Truncated avatar record map');
 const computedResult=new Map();let mapPoint=mapHead;
 for(let elementIndex=0;elementIndex<mapElementCount;elementIndex++){
  const mapKl=mapSecond.u8(mapAt+1+elementIndex),mapType=mapSecond.u8(mapAt+1+mapElementCount+elementIndex),elementSize=mapSecond.u32(mapAt+1+2*mapElementCount+4*elementIndex),startOffset=mapPoint+mapKl;
  if(startOffset+elementSize>endOffset)throw Error('avatar record field crosses owner boundary');
  const entryName=mapSecond.str(mapPoint,mapKl);if(computedResult.has(entryName))throw Error('Duplicate avatar record field '+entryName);
  computedResult.set(entryName,{type:mapType,start:startOffset,size:elementSize});mapPoint=startOffset+elementSize;
 }
 if(mapPoint!==endOffset)throw Error('avatar record map size mismatch');return computedResult;
}
export function submap(submapSecond,submapFace){if(submapFace.type!==22)throw Error('Expected avatar record map');return map(submapSecond,submapFace.start,submapFace.start+submapFace.size);}
export function list(listSecond,listFace){
 if(listFace.type!==20||listFace.size<4)throw Error('Expected avatar record list');const listElementCount=listSecond.u32(listFace.start),endOffset=listFace.start+listFace.size;
 if(!listElementCount){if(listFace.size!==4)throw Error('Invalid empty avatar record list');return [];}
 if(listElementCount>1000000||listFace.start+5+4*listElementCount>endOffset)throw Error('Invalid avatar record list count');
 const listType=listSecond.u8(listFace.start+4),outputBuffer=[];let listPoint=listFace.start+5+4*listElementCount;
 for(let elementIndex=0;elementIndex<listElementCount;elementIndex++){const elementSize=listSecond.u32(listFace.start+5+4*elementIndex);if(listPoint+elementSize>endOffset)throw Error('avatar record list crosses boundary');outputBuffer.push({type:listType,start:listPoint,size:elementSize});listPoint+=elementSize;}
 if(listPoint!==endOffset)throw Error('avatar record list size mismatch');return outputBuffer;
}
