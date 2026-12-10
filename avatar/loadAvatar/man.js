 
import {normalizeAvatarEditorState} from '../../shared/avatar-editor-state.js';
import {Bytes} from '../../shared/io/binary.js';
import {readFile,zipMember} from '../../shared/io/zip.js';
import {map,field,submap,list,nameOf,number,tree,array,typed} from './avatar-fields.js';
import {readDispatches} from './dispatch-reader.js';
import {selectNativeRig} from './rig-transfer.js';
import {readNativeWeights} from './skin-weight-transfer.js';
export async function readMan(manFile){
 const manMember=await zipMember(await readFile(manFile),'.vtoavatar'),manSecond=new Bytes(manMember.bytes),rootNode=map(manSecond,0,manSecond.length);
 const manSkins=list(manSecond,field(rootNode,'listSkinController',20)).map(listItem=>submap(manSecond,listItem));
 let manBodies=manSkins.filter(skinItem=>nameOf(manSecond,skinItem).toLowerCase().split(':').at(-1)==='body');
 if(!manBodies.length&&manSkins.length===1)manBodies=manSkins;
 if(manBodies.length!==1)throw Error('Expected one body SkinController');
 const meshData=submap(manSecond,field(manBodies[0],'mapMesh',22)),manElementCount=number(manSecond,meshData,'uiVertexCount'),manFraction=number(manSecond,meshData,'uiTriangleCount');
 if(manElementCount<3||manElementCount>250000||manFraction<1||manFraction>500000)throw Error('Body mesh exceeds supported bounds');
 const manPoint=new Float32Array(array(manSecond,field(meshData,'baPosition'),manElementCount*3,true));
 const triangleList=new Uint32Array(array(manSecond,field(meshData,'baIndex'),manFraction*3,false));
 if(triangleList.some(triangleItem=>triangleItem>=manElementCount))throw Error('Invalid triangle index');
 for(let pointIndex=0;pointIndex<manPoint.length;pointIndex++)manPoint[pointIndex]*=.001;
 const bodyEntry=manBodies[0],nodeList=tree(manSecond,field(rootNode,'mapTransformer3D',22)),manNj=number(manSecond,bodyEntry,'uiJointCount'),manIdentifiers=typed(manSecond,field(bodyEntry,'arrJointIndexList'),manNj,false);
 let skeletonRig=null,manPacked=null;
 if(manNj>0&&manNj<=256&&manIdentifiers.every(elementId=>nodeList.has(elementId))){
  manPacked=readNativeWeights(manSecond,bodyEntry,manElementCount,manNj);
  skeletonRig=selectNativeRig(nodeList,manIdentifiers);
 }
 const manGeneratorField=rootNode.get('qsGeneratorUTF8'),manGenerator=manGeneratorField?.type===15?manSecond.str(manGeneratorField.start,manGeneratorField.size):null;
 let editorState=null;const savedState=rootNode.get('qsVTOEditorStateUTF8');
 if(savedState?.type===15&&savedState.size<=65536)try{editorState=normalizeAvatarEditorState(JSON.parse(manSecond.str(savedState.start,savedState.size)));}catch{}
 return {editorState,positions:manPoint,triangles:triangleList,source:manFile.name,generator:manGenerator,rig:skeletonRig,packed:manPacked,...readDispatches(manSecond)};
}
