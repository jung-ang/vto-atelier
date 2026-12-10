 
import {finite} from '../../shared/io/binary.js';
import {map,list,submap} from "../../engine/serialization/typed-records.js";
export {map,list,submap};
export function field(fieldMatrix,entryName,fieldType){const fieldFace=fieldMatrix.get(entryName);if(!fieldFace||(fieldType!==undefined&&fieldFace.type!==fieldType))throw Error('Missing/invalid avatar record '+entryName);return fieldFace;}
export const rows=rowsFirst=>Array.from({length:4},(fieldUnused,fieldIndex)=>Array.from({length:4},(fieldUnused2,fieldInnerIndex)=>rowsFirst[4*fieldInnerIndex+fieldIndex]));
export function matrix(matrixSecond,matrixFace){if(matrixFace.type!==14||matrixFace.size!==64)throw Error('Invalid avatar record matrix');const matrixFirst=matrixSecond.floats(matrixFace.start,16);if(!finite(matrixFirst))throw Error('Nonfinite matrix');return rows(matrixFirst);}
export function nameOf(nameOfSecond,nameOfMatrix){const nameOfFace=field(submap(nameOfSecond,field(nameOfMatrix,'mapElement',22)),'qsNameUTF8',15);return nameOfSecond.str(nameOfFace.start,nameOfFace.size);}
export function number(numberSecond,numberMatrix,lookupKey){const numberFace=field(numberMatrix,lookupKey,5);if(numberFace.size!==4)throw Error('Invalid '+lookupKey);return numberSecond.u32(numberFace.start);}
export function tree(treeSecond,treeFace){
 const outputBuffer=new Map(),treeStack=[[treeFace,null]];
 while(treeStack.length){const [treeVertex,treeParent]=treeStack.pop(),treeMatrix=submap(treeSecond,treeVertex),treeIdentifier=number(treeSecond,treeMatrix,'uiID');if(outputBuffer.has(treeIdentifier))throw Error('Duplicate transformer ID');
  outputBuffer.set(treeIdentifier,{id:treeIdentifier,parent:treeParent,name:nameOf(treeSecond,treeMatrix),local:matrix(treeSecond,field(treeMatrix,'m4Matrix')),world:matrix(treeSecond,field(treeMatrix,'m4LtoW'))});
  const treeChildren=treeMatrix.get('listChildrenTransformer3D');if(treeChildren){const treeFirst=list(treeSecond,treeChildren);for(let treeIndex=treeFirst.length-1;treeIndex>=0;treeIndex--)treeStack.push([treeFirst[treeIndex],treeIdentifier]);}
 }
 return outputBuffer;
}
export function array(arraySecond,arrayFace,arrayElementCount,arrayFloat){if(arrayFace.size!==arrayElementCount*4)throw Error('avatar record array byte count mismatch');const arrayFirst=arrayFloat?arraySecond.floats(arrayFace.start,arrayElementCount):arraySecond.uints(arrayFace.start,arrayElementCount);if(arrayFloat&&!finite(arrayFirst))throw Error('Nonfinite avatar record array');return arrayFirst;}
export function typed(typedSecond,typedFace,typedElementCount,typedFloat){if(typedFace.type!==21||typedFace.size!==5+typedElementCount*4||typedSecond.u32(typedFace.start)!==typedElementCount||typedSecond.u8(typedFace.start+4)!==(typedFloat?6:5))throw Error('Invalid typed avatar record array');return array(typedSecond,{start:typedFace.start+5,size:typedElementCount*4},typedElementCount,typedFloat);}
