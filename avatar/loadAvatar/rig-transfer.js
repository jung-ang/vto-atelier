 
export function selectNativeRig(nodeList,selectNativeRigIdentifiers){
 const selectNativeRigNames=[...nodeList.values()].map(rigTransferSample=>rigTransferSample.name.toLowerCase().split(':').at(-1).replace(/[^a-z0-9]/g,''));
 if(!['left','right'].every(rigTransferSample=>selectNativeRigNames.some(nameItem=>nameItem===rigTransferSample+'thigh'||nameItem===rigTransferSample+'upleg')&&selectNativeRigNames.some(nameItem=>nameItem===rigTransferSample+'shin'||nameItem===rigTransferSample+'leg'||nameItem===rigTransferSample+'calf')))return null;
 return {ids:selectNativeRigIdentifiers,nodes:[...nodeList.values()].map(rigTransferSample=>({id:rigTransferSample.id,parent:rigTransferSample.parent,name:rigTransferSample.name,p:rigTransferSample.world.slice(0,3).map(sliceElement=>sliceElement[3]*.001)}))};
}
 
 
export function transferRig(targetValue,transferRigReference){throw Error('Explicit reference-rig transfer is not implemented');}
