import {prepareMaterialConstraints} from './material-constraints.js';
import {buildSelfContactTopology} from '../collision/cloth-contact.js';
import {clothSurfaceTopology} from '../collision/cloth-surface.js';
import {buildNormalAdjacency} from '../render/normals.js';

 
 
export function preparePart(localPart,partTriangleMode,partUseDensity){
 const materialData=prepareMaterialConstraints(localPart,partTriangleMode,partUseDensity);
 Object.assign(localPart,materialData);
 const partCount=localPart.p.length/4,meshData={...localPart,contactRest:localPart.contactRest||localPart.p,groups:[{...localPart,start:0,count:partCount,weldCandidates:localPart.weldPairs}]};
 const selfContactTopology=buildSelfContactTopology(meshData),partSurface=clothSurfaceTopology(meshData,selfContactTopology.data);
 const partDisplay=localPart.displayMesh||localPart;
 localPart.prepared={material:materialData,self:selfContactTopology,surface:partSurface,normal:buildNormalAdjacency(partDisplay.idx,partDisplay.p.length/4)};
 return localPart;
}

 
 
export function combineSelfTopology(combineSelfTopologyParts){
 const combineSelfTopologyCount=combineSelfTopologyParts.reduce((preparedPartElementCount,preparedPartPoint)=>preparedPartElementCount+preparedPartPoint.p.length/4,0);
 const combineSelfTopologyIdentifiers=combineSelfTopologyParts.reduce((preparedPartElementCount,preparedPartPoint)=>preparedPartElementCount+preparedPartPoint.prepared.self.data[preparedPartPoint.p.length/4]-(preparedPartPoint.p.length/4+1),0);
 const combineSelfTopologyBloom=combineSelfTopologyCount+1+combineSelfTopologyIdentifiers,combineSelfTopologyData=new Uint32Array(combineSelfTopologyBloom+4*combineSelfTopologyCount),combineSelfTopologyLocal=new Float32Array(combineSelfTopologyCount);
 let startOffset=0,combineSelfTopologyAt=combineSelfTopologyCount+1;
 for(const partItem of combineSelfTopologyParts){const combineSelfTopologyElementCount=partItem.p.length/4,preparedSelf=partItem.prepared.self;combineSelfTopologyLocal.set(preparedSelf.local.subarray(0,combineSelfTopologyElementCount),startOffset);
  for(let elementIndex=0;elementIndex<combineSelfTopologyElementCount;elementIndex++){combineSelfTopologyData[startOffset+elementIndex]=combineSelfTopologyAt;for(let dataIndex=preparedSelf.data[elementIndex];dataIndex<preparedSelf.data[elementIndex+1];dataIndex++){
   const combineSelfTopologyInnerIndex=startOffset+preparedSelf.data[dataIndex];combineSelfTopologyData[combineSelfTopologyAt++]=combineSelfTopologyInnerIndex;
   const combineSelfTopologyFirst=(Math.imul(combineSelfTopologyInnerIndex,2654435761)>>>0)&127,combineSelfTopologySecond=((Math.imul(combineSelfTopologyInnerIndex,2246822507)>>>0)>>>16)&127;
   combineSelfTopologyData[combineSelfTopologyBloom+4*(startOffset+elementIndex)+(combineSelfTopologyFirst>>>5)]|=1<<(combineSelfTopologyFirst&31);combineSelfTopologyData[combineSelfTopologyBloom+4*(startOffset+elementIndex)+(combineSelfTopologySecond>>>5)]|=1<<(combineSelfTopologySecond&31);
  }}startOffset+=combineSelfTopologyElementCount;
 }
 combineSelfTopologyData[combineSelfTopologyCount]=combineSelfTopologyAt;return {data:combineSelfTopologyData,local:combineSelfTopologyCount?combineSelfTopologyLocal:new Float32Array(1)};
}

export function combineNormalAdjacency(combineNormalAdjacencyParts){
 const combineNormalAdjacencyCount=combineNormalAdjacencyParts.reduce((preparedPartElementCount,preparedPartPoint)=>preparedPartElementCount+(preparedPartPoint.displayMesh||preparedPartPoint).p.length/4,0);
 const entryList=combineNormalAdjacencyParts.reduce((preparedPartElementCount,preparedPartPoint)=>preparedPartElementCount+preparedPartPoint.prepared.normal[preparedPartPoint.displayMesh?.p.length/4||preparedPartPoint.p.length/4],0);
 const outputBuffer=new Uint32Array(combineNormalAdjacencyCount+1+2*entryList);let startOffset=0,dataOffset=0;
 for(const partItem of combineNormalAdjacencyParts){const combineNormalAdjacencyElementCount=(partItem.displayMesh||partItem).p.length/4,preparedNormal=partItem.prepared.normal;
  for(let elementIndex=0;elementIndex<combineNormalAdjacencyElementCount;elementIndex++)outputBuffer[startOffset+elementIndex]=dataOffset+preparedNormal[elementIndex];
  for(let combineNormalAdjacencyComponentIndex=0;combineNormalAdjacencyComponentIndex<2*preparedNormal[combineNormalAdjacencyElementCount];combineNormalAdjacencyComponentIndex++)outputBuffer[combineNormalAdjacencyCount+1+2*dataOffset+combineNormalAdjacencyComponentIndex]=startOffset+preparedNormal[combineNormalAdjacencyElementCount+1+combineNormalAdjacencyComponentIndex];
  dataOffset+=preparedNormal[combineNormalAdjacencyElementCount];startOffset+=combineNormalAdjacencyElementCount;
 }outputBuffer[combineNormalAdjacencyCount]=dataOffset;return outputBuffer;
}
