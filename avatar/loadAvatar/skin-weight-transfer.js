 
import {list,field,submap,number,typed} from './avatar-fields.js';
export function readNativeWeights(nativeWeightsSecond,nativeWeightsSkin,nativeWeightsElementCount,nativeWeightsNj){
 const nativeWeightsRecords=list(nativeWeightsSecond,field(nativeWeightsSkin,'listJointWeight',20));if(nativeWeightsRecords.length!==nativeWeightsElementCount)throw Error('Man skin weight count mismatch');
 const nativeWeightsPacked=new Uint32Array(nativeWeightsElementCount*2);
 for(let elementIndex=0;elementIndex<nativeWeightsElementCount;elementIndex++){const nativeWeightsMatrix=submap(nativeWeightsSecond,nativeWeightsRecords[elementIndex]),nativeWeightsCount=number(nativeWeightsSecond,nativeWeightsMatrix,'uiInfluenceCount'),nativeWeightsIx=typed(nativeWeightsSecond,field(nativeWeightsMatrix,'arrJointIndex'),nativeWeightsCount,false),nativeWeightsWeight=typed(nativeWeightsSecond,field(nativeWeightsMatrix,'arrWeight'),nativeWeightsCount,true);
  if(nativeWeightsIx.some(ixItem=>ixItem>=nativeWeightsNj)||nativeWeightsWeight.some(weightItem=>weightItem<0))throw Error('Invalid Man skin weights');
  const nativeWeightsFirst=nativeWeightsIx.map((ixItem,ixIndex)=>[ixItem,nativeWeightsWeight[ixIndex]]).sort((weightTransferFirst,weightTransferSecond)=>weightTransferSecond[1]-weightTransferFirst[1]).slice(0,4),nativeWeightsTotal=nativeWeightsFirst.reduce((weightTransferSample,weightTransferSample2)=>weightTransferSample+weightTransferSample2[1],0);if(!(nativeWeightsTotal>0))throw Error('Zero skin weights');
  let nativeWeightsUsed=0;for(let firstIndex=0;firstIndex<nativeWeightsFirst.length;firstIndex++){const nativeWeightsSample=firstIndex===nativeWeightsFirst.length-1?255-nativeWeightsUsed:Math.min(255-nativeWeightsUsed,Math.round(255*nativeWeightsFirst[firstIndex][1]/nativeWeightsTotal));nativeWeightsUsed+=nativeWeightsSample;nativeWeightsPacked[2*elementIndex]|=nativeWeightsFirst[firstIndex][0]<<(8*firstIndex);nativeWeightsPacked[2*elementIndex+1]|=nativeWeightsSample<<(8*firstIndex);}
 }
 return nativeWeightsPacked;
}
 
 
export function transferSkinWeights(targetValue,transferSkinWeightsReference,transferSkinWeightsCorrespondence,transferSkinWeightsJointMap){throw Error('Explicit skin-weight transfer is not implemented');}
