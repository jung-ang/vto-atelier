 
import {physicalVertices} from "../engine/topology/vertices.js";
import {REAL_PCG_POLICY as POLICY} from "../engine/numerics/policy.js";
import {fabricBendingRigidity,isometricBendingCoefficient} from '../garment/bending-material.js';
import {CONSTITUTIVE_MODEL_ID} from '../garment/material-response.js';
const add=(addFirst,addSecond)=>addFirst.map((firstComponent,firstIndex)=>firstComponent+addSecond[firstIndex]),sub=(subFirst,subSecond)=>subFirst.map((firstComponent,firstIndex)=>firstComponent-subSecond[firstIndex]),mul=(mulFirst,mulComponentIndex)=>mulFirst.map(firstComponent=>firstComponent*mulComponentIndex);
const dot=(dotFirst,dotSecond)=>dotFirst.reduce((realpcgTopologySample,realpcgTopologyCoordX,realpcgTopologyIndex)=>realpcgTopologySample+realpcgTopologyCoordX*dotSecond[realpcgTopologyIndex],0),cross=(crossFirst,crossSecond)=>[crossFirst[1]*crossSecond[2]-crossFirst[2]*crossSecond[1],crossFirst[2]*crossSecond[0]-crossFirst[0]*crossSecond[2],crossFirst[0]*crossSecond[1]-crossFirst[1]*crossSecond[0]];
const unit=unitFirst=>mul(unitFirst,1/Math.hypot(...unitFirst));

 
 
export function realPCGTopology(realPCGTopologyGroup,meshData){
 const realPCGTopologySourceScale=realPCGTopologyGroup.sourceStiffnessScale??POLICY.sourceStiffnessScale;
 if(!Number.isFinite(realPCGTopologySourceScale)||realPCGTopologySourceScale<=0)throw Error('Invalid source stiffness scale');
 const realPCGTopologyPhysical=physicalVertices(realPCGTopologyGroup),physicalCount=realPCGTopologyPhysical.count,groupCount=realPCGTopologyGroup.count,groupStart=realPCGTopologyGroup.start,realPCGTopologyTerms=[],realPCGTopologyRows=Array.from({length:physicalCount},(realpcgTopologyUnused,realpcgTopologyIndex)=>new Map([[realpcgTopologyIndex,[]]]));
  
  
  
  
  
 const realPCGTopologySeamU=new Float64Array(groupCount).fill(NaN),realPCGTopologyDirectional=Array.from({length:4},()=>new Float64Array(groupCount));
 const realPCGTopologyBendingPanels=new Array(groupCount);
 for(const garmentPanel of realPCGTopologyGroup.materialPanels||[]){
  const {start:realPCGTopologyAt,count:realPCGTopologyCount,material:materialData}=garmentPanel,realPCGTopologyComponentIndex2=materialData?.stretchU;
  if(!Number.isInteger(realPCGTopologyAt)||!Number.isInteger(realPCGTopologyCount)||realPCGTopologyAt<0||realPCGTopologyCount<0||realPCGTopologyAt+realPCGTopologyCount>groupCount)throw Error('Invalid real PCG material range');
  if(Number.isFinite(realPCGTopologyComponentIndex2)&&realPCGTopologyComponentIndex2>0)realPCGTopologySeamU.fill(realPCGTopologyComponentIndex2,realPCGTopologyAt,realPCGTopologyAt+realPCGTopologyCount);
  if(realPCGTopologyGroup.useGarmentMaterial)realPCGTopologyBendingPanels.fill(garmentPanel,realPCGTopologyAt,realPCGTopologyAt+realPCGTopologyCount);
  if(realPCGTopologyGroup.useGarmentMaterial){
   const realPCGTopologyKs=[materialData?.stretchU,materialData?.stretchV,materialData?.shearRight??2*materialData?.shear,materialData?.shearLeft??2*materialData?.shear];
   realPCGTopologyKs.forEach((kItem,kIndex)=>{if(Number.isFinite(kItem)&&kItem>0&&Number.isFinite(Math.fround(kItem)))realPCGTopologyDirectional[kIndex].fill(kItem*realPCGTopologySourceScale,realPCGTopologyAt,realPCGTopologyAt+realPCGTopologyCount);});
  }
 }
 let realPCGTopologyMaterialSeams=0,realPCGTopologyFallbackSeams=0;
 const pointList=Array.from({length:groupCount},(realpcgTopologyUnused,realpcgTopologyIndex)=>[meshData.r[(groupStart+realpcgTopologyIndex)*4],meshData.r[(groupStart+realpcgTopologyIndex)*4+1],meshData.r[(groupStart+realpcgTopologyIndex)*4+2]]);
 const point=pointIndex=>pointList[pointIndex];
 function term(termIdentifiers,termSecond,termL,termArea,termKind,termStiffness=0,termExponent=0){
  if(termIdentifiers.some(elementId=>elementId<0||elementId>=groupCount)||!termSecond.every(Number.isFinite)||!Number.isFinite(termL)||!Number.isFinite(termArea))throw Error('Invalid real PCG term');
  const termCombined=new Map();termIdentifiers.forEach((elementId,identifierIndex)=>{const mapEntry=realPCGTopologyPhysical.map[elementId];termCombined.set(mapEntry,(termCombined.get(mapEntry)||0)+termSecond[identifierIndex]);});
  const entryList=[...termCombined].filter(([,realpcgTopologyVertex])=>Math.abs(realpcgTopologyVertex)>1e-12);if(entryList.length<2)return;
  termIdentifiers=entryList.map(([listEntry])=>listEntry);termSecond=entryList.map(([,listEntry])=>listEntry);
  const termsLength=realPCGTopologyTerms.length;realPCGTopologyTerms.push({ids:termIdentifiers,b:termSecond,L:termL,area:termArea,kind:termKind,stiffness:termStiffness,exponent:termExponent});
  for(let identifierIndex=0;identifierIndex<termIdentifiers.length;identifierIndex++)for(let identifierIndex2=0;identifierIndex2<termIdentifiers.length;identifierIndex2++){
   const identifierEntry=termIdentifiers[identifierIndex],identifierEntry2=termIdentifiers[identifierIndex2];if(termSecond[identifierIndex]===0||termSecond[identifierIndex2]===0)continue;
   if(!realPCGTopologyRows[identifierEntry].has(identifierEntry2))realPCGTopologyRows[identifierEntry].set(identifierEntry2,[]);
   realPCGTopologyRows[identifierEntry].get(identifierEntry2).push([termsLength,termSecond[identifierIndex]*termSecond[identifierIndex2],identifierEntry===identifierEntry2?termSecond[identifierIndex]:0]);
  }
 }
  
  
 const realPCGTopologyFirst=realPCGTopologyGroup.indexStart??0,realPCGTopologyLast=realPCGTopologyGroup.indexEnd??meshData.idx.length;
 let triangleList=0,realPCGTopologyMaterialWings=0,realPCGTopologyFallbackWings=0;const realPCGTopologyWings=new Map();
 for(let lastIndex=realPCGTopologyFirst;lastIndex<realPCGTopologyLast;lastIndex+=3){
  const realPCGTopologyIdentifiers=Array.from(meshData.idx.subarray(lastIndex,lastIndex+3),realpcgTopologyIndex=>realpcgTopologyIndex-groupStart);
  if(realPCGTopologyIdentifiers.some(elementId=>elementId<0||elementId>=groupCount))continue;
  const realPCGTopologyEntry=sub(point(realPCGTopologyIdentifiers[1]),point(realPCGTopologyIdentifiers[0])),realPCGTopologyFace2=sub(point(realPCGTopologyIdentifiers[2]),point(realPCGTopologyIdentifiers[0])),realPCGTopologyCr=cross(realPCGTopologyEntry,realPCGTopologyFace2),realPCGTopologyArea=.5*Math.hypot(...realPCGTopologyCr);
  if(!(realPCGTopologyArea>1e-10))continue;
  let realPCGTopologyComponentU2,realPCGTopologyVertex;
  if(realPCGTopologyGroup.name==='imported'){realPCGTopologyComponentU2=[1,0,0];realPCGTopologyVertex=[0,1,0];}
  else{
   const realPCGTopologyElementCount=unit(realPCGTopologyCr);realPCGTopologyComponentU2=[-realPCGTopologyElementCount[1]*realPCGTopologyElementCount[0],1-realPCGTopologyElementCount[1]*realPCGTopologyElementCount[1],-realPCGTopologyElementCount[1]*realPCGTopologyElementCount[2]];
   if(Math.hypot(...realPCGTopologyComponentU2)<1e-4)realPCGTopologyComponentU2=Math.hypot(...realPCGTopologyEntry)>=Math.hypot(...realPCGTopologyFace2)?realPCGTopologyEntry:realPCGTopologyFace2;
   realPCGTopologyComponentU2=unit(realPCGTopologyComponentU2);realPCGTopologyVertex=cross(realPCGTopologyElementCount,realPCGTopologyComponentU2);
  }
  const realPCGTopologyEx=dot(realPCGTopologyEntry,realPCGTopologyComponentU2),realPCGTopologyEy=dot(realPCGTopologyEntry,realPCGTopologyVertex),realPCGTopologyFx=dot(realPCGTopologyFace2,realPCGTopologyComponentU2),realPCGTopologyFy=dot(realPCGTopologyFace2,realPCGTopologyVertex),determinant=realPCGTopologyEx*realPCGTopologyFy-realPCGTopologyEy*realPCGTopologyFx;
  if(Math.abs(determinant)<1e-12)continue;
  const realPCGTopologyBu=[(realPCGTopologyEy-realPCGTopologyFy)/determinant,realPCGTopologyFy/determinant,-realPCGTopologyEy/determinant],realPCGTopologyBv=[(realPCGTopologyFx-realPCGTopologyEx)/determinant,-realPCGTopologyFx/determinant,realPCGTopologyEx/determinant];
  for(const [realPCGTopologySecond,realPCGTopologyKind,realPCGTopologyDirection] of [[realPCGTopologyBu,0,0],[realPCGTopologyBv,0,1],[mul(add(realPCGTopologyBu,realPCGTopologyBv),Math.SQRT1_2),1,2],[mul(sub(realPCGTopologyBu,realPCGTopologyBv),Math.SQRT1_2),1,3]]){const realPCGTopologyLaw=realPCGTopologyBendingPanels[realPCGTopologyIdentifiers[0]]?.material?.sourceLaw,realPCGTopologyBeta=realPCGTopologyLaw?.exponential&&!realPCGTopologyLaw.eband?realPCGTopologyLaw.exponents?.[realPCGTopologyDirection]:0;term(realPCGTopologyIdentifiers,realPCGTopologySecond,1,realPCGTopologyArea,realPCGTopologyKind,realPCGTopologyDirectional[realPCGTopologyDirection][realPCGTopologyIdentifiers[0]],Number.isFinite(realPCGTopologyBeta)&&realPCGTopologyBeta>0?realPCGTopologyBeta:0);}
  if(realPCGTopologyGroup.name==='imported')for(let realPCGTopologyInnerIndex=0;realPCGTopologyInnerIndex<3;realPCGTopologyInnerIndex++){
   const identifierEntry=realPCGTopologyIdentifiers[realPCGTopologyInnerIndex],identifierEntry2=realPCGTopologyIdentifiers[(realPCGTopologyInnerIndex+1)%3],identifierEntry3=realPCGTopologyIdentifiers[(realPCGTopologyInnerIndex+2)%3],mapEntry=realPCGTopologyPhysical.map[identifierEntry],mapEntry2=realPCGTopologyPhysical.map[identifierEntry2];if(mapEntry===mapEntry2)continue;
   const lookupKey=Math.min(mapEntry,mapEntry2)+':'+Math.max(mapEntry,mapEntry2);
   const realPCGTopologyCa=sub(point(identifierEntry2),point(identifierEntry)),realPCGTopologyCc=sub(point(identifierEntry3),point(identifierEntry)),realPCGTopologyDenominator=Math.hypot(...cross(realPCGTopologyCa,realPCGTopologyCc));
   const realPCGTopologyCotA=dot(realPCGTopologyCa,realPCGTopologyCc)/realPCGTopologyDenominator,realPCGTopologyCotB=dot(sub(point(identifierEntry),point(identifierEntry2)),sub(point(identifierEntry3),point(identifierEntry2)))/realPCGTopologyDenominator;
   const garmentPanel=realPCGTopologyBendingPanels[identifierEntry],realPCGTopologyBend=fabricBendingRigidity(garmentPanel?.material,realPCGTopologyCa[0],realPCGTopologyCa[1],garmentPanel?.grainAngle??0,realPCGTopologySourceScale);
   const realPCGTopologyWing={a:identifierEntry,b:identifierEntry2,c:identifierEntry3,cotA:realPCGTopologyCotA,cotB:realPCGTopologyCotB,area:realPCGTopologyArea,bend:realPCGTopologyBend};
   if(realPCGTopologyWings.has(lookupKey)){
    const realPCGTopologyWeight=realPCGTopologyWings.get(lookupKey);realPCGTopologyWings.delete(lookupKey);if(realPCGTopologyPhysical.map[identifierEntry3]===realPCGTopologyPhysical.map[realPCGTopologyWeight.c])continue;
    const realPCGTopologyAligned=realPCGTopologyPhysical.map[realPCGTopologyWeight.a]===mapEntry,realPCGTopologyWa=realPCGTopologyAligned?realPCGTopologyWeight.cotA:realPCGTopologyWeight.cotB,realPCGTopologyWb=realPCGTopologyAligned?realPCGTopologyWeight.cotB:realPCGTopologyWeight.cotA;
     
     
     
    const realPCGTopologyMaterialK=isometricBendingCoefficient(realPCGTopologyBend,realPCGTopologyWeight.bend,realPCGTopologyArea,realPCGTopologyWeight.area);
    if(realPCGTopologyMaterialK===null)realPCGTopologyFallbackWings++;else realPCGTopologyMaterialWings++;
    term([identifierEntry,identifierEntry2,identifierEntry3,realPCGTopologyWeight.c],[-realPCGTopologyCotB-realPCGTopologyWb,-realPCGTopologyCotA-realPCGTopologyWa,realPCGTopologyCotA+realPCGTopologyCotB,realPCGTopologyWa+realPCGTopologyWb],0,realPCGTopologyArea+realPCGTopologyWeight.area,5,realPCGTopologyMaterialK??(Number.isFinite(realPCGTopologyGroup.bendingRigidity)&&realPCGTopologyGroup.bendingRigidity>=0?3*realPCGTopologyGroup.bendingRigidity/(realPCGTopologyArea+realPCGTopologyWeight.area):0));
   }else realPCGTopologyWings.set(lookupKey,realPCGTopologyWing);
  }
  triangleList++;
 }
 if(!triangleList)throw Error('No valid real PCG triangles');
 for(const [edgeItem,edgeItem2,edgeItem3,edgeItem4] of realPCGTopologyGroup.edges)if((edgeItem4===2&&realPCGTopologyGroup.name!=='imported')||edgeItem4===4){
  if(realPCGTopologyPhysical.map[edgeItem]===realPCGTopologyPhysical.map[edgeItem2])continue;
  let realPCGTopologyStiffness=0;
  if(edgeItem4===4){
   const realPCGTopologyComponentIndex2=2.5*(realPCGTopologySeamU[edgeItem]+realPCGTopologySeamU[edgeItem2])*(realPCGTopologyGroup.useGarmentMaterial?realPCGTopologySourceScale:1);
   if(Number.isFinite(realPCGTopologyComponentIndex2)&&realPCGTopologyComponentIndex2>0&&Number.isFinite(Math.fround(realPCGTopologyComponentIndex2))){realPCGTopologyStiffness=realPCGTopologyComponentIndex2;realPCGTopologyMaterialSeams++;}
   else{realPCGTopologyStiffness=80000*(realPCGTopologyGroup.useGarmentMaterial?realPCGTopologySourceScale:1);realPCGTopologyFallbackSeams++;}
  }
  term([edgeItem,edgeItem2],[-1,1],edgeItem3,1,edgeItem4===2?2:3,realPCGTopologyStiffness);
 }
  
  
 for(const realPCGTopologyFace2 of realPCGTopologyGroup.fasteners||[]){
  const realPCGTopologyMerged=new Map();realPCGTopologyFace2.ids.forEach((elementId,identifierIndex)=>realPCGTopologyMerged.set(elementId,(realPCGTopologyMerged.get(elementId)||0)+realPCGTopologyFace2.weights[identifierIndex]));
  const nodeList=[...realPCGTopologyMerged].filter(([,realpcgTopologySecond])=>Math.abs(realpcgTopologySecond)>1e-8);if(nodeList.length<2)continue;
  nodeList[0][1]=-nodeList.slice(1).reduce((realpcgTopologySample,[,realpcgTopologySecond])=>realpcgTopologySample+realpcgTopologySecond,0);
  const realPCGTopologyComponentIndex2=2.5*(realPCGTopologySeamU[realPCGTopologyFace2.ids[0]]+realPCGTopologySeamU[realPCGTopologyFace2.ids[3]])*(realPCGTopologyGroup.useGarmentMaterial?realPCGTopologySourceScale:1);
  term(nodeList.map(([currentNode])=>currentNode),nodeList.map(([,currentNode])=>currentNode),0,1,4,Number.isFinite(realPCGTopologyComponentIndex2)&&realPCGTopologyComponentIndex2>0?realPCGTopologyComponentIndex2:80000*(realPCGTopologyGroup.useGarmentMaterial?realPCGTopologySourceScale:1));
 }
  
  
  
 const realPCGTopologyOffsets=new Uint32Array(physicalCount+1);let realPCGTopologyBlockCount=0,realPCGTopologyRefCount=0,realPCGTopologyDiagRefs=0;
 for(let realPCGTopologyIndex=0;realPCGTopologyIndex<physicalCount;realPCGTopologyIndex++){
  for(const valueItem of realPCGTopologyRows[realPCGTopologyIndex].values())realPCGTopologyRefCount+=valueItem.length;
  realPCGTopologyBlockCount+=realPCGTopologyRows[realPCGTopologyIndex].size;realPCGTopologyDiagRefs+=realPCGTopologyRows[realPCGTopologyIndex].get(realPCGTopologyIndex).length;realPCGTopologyOffsets[realPCGTopologyIndex+1]=realPCGTopologyBlockCount;
 }
  
  
  
  
 const realPCGTopologyRo=12,realPCGTopologyBo=realPCGTopologyRo+physicalCount+1,realPCGTopologyCo=realPCGTopologyBo+2*realPCGTopologyBlockCount,realPCGTopologyTo=realPCGTopologyCo+2*realPCGTopologyRefCount,realPCGTopologyKo=realPCGTopologyTo+20*realPCGTopologyTerms.length,realPCGTopologyFo=realPCGTopologyKo+realPCGTopologyBlockCount;
 const realPCGTopologyMo=realPCGTopologyFo+realPCGTopologyDiagRefs,realPCGTopologyMl=realPCGTopologyMo+physicalCount+1,realPCGTopologyRep=realPCGTopologyMl+groupCount;
 const realPCGTopologyData=new ArrayBuffer(4*(realPCGTopologyRep+physicalCount)),realPCGTopologyComponentU=new Uint32Array(realPCGTopologyData),realPCGTopologyFace=new Float32Array(realPCGTopologyData);
 realPCGTopologyComponentU.set([realPCGTopologyRo,realPCGTopologyBo,realPCGTopologyCo,realPCGTopologyTo,realPCGTopologyTerms.length,realPCGTopologyBlockCount,realPCGTopologyKo,realPCGTopologyFo,realPCGTopologyMo,realPCGTopologyMl,realPCGTopologyRep,groupCount]);realPCGTopologyComponentU.set(realPCGTopologyOffsets,realPCGTopologyRo);
 let realPCGTopologyMemberAt=0;realPCGTopologyPhysical.members.forEach((memberItem,memberIndex)=>{realPCGTopologyComponentU[realPCGTopologyMo+memberIndex]=realPCGTopologyMemberAt;realPCGTopologyComponentU[realPCGTopologyRep+memberIndex]=memberItem[0];realPCGTopologyComponentU.set(memberItem,realPCGTopologyMl+realPCGTopologyMemberAt);realPCGTopologyMemberAt+=memberItem.length;});realPCGTopologyComponentU[realPCGTopologyMo+physicalCount]=realPCGTopologyMemberAt;
 let realPCGTopologyComponentIndex=0,realPCGTopologyDiagAt=0,realPCGTopologyRestAt=realPCGTopologyDiagRefs;
 for(let realPCGTopologyIndex=0;realPCGTopologyIndex<physicalCount;realPCGTopologyIndex++)for(const [rowItem,rowItem2] of realPCGTopologyRows[realPCGTopologyIndex]){
  let realPCGTopologyCoordZ=realPCGTopologyIndex===rowItem?realPCGTopologyDiagAt:realPCGTopologyRestAt;
  realPCGTopologyComponentU[realPCGTopologyBo+2*realPCGTopologyComponentIndex]=realPCGTopologyCoordZ;realPCGTopologyComponentU[realPCGTopologyBo+2*realPCGTopologyComponentIndex+1]=rowItem2.length;realPCGTopologyComponentU[realPCGTopologyKo+realPCGTopologyComponentIndex]=rowItem;realPCGTopologyComponentIndex++;
  for(const [rItem,rItem2,rItem3] of rowItem2){realPCGTopologyComponentU[realPCGTopologyCo+2*realPCGTopologyCoordZ]=rItem;realPCGTopologyFace[realPCGTopologyCo+2*realPCGTopologyCoordZ+1]=rItem2;if(realPCGTopologyIndex===rowItem)realPCGTopologyFace[realPCGTopologyFo+realPCGTopologyCoordZ]=rItem3;realPCGTopologyCoordZ++;}
  if(realPCGTopologyIndex===rowItem)realPCGTopologyDiagAt=realPCGTopologyCoordZ;else realPCGTopologyRestAt=realPCGTopologyCoordZ;
 }
 realPCGTopologyTerms.forEach(({ids:termItem,b:termItem2,L:termItem3,area:termItem4,kind:termItem5,stiffness:termItem6,exponent:termItem7},termIndex)=>{
  const realpcgTopologyFirst=realPCGTopologyTo+20*termIndex;
  realPCGTopologyComponentU.set([...Array.from({length:6},(realpcgTopologyUnused,realpcgTopologyInnerIndex)=>termItem[realpcgTopologyInnerIndex]??termItem[0]),termItem5,termItem.length],realpcgTopologyFirst);
  realPCGTopologyFace.set([...Array.from({length:6},(realpcgTopologyUnused,realpcgTopologyInnerIndex)=>termItem2[realpcgTopologyInnerIndex]??0),termItem3,termItem4,termItem6,termItem7,realPCGTopologySourceScale],realpcgTopologyFirst+8);
 });
 return {constitutiveModel:CONSTITUTIVE_MODEL_ID,physical:realPCGTopologyPhysical,data:realPCGTopologyData,terms:realPCGTopologyTerms.length,blocks:realPCGTopologyBlockCount,triangles:triangleList,offsets:realPCGTopologyOffsets,materialSeams:realPCGTopologyMaterialSeams,fallbackSeams:realPCGTopologyFallbackSeams,materialWings:realPCGTopologyMaterialWings,fallbackWings:realPCGTopologyFallbackWings};
}
