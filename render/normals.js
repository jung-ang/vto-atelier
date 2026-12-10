export function buildNormalAdjacency(elementIndices,normalAdjacencyElementCount){
   
   
  const normalAdjacencyCount=elementIndices.length/3,normalAdjacencyLinks=Array.from({length:normalAdjacencyCount},()=>[]),normalAdjacencyEdges=new Map();
  for(let elementIndex=0;elementIndex<normalAdjacencyCount;elementIndex++)for(let normalAdjacencyInnerIndex=0;normalAdjacencyInnerIndex<3;normalAdjacencyInnerIndex++){
    const indexEntry=elementIndices[3*elementIndex+normalAdjacencyInnerIndex],indexEntry2=elementIndices[3*elementIndex+(normalAdjacencyInnerIndex+1)%3];
    if(indexEntry===indexEntry2)continue;
    const lookupKey=Math.min(indexEntry,indexEntry2)+":"+Math.max(indexEntry,indexEntry2),normalAdjacencyDirection=indexEntry<indexEntry2?1:-1,normalAdjacencyOther=normalAdjacencyEdges.get(lookupKey);
    if(normalAdjacencyOther){const normalAdjacencyFactor=-normalAdjacencyDirection*normalAdjacencyOther.dir;normalAdjacencyLinks[elementIndex].push([normalAdjacencyOther.t,normalAdjacencyFactor]);normalAdjacencyLinks[normalAdjacencyOther.t].push([elementIndex,normalAdjacencyFactor]);}
    else normalAdjacencyEdges.set(lookupKey,{t:elementIndex,dir:normalAdjacencyDirection});
  }
  const normalAdjacencySigns=new Int8Array(normalAdjacencyCount);
  for(let elementIndex=0;elementIndex<normalAdjacencyCount;elementIndex++){
    if(normalAdjacencySigns[elementIndex])continue;
    normalAdjacencySigns[elementIndex]=1;const normalAdjacencyQueue=[elementIndex];
    for(let queueIndex=0;queueIndex<normalAdjacencyQueue.length;queueIndex++){const queueEntry=normalAdjacencyQueue[queueIndex];for(const [linkItem,linkItem2] of normalAdjacencyLinks[queueEntry])if(!normalAdjacencySigns[linkItem]){normalAdjacencySigns[linkItem]=normalAdjacencySigns[queueEntry]*linkItem2;normalAdjacencyQueue.push(linkItem);}}
  }
  const normalAdjacencyDegree=new Uint32Array(normalAdjacencyElementCount+1);
  for(const indexItem of elementIndices)normalAdjacencyDegree[indexItem+1]++;
  for(let elementIndex=1;elementIndex<=normalAdjacencyElementCount;elementIndex++)normalAdjacencyDegree[elementIndex]+=normalAdjacencyDegree[elementIndex-1];
  const outputBuffer=new Uint32Array(normalAdjacencyElementCount+1+elementIndices.length*2),normalAdjacencyCursor=normalAdjacencyDegree.slice();
  outputBuffer.set(normalAdjacencyDegree);
  for(let elementIndex=0;elementIndex<normalAdjacencyCount;elementIndex++){
    const indexEntry=elementIndices[elementIndex*3],indexEntry2=elementIndices[elementIndex*3+(normalAdjacencySigns[elementIndex]>0?1:2)],indexEntry3=elementIndices[elementIndex*3+(normalAdjacencySigns[elementIndex]>0?2:1)];
    for(const [normalAdjacencyVertex,normalAdjacencyComponentU,normalAdjacencyWeight] of [[indexEntry,indexEntry2,indexEntry3],[indexEntry2,indexEntry3,indexEntry],[indexEntry3,indexEntry,indexEntry2]]){const normalAdjacencyAt=normalAdjacencyElementCount+1+2*normalAdjacencyCursor[normalAdjacencyVertex]++;outputBuffer[normalAdjacencyAt]=normalAdjacencyComponentU;outputBuffer[normalAdjacencyAt+1]=normalAdjacencyWeight;}
  }
  return outputBuffer;
}
