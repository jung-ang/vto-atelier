import {panelPhysical} from "../engine/material/model.js";
export function prepareMaterialConstraints(materialConstraintsMatrix,materialConstraintsTriangleMode,materialConstraintsUseGarmentDensity=true){
 const materialConstraintsElementCount=materialConstraintsMatrix.p.length/4,materialConstraintsRecords=[],particleMass=new Float64Array(materialConstraintsElementCount);
 const xyz=xyzIndex=>[materialConstraintsMatrix.r[xyzIndex*4],materialConstraintsMatrix.r[xyzIndex*4+1],materialConstraintsMatrix.r[xyzIndex*4+2]],sub=(subFirst,subSecond)=>subFirst.map((firstComponent,firstIndex)=>firstComponent-subSecond[firstIndex]),dot=(dotFirst,dotSecond)=>dotFirst.reduce((materialConstraintsSample,materialConstraintsCoordX,materialConstraintsIndex)=>materialConstraintsSample+materialConstraintsCoordX*dotSecond[materialConstraintsIndex],0),cross=(crossFirst,crossSecond)=>[crossFirst[1]*crossSecond[2]-crossFirst[2]*crossSecond[1],crossFirst[2]*crossSecond[0]-crossFirst[0]*crossSecond[2],crossFirst[0]*crossSecond[1]-crossFirst[1]*crossSecond[0]],unit=unitFirst=>{const unitLower=Math.hypot(...unitFirst);return unitFirst.map(firstComponent=>firstComponent/unitLower);};
 let materialConstraintsSkipped=0,triangleList=0;
 const materialConstraintsUseDensity=materialConstraintsUseGarmentDensity&&materialConstraintsMatrix.name==='imported';
 const materialConstraintsDensity=new Float64Array(materialConstraintsElementCount).fill(.3);
 if(materialConstraintsUseDensity)for(const garmentPanel of materialConstraintsMatrix.materialPanels||[])materialConstraintsDensity.fill(panelPhysical(garmentPanel.material).density,garmentPanel.start,garmentPanel.start+garmentPanel.count);
 if(materialConstraintsTriangleMode||materialConstraintsUseDensity){
  for(let indexOffset=0;indexOffset<materialConstraintsMatrix.idx.length;indexOffset+=3){
   const [materialConstraintsFirst,materialConstraintsSecond,materialConstraintsComponent]=materialConstraintsMatrix.idx.subarray(indexOffset,indexOffset+3),materialConstraintsEntry=sub(xyz(materialConstraintsSecond),xyz(materialConstraintsFirst)),materialConstraintsFace=sub(xyz(materialConstraintsComponent),xyz(materialConstraintsFirst)),materialConstraintsNormal=cross(materialConstraintsEntry,materialConstraintsFace),materialConstraintsTwiceArea=Math.hypot(...materialConstraintsNormal);
   if(!Number.isFinite(materialConstraintsTwiceArea)||materialConstraintsTwiceArea<1e-10){materialConstraintsSkipped++;continue;}
   const materialConstraintsArea=materialConstraintsTwiceArea*.5;
   for(const materialConstraintsInnerIndex of [materialConstraintsFirst,materialConstraintsSecond,materialConstraintsComponent])particleMass[materialConstraintsInnerIndex]+=materialConstraintsArea*materialConstraintsDensity[materialConstraintsInnerIndex]/3;
   if(!materialConstraintsTriangleMode)continue;
   const materialConstraintsNn=unit(materialConstraintsNormal);
    
   let materialConstraintsComponentU=[-materialConstraintsNn[1]*materialConstraintsNn[0],1-materialConstraintsNn[1]*materialConstraintsNn[1],-materialConstraintsNn[1]*materialConstraintsNn[2]];
   if(Math.hypot(...materialConstraintsComponentU)<1e-4)materialConstraintsComponentU=Math.hypot(...materialConstraintsEntry)>=Math.hypot(...materialConstraintsFace)?materialConstraintsEntry:materialConstraintsFace;
   materialConstraintsComponentU=unit(materialConstraintsComponentU);const materialConstraintsVertex=cross(materialConstraintsNn,materialConstraintsComponentU),materialConstraintsEx=dot(materialConstraintsEntry,materialConstraintsComponentU),materialConstraintsEy=dot(materialConstraintsEntry,materialConstraintsVertex),materialConstraintsFx=dot(materialConstraintsFace,materialConstraintsComponentU),materialConstraintsFy=dot(materialConstraintsFace,materialConstraintsVertex),determinant=materialConstraintsEx*materialConstraintsFy-materialConstraintsEy*materialConstraintsFx;
   const materialConstraintsBu=[(materialConstraintsEy-materialConstraintsFy)/determinant,materialConstraintsFy/determinant,-materialConstraintsEy/determinant],materialConstraintsBv=[(materialConstraintsFx-materialConstraintsEx)/determinant,-materialConstraintsFx/determinant,materialConstraintsEx/determinant];
   materialConstraintsRecords.push({ids:[materialConstraintsFirst,materialConstraintsSecond,materialConstraintsComponent],kind:3,b0:[...materialConstraintsBu,1/materialConstraintsArea],b1:[...materialConstraintsBv,0]});triangleList++;
  }
  if(materialConstraintsTriangleMode&&!triangleList)throw Error("No valid material triangles");
   
  let materialConstraintsSum=0,materialConstraintsCount=0;for(let elementIndex=0;elementIndex<materialConstraintsElementCount;elementIndex++)if(materialConstraintsMatrix.p[4*elementIndex+3]!==0&&particleMass[elementIndex]>0){materialConstraintsSum+=particleMass[elementIndex];materialConstraintsCount++;}
  const materialConstraintsMean=materialConstraintsSum/Math.max(1,materialConstraintsCount);
  if(!(materialConstraintsMean>0))throw Error("Invalid cloth mass");
  for(let elementIndex=0;elementIndex<materialConstraintsElementCount;elementIndex++){const materialConstraintsAt=4*elementIndex+3,materialConstraintsWeight=materialConstraintsMatrix.p[materialConstraintsAt]===0?0:materialConstraintsUseDensity?1/Math.max(particleMass[elementIndex],2e-6):materialConstraintsMean/Math.max(particleMass[elementIndex]||materialConstraintsMean,materialConstraintsMean*.01);materialConstraintsMatrix.p[materialConstraintsAt]=materialConstraintsWeight;materialConstraintsMatrix.r[materialConstraintsAt]=materialConstraintsWeight;}
 }
 for(const [edgeItem,edgeItem2,edgeItem3,edgeItem4] of materialConstraintsMatrix.edges)if(!materialConstraintsTriangleMode||edgeItem4===2||edgeItem4===4)materialConstraintsRecords.push({ids:[edgeItem,edgeItem2],kind:edgeItem4,b0:[edgeItem3,0,0,0],b1:[0,0,0,0]});
 const materialConstraintsUsed=new Uint32Array(materialConstraintsElementCount),meshGroups=[];
 for(const recordItem of materialConstraintsRecords){
  let materialConstraintsMask=0;for(const elementId of recordItem.ids)materialConstraintsMask|=materialConstraintsUsed[elementId];
  let colorValue=0;while(colorValue<32&&(materialConstraintsMask&(1<<colorValue)))colorValue++;
  if(colorValue===32)throw Error("Material graph requires more than 32 colors");
  for(const elementId of recordItem.ids)materialConstraintsUsed[elementId]|=1<<colorValue;
  (meshGroups[colorValue]??=[]).push(recordItem);
 }
 const materialConstraintsAb=new ArrayBuffer(materialConstraintsRecords.length*48),materialConstraintsU32=new Uint32Array(materialConstraintsAb),materialConstraintsF32=new Float32Array(materialConstraintsAb),materialConstraintsRanges=[];
 let materialConstraintsOff=0;for(const currentGroup of meshGroups){materialConstraintsRanges.push([materialConstraintsOff,currentGroup.length]);for(const currentGroup2 of currentGroup){const materialConstraintsAt=materialConstraintsOff++*12;materialConstraintsU32.set([currentGroup2.ids[0],currentGroup2.ids[1],currentGroup2.ids[2]??0,currentGroup2.kind],materialConstraintsAt);materialConstraintsF32.set(currentGroup2.b0,materialConstraintsAt+4);materialConstraintsF32.set(currentGroup2.b1,materialConstraintsAt+8);}}
 return {useGarmentMaterial:materialConstraintsUseDensity,ab:materialConstraintsAb,ranges:materialConstraintsRanges,cons:materialConstraintsRecords.length+3*triangleList,materialTriangles:triangleList,skippedTriangles:materialConstraintsSkipped};
}
