 
import {arrays} from '../../shared/io/binary.js';
import {rows,map,field,submap} from './avatar-fields.js';
const CORNERS=['fCorner1X','fCorner1Y','fCorner2X','fCorner2Y','fCorner3X','fCorner3Y','fCorner4X','fCorner4Y'];
 
 
 
export function readDispatches(dispatchesSecond){
 const dispatchesOwners=arrays(dispatchesSecond,'listPan',true);if(dispatchesOwners.length!==1)return {dispatches:[],dispatchIssue:'Expected one listPan array; found '+dispatchesOwners.length};
 const localDispatches=[],dispatchesNames=new Set(),dispatchesIssues=[];
 for(const [spanItem,spanItem2] of dispatchesOwners[0].spans){
  try{
   const dispatchesMatrix=map(dispatchesSecond,spanItem,spanItem2),text=(textOffset,textComponentIndex)=>{const textFace=textOffset.get(textComponentIndex);return textFace&&textFace.type===15&&textFace.size?dispatchesSecond.str(textFace.start,textFace.size):null;},float=(floatOffset,floatComponentIndex)=>dispatchesSecond.f32(field(floatOffset,floatComponentIndex,6).start);
   const entryName=text(submap(dispatchesSecond,field(dispatchesMatrix,'mapElement',22)),'qsNameUTF8');
   if(!entryName||entryName.length>96||[...entryName].some(dispatchReaderComponent=>dispatchReaderComponent.charCodeAt(0)<32))throw Error('Invalid qsNameUTF8');
   if(dispatchesNames.has(entryName))throw Error('Duplicate dispatch '+entryName);
   const dispatchesShape=submap(dispatchesSecond,field(dispatchesMatrix,'mapPanShapeData',22)),dispatchesAt=dispatchesMatrix.get('m4Matrix'),dispatchesKind=dispatchesMatrix.get('enShapePolicyType');
   if(!dispatchesAt||dispatchesAt.size!==64)throw Error('Missing dispatch matrix');
   if(!dispatchesKind||dispatchesKind.size!==4)throw Error('enShapePolicyType missing');
   const dispatchesM=rows(dispatchesSecond.floats(dispatchesAt.start,16)),deltaX=float(dispatchesShape,'fDiameterX'),deltaZ=float(dispatchesShape,'fDiameterZ'),dispatchesHeight=float(dispatchesMatrix,'fHeight'),dispatchesPolicy=dispatchesSecond.u32(dispatchesKind.start);
   if(!dispatchesM.flat().every(Number.isFinite)||!(deltaX>0&&deltaZ>0&&dispatchesHeight>0))throw Error('Invalid dispatch dimensions');
   const dispatchesCorners=dispatchesPolicy===1?CORNERS.map(cORNERSItem=>float(dispatchesShape,cORNERSItem)):null;
    
   dispatchesNames.add(entryName);localDispatches.push({name:entryName,joint0:text(dispatchesMatrix,'qsJointName0UTF8')??text(dispatchesMatrix,'qsJointName0'),joint1:text(dispatchesMatrix,'qsJointName1UTF8')??text(dispatchesMatrix,'qsJointName1'),dx:deltaX,dz:deltaZ,height:dispatchesHeight,policy:dispatchesPolicy,corners:dispatchesCorners,matrix:dispatchesM.slice(0,3)});
  }catch(caughtFailure){dispatchesIssues.push(caughtFailure.message);}
 }
 return {dispatches:localDispatches,dispatchIssue:dispatchesIssues.join('; ')};
}

 
export function resolveDispatches(resolveDispatchesBody){return {dispatches:resolveDispatchesBody.dispatches,dispatchIssue:resolveDispatchesBody.dispatchIssue};}
export function resolveOwnerFrameFallback(){throw Error('dispatch owner-frame fallback is not implemented');}
