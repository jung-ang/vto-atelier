import {packDisplayMeshes} from './simulation-mesh.js';
 
 
 
const sub=(subFirst,subSecond)=>subFirst.map((firstComponent,firstIndex)=>firstComponent-subSecond[firstIndex]),add=(addFirst,addSecond)=>addFirst.map((firstComponent,firstIndex)=>firstComponent+addSecond[firstIndex]),scale=(scaleFirst,scaleComponentIndex)=>scaleFirst.map(firstComponent=>firstComponent*scaleComponentIndex);
const dot=(dotFirst,dotSecond)=>dotFirst.reduce((blendSample,blendCoordX,blendIndex)=>blendSample+blendCoordX*dotSecond[blendIndex],0),cross=(crossFirst,crossSecond)=>[crossFirst[1]*crossSecond[2]-crossFirst[2]*crossSecond[1],crossFirst[2]*crossSecond[0]-crossFirst[0]*crossSecond[2],crossFirst[0]*crossSecond[1]-crossFirst[1]*crossSecond[0]];
const unit=unitFirst=>scale(unitFirst,1/Math.max(1e-10,Math.hypot(...unitFirst))),clamp=(clampCoordX,clampFirst,clampSecond)=>Math.max(clampFirst,Math.min(clampSecond,clampCoordX));
function dispatchProfile(dispatchProfileDispatch,dispatchProfileShift,dispatchProfileZC){
 if(!dispatchProfileDispatch)return null;
 const dispatchMatrix=dispatchProfileDispatch.matrix,dispatchProfileAxis=dispatchMatrix.map(mItem=>mItem[1]),scaleY=Math.hypot(...dispatchProfileAxis);
 if(!scaleY||Math.abs(dispatchProfileAxis[1]/scaleY)<.8)return null;
 const dispatchProfileCenter=dispatchMatrix.map((mItem,mIndex)=>mItem[3]*.001-dispatchProfileShift[mIndex]),dispatchProfileRx=dispatchProfileDispatch.dx*.0005,dispatchProfileRz=dispatchProfileDispatch.dz*.0005,pointList=[];
 if(dispatchProfileDispatch.policy===0){
  for(let dispatchProfileIndex=0;dispatchProfileIndex<50;dispatchProfileIndex++){const dispatchProfileFraction=Math.PI/2+dispatchProfileIndex*2*Math.PI/50;pointList.push([dispatchProfileRx*Math.cos(dispatchProfileFraction),dispatchProfileRz*Math.sin(dispatchProfileFraction)]);}
 }else if(dispatchProfileDispatch.policy===1&&dispatchProfileDispatch.corners?.length===8){
  const dispatchProfileComponent=dispatchProfileDispatch.corners.map(cornerItem=>cornerItem*.001);
  const dispatchProfilePoint=[[dispatchProfileRx-dispatchProfileComponent[2],-dispatchProfileRz],[dispatchProfileRx,-dispatchProfileRz+dispatchProfileComponent[3]],[dispatchProfileRx,dispatchProfileRz-dispatchProfileComponent[7]],[dispatchProfileRx-dispatchProfileComponent[6],dispatchProfileRz],[-dispatchProfileRx+dispatchProfileComponent[4],dispatchProfileRz],[-dispatchProfileRx,dispatchProfileRz-dispatchProfileComponent[5]],[-dispatchProfileRx,-dispatchProfileRz+dispatchProfileComponent[1]],[-dispatchProfileRx+dispatchProfileComponent[0],-dispatchProfileRz]];
  for(let dispatchProfileIndex=0;dispatchProfileIndex<8;dispatchProfileIndex+=2){const pointEntry=dispatchProfilePoint[dispatchProfileIndex],pointEntry2=dispatchProfilePoint[dispatchProfileIndex+1],dispatchProfileSample=pointEntry.map((firstComponent,firstIndex)=>Math.abs(firstComponent)>Math.abs(pointEntry2[firstIndex])?firstComponent:pointEntry2[firstIndex]);for(let dispatchProfileInnerIndex=0;dispatchProfileInnerIndex<10;dispatchProfileInnerIndex++){const dispatchProfileFraction=dispatchProfileInnerIndex/10;pointList.push(pointEntry.map((firstComponent,firstIndex)=>(1-dispatchProfileFraction)**2*firstComponent+2*dispatchProfileFraction*(1-dispatchProfileFraction)*dispatchProfileSample[firstIndex]+dispatchProfileFraction*dispatchProfileFraction*pointEntry2[firstIndex]));}pointList.push(pointEntry2);}
 }else return null;
 const dispatchProfileHull=pointList.map(([pointItem,pointItem2])=>[dispatchProfileCenter[0]+dispatchMatrix[0][0]*pointItem+dispatchMatrix[0][2]*pointItem2,dispatchProfileCenter[2]-dispatchProfileZC+dispatchMatrix[2][0]*pointItem+dispatchMatrix[2][2]*pointItem2]);
 return {center:dispatchProfileCenter,height:dispatchProfileDispatch.height*.001*scaleY,hull:dispatchProfileHull,name:dispatchProfileDispatch.name};
}
function armFrames(armFramesDispatches,skeletonRig,metadata,armFramesShift){
 const outputBuffer=[];
 for(const armFramesSide of ['L','R']){
  const armFramesDispatch=armFramesDispatches.find(dispatchItem=>dispatchItem.name.toLowerCase()===('arm_'+armFramesSide).toLowerCase());
  if(armFramesDispatch){
   const dispatchMatrix=armFramesDispatch.matrix,armFramesCenter=dispatchMatrix.map((mItem,mIndex)=>mItem[3]*.001-armFramesShift[mIndex]),armFramesAxis=dispatchMatrix.map(mItem=>mItem[1]),armFramesLength=armFramesDispatch.height*.001*Math.hypot(...armFramesAxis);
   if(armFramesLength>.12&&armFramesLength<1.2){
    const armFramesDirection=scale(unit(armFramesAxis),-1);
    outputBuffer.push({start:add(armFramesCenter,scale(armFramesDirection,-armFramesLength*.5)),dir:armFramesDirection,len:armFramesLength,radius:clamp(Math.max(armFramesDispatch.dx,armFramesDispatch.dz)*.0005,.035,.105),source:armFramesDispatch.name});continue;
   }
  }
  const armFramesPrefix=armFramesSide==='L'?'left':'right',nodeList=skeletonRig?.nodes||[];
  const get=getNames=>nodeList.find(currentNode=>getNames.includes(currentNode.name.toLowerCase().split(':').at(-1).replace(/[^a-z0-9]/g,'')))?.p;
  const armFramesPoint=get([armFramesPrefix+'arm',armFramesPrefix+'upperarm']),armFramesSample=get([armFramesPrefix+'hand']);
  if(armFramesPoint&&armFramesSample){const armFramesDifference=sub(armFramesSample,armFramesPoint),armFramesLength=Math.hypot(...armFramesDifference);if(armFramesLength>.12&&armFramesLength<1.2){outputBuffer.push({start:sub(armFramesPoint,armFramesShift),dir:unit(armFramesDifference),len:armFramesLength,radius:.055,source:armFramesPrefix+' joints'});continue;}}
 }
 if(outputBuffer.length<2)for(const armFramesArm of metadata.arms||[]){if(!outputBuffer.some(outItem=>Math.sign(outItem.start[0])===Math.sign(armFramesArm.p[0])))outputBuffer.push({start:armFramesArm.p,dir:unit(armFramesArm.d),len:armFramesArm.len,radius:.055,source:'body arm'});}
 return outputBuffer.filter(outItem=>outItem.start.every(Number.isFinite)&&outItem.dir.every(Number.isFinite));
}
export function buildJacket({meta:metadata,hullAt:jacketHullAt,ray:jacketRay,ZC:jacketZC,sdfRaw:jacketSdfRaw,dispatches:jacketDispatches=[],rig:skeletonRig=null,shift:jacketShift=[0,0,0],dispatchName:jacketDispatchName='auto'}){
 const entryName='jacket',jacketNu=64,vertexCount=31,jacketClearance=.044;
 const jacketCandidates=jacketDispatches.filter(dispatchItem=>/^(body|torso|upper.?body|trunk|chest|bust)(?:$|[_ -])/i.test(dispatchItem.name));
 const selectedItem=jacketDispatchName==='auto'?jacketCandidates.find(candidateItem=>/^body$|^torso$|^upper.?body$/i.test(candidateItem.name))||jacketCandidates[0]:jacketDispatches.find(dispatchItem=>dispatchItem.name===jacketDispatchName);
 const jacketProfile=dispatchProfile(selectedItem,jacketShift,jacketZC),jacketArms=armFrames(jacketDispatches,skeletonRig,metadata,jacketShift);
 const jacketShoulder=jacketArms.length?jacketArms.reduce((blendSum,blendFirst)=>blendSum+blendFirst.start[1],0)/jacketArms.length:metadata.yBust+.11;
 const jacketTop=clamp(Math.max(metadata.yBust+.065,jacketShoulder+.035),metadata.yBust+.04,metadata.height?metadata.height*.91:metadata.yBust+.16);
 const jacketBottom=Math.max(metadata.yHip+.025,Math.min(metadata.yWaist-.045,jacketProfile?jacketProfile.center[1]-jacketProfile.height*.5:metadata.yWaist-.13))-.025;
 const coordinates=[],blendWeights=[],jacketTriangle=[],jacketEdges=new Map();
 const id=(identifierComponentU,identifierVertex)=>identifierVertex*jacketNu+((identifierComponentU%jacketNu)+jacketNu)%jacketNu,pt=ptIndex=>coordinates[ptIndex];
 const edge=(edgeFirst,edgeSecond,edgeComponentIndex=0)=>{if(edgeFirst===edgeSecond)return;const lookupKey=Math.min(edgeFirst,edgeSecond)+':'+Math.max(edgeFirst,edgeSecond),edgeOld=jacketEdges.get(lookupKey);if(!edgeOld||edgeComponentIndex<edgeOld[2])jacketEdges.set(lookupKey,[edgeFirst,edgeSecond,edgeComponentIndex]);};
 const face=(faceFirst,faceSecond,faceComponent)=>{if(faceFirst===faceSecond||faceSecond===faceComponent||faceFirst===faceComponent)return;jacketTriangle.push(faceFirst,faceSecond,faceComponent);edge(faceFirst,faceSecond);edge(faceSecond,faceComponent);edge(faceComponent,faceFirst);};
 const quad=(quadFirst,quadSecond,quadComponent,quadDifference)=>{face(quadFirst,quadComponent,quadSecond);face(quadSecond,quadComponent,quadDifference);};
 const append=(appendPoint,appendWeight=1)=>{coordinates.push(appendPoint);blendWeights.push(appendWeight);return coordinates.length-1;};
 const jacketHoles=jacketArms.slice(0,2).map(sliceElement=>{
  const blendU0=sliceElement.start[0]>=0?0:jacketNu/2;
  const blendMiddle=Math.round((jacketTop-sliceElement.start[1])/(jacketTop-jacketBottom)*(vertexCount-1));
  return {arm:sliceElement,u0:blendU0,w:5,v0:clamp(blendMiddle-3,1,7),v1:clamp(blendMiddle+5,7,13)};
 }).filter((mapItem,mapIndex,mapItem2)=>mapItem2.findIndex(firstComponent=>firstComponent.u0===mapItem.u0)===mapIndex);
 for(let nvIndex=0;nvIndex<vertexCount;nvIndex++){
  const jacketCoordY=jacketTop+(jacketBottom-jacketTop)*nvIndex/(vertexCount-1),hullAtHeight=jacketHullAt(jacketCoordY).h;
  for(let nuIndex=0;nuIndex<jacketNu;nuIndex++){
   const jacketFirst=nuIndex*2*Math.PI/jacketNu,jacketComponent=Math.cos(jacketFirst),jacketSn=Math.sin(jacketFirst);
   let jacketRad=jacketRay(hullAtHeight,jacketFirst)+jacketClearance;
   if(jacketProfile&&Math.abs(jacketCoordY-jacketProfile.center[1])<=jacketProfile.height*.5+.025){const jacketPr=jacketRay(jacketProfile.hull,jacketFirst)+jacketClearance;if(jacketPr>jacketRad&&jacketPr<jacketRad+.10)jacketRad=jacketPr;}
   append([jacketRad*jacketComponent,jacketCoordY,jacketZC+jacketRad*jacketSn],nvIndex<2?0:1);
  }
 }
 const isHole=(isHoleComponentU,isHoleVertex)=>jacketHoles.some(holeItem=>isHoleVertex>=holeItem.v0&&isHoleVertex<holeItem.v1&&((isHoleComponentU-holeItem.u0+jacketNu+holeItem.w)%jacketNu)<2*holeItem.w);
 for(let jacketVertex=0;jacketVertex<vertexCount-1;jacketVertex++)for(let nuIndex=0;nuIndex<jacketNu;nuIndex++){
  if(isHole(nuIndex,jacketVertex))continue;
  quad(id(nuIndex,jacketVertex),id(nuIndex+1,jacketVertex),id(nuIndex,jacketVertex+1),id(nuIndex+1,jacketVertex+1));
 }
 for(const holeItem of jacketHoles){
  const {arm:jacketArm,u0:jacketU0,w:jacketWeight,v0:jacketV0,v1:jacketV1}=holeItem,jacketRing=[];
  for(let weightIndex=-jacketWeight;weightIndex<jacketWeight;weightIndex++)jacketRing.push(id(jacketU0+weightIndex,jacketV0));
  for(let v1Index=jacketV0;v1Index<jacketV1;v1Index++)jacketRing.push(id(jacketU0+jacketWeight,v1Index));
  for(let jacketComponentU2=jacketWeight;jacketComponentU2>-jacketWeight;jacketComponentU2--)jacketRing.push(id(jacketU0+jacketComponentU2,jacketV1));
  for(let v0Index=jacketV1;v0Index>jacketV0;v0Index--)jacketRing.push(id(jacketU0-jacketWeight,v0Index));
  const jacketCenter=scale(jacketRing.reduce((blendPoint,blendIndex)=>add(blendPoint,pt(blendIndex)),[0,0,0]),1/jacketRing.length),armDirection=jacketArm.dir;
  const jacketRef=Math.abs(armDirection[1])<.85?[0,1,0]:[0,0,1],jacketComponentU=unit(cross(armDirection,jacketRef)),jacketVertex=unit(cross(armDirection,jacketComponentU));
  const jacketAngles=jacketRing.map((ringItem,ringIndex)=>{const blendDifference=sub(pt(ringItem),jacketCenter),blendCoordX=dot(blendDifference,jacketComponentU),blendCoordY=dot(blendDifference,jacketVertex);return Math.hypot(blendCoordX,blendCoordY)>1e-6?Math.atan2(blendCoordY,blendCoordX):ringIndex*2*Math.PI/jacketRing.length;});
  let previousState=jacketRing;
  const jacketLength=jacketArm.len*.90,jacketSections=18;
  const jacketArmBase=add(jacketArm.start,scale(armDirection,.025));
  for(let sectionIndex=1;sectionIndex<=jacketSections;sectionIndex++){
   const jacketFraction=sectionIndex/jacketSections,jacketAxisPoint=add(jacketArmBase,scale(armDirection,jacketLength*jacketFraction));
   const jacketComponent=add(scale(jacketCenter,Math.max(0,1-jacketFraction*4)),scale(jacketAxisPoint,Math.min(1,jacketFraction*4)));
   const searchRadius=jacketArm.radius*(1-(.32)*jacketFraction)+jacketClearance;
   const jacketNext=jacketAngles.map(angleItem=>{
    const blendRadial=add(scale(jacketComponentU,Math.cos(angleItem)),scale(jacketVertex,Math.sin(angleItem)));
    let blendResult=searchRadius,blendPoint=add(jacketComponent,scale(blendRadial,blendResult));
    if(jacketSdfRaw)for(let blendComponentIndex=0;blendComponentIndex<12&&jacketSdfRaw(...blendPoint)<jacketClearance*.65;blendComponentIndex++){blendResult+=.005;blendPoint=add(jacketComponent,scale(blendRadial,blendResult));}
    return append(blendPoint);
   });
   for(let ringIndex=0;ringIndex<jacketRing.length;ringIndex++){const jacketSample=(ringIndex+1)%jacketRing.length;quad(previousState[ringIndex],previousState[jacketSample],jacketNext[ringIndex],jacketNext[jacketSample]);}
   previousState=jacketNext;
  }
 }
  
 const jacketSides=new Map();
 for(let triangleIndex=0;triangleIndex<jacketTriangle.length;triangleIndex+=3){const triangleEntry=jacketTriangle[triangleIndex],triangleEntry2=jacketTriangle[triangleIndex+1],triangleEntry3=jacketTriangle[triangleIndex+2];for(const [jacketComponentU,jacketVertex,jacketWeight] of [[triangleEntry,triangleEntry2,triangleEntry3],[triangleEntry2,triangleEntry3,triangleEntry],[triangleEntry3,triangleEntry,triangleEntry2]]){const lookupKey=Math.min(jacketComponentU,jacketVertex)+':'+Math.max(jacketComponentU,jacketVertex);if(jacketSides.has(lookupKey))edge(jacketSides.get(lookupKey),jacketWeight,2);else jacketSides.set(lookupKey,jacketWeight);}}
 const jacketUsed=new Set(jacketTriangle),jacketMapping=new Int32Array(coordinates.length).fill(-1),pointList=[];
 for(let coordIndex=0;coordIndex<coordinates.length;coordIndex++)if(jacketUsed.has(coordIndex)){jacketMapping[coordIndex]=pointList.length/4;pointList.push(...coordinates[coordIndex],blendWeights[coordIndex]);}
 const jacketPoint=new Float32Array(pointList),jacketResult=jacketPoint.slice(),jacketLines=[],jacketConstraints=[];
 for(const [valueItem,valueItem2,valueItem3] of jacketEdges.values()){const mappingEntry=jacketMapping[valueItem],mappingEntry2=jacketMapping[valueItem2];if(mappingEntry<0||mappingEntry2<0)continue;const jacketL=Math.hypot(...sub(coordinates[valueItem],coordinates[valueItem2]));if(jacketL>1e-7){jacketConstraints.push([mappingEntry,mappingEntry2,jacketL,valueItem3]);if(valueItem3===0)jacketLines.push(mappingEntry,mappingEntry2);}}
 const jacketPlacement=(jacketProfile?jacketProfile.name:'body hull fallback')+(jacketHoles.length?' / sleeves '+jacketHoles.map(holeItem=>holeItem.arm.source).join(', '):' / sleeveless fallback');
 return {name:entryName,p:jacketPoint,r:jacketResult,idx:new Uint32Array(jacketTriangle.map(triangleItem=>jacketMapping[triangleItem])),lines:new Uint32Array(jacketLines),edges:jacketConstraints,placement:jacketPlacement};
}
export function packGarments(packGarmentsParts,packGarmentsPrepare){
 let packGarmentsCount=0,packGarmentsRecords=0,packGarmentsIndexCount=0,packGarmentsLineCount=0;
 for(const partItem of packGarmentsParts){Object.assign(partItem,packGarmentsPrepare(partItem));partItem.start=packGarmentsCount;partItem.count=partItem.p.length/4;packGarmentsCount+=partItem.count;packGarmentsRecords+=partItem.ab.byteLength/48;packGarmentsIndexCount+=partItem.idx.length;packGarmentsLineCount+=partItem.lines.length;}
 const packGarmentsContactRest=new Float32Array(packGarmentsCount*4),packGarmentsPoint=new Float32Array(packGarmentsCount*4),packGarmentsResult=new Float32Array(packGarmentsCount*4),packGarmentsOwner=new Uint32Array(packGarmentsCount),packGarmentsIndexBuffer=new Uint32Array(packGarmentsIndexCount),packGarmentsLines=new Uint32Array(packGarmentsLineCount),packGarmentsAb=new ArrayBuffer(packGarmentsRecords*48),packGarmentsComponentU=new Uint32Array(packGarmentsAb),packGarmentsRanges=[],packGarmentsEdges=[],meshGroups=[],packGarmentsSeamPaths=[],packGarmentsSeamLinks=[],packGarmentsFasteners=[];
 let packGarmentsIo=0,packGarmentsLowerBound=0,packGarmentsCo=0;
 for(const partItem of packGarmentsParts){
  const {start:startOffset,count:packGarmentsCount2,name:entryName}=partItem;const rangesLength=packGarmentsRanges.length,packGarmentsIndexStart=packGarmentsIo;packGarmentsOwner.fill(partItem.slot==='inner'?1:partItem.slot==='outer'?2:partItem.slot==='lower'?0:entryName==='imported'?1:entryName==='jacket'?2:0,startOffset,startOffset+packGarmentsCount2);
  packGarmentsPoint.set(partItem.p,4*startOffset);packGarmentsContactRest.set(partItem.contactRest||partItem.p,4*startOffset);packGarmentsResult.set(partItem.r,4*startOffset);
  for(const indexBufferItem of partItem.idx)packGarmentsIndexBuffer[packGarmentsIo++]=indexBufferItem+startOffset;for(const lineItem of partItem.lines)packGarmentsLines[packGarmentsLowerBound++]=lineItem+startOffset;
  for(const packGarmentsFace of partItem.fasteners||[])packGarmentsFasteners.push({...packGarmentsFace,slot:partItem.slot,ids:packGarmentsFace.ids.map(elementId=>elementId+startOffset)});
  for(const packGarmentsSample of partItem.seamPaths||[])packGarmentsSeamPaths.push(packGarmentsSample+startOffset);for(const packGarmentsSample of partItem.seamLinks||[])packGarmentsSeamLinks.push(packGarmentsSample+startOffset);
  const packGarmentsSource=new Uint32Array(partItem.ab);packGarmentsComponentU.set(packGarmentsSource,packGarmentsCo*12);
  for(let packGarmentsInnerIndex=0;packGarmentsInnerIndex<packGarmentsSource.length/12;packGarmentsInnerIndex++){const packGarmentsAt=(packGarmentsCo+packGarmentsInnerIndex)*12;packGarmentsComponentU[packGarmentsAt]+=startOffset;packGarmentsComponentU[packGarmentsAt+1]+=startOffset;if(packGarmentsComponentU[packGarmentsAt+3]===3)packGarmentsComponentU[packGarmentsAt+2]+=startOffset;}
  for(const [rangeItem,rangeItem2] of partItem.ranges)packGarmentsRanges.push([packGarmentsCo+rangeItem,rangeItem2]);packGarmentsCo+=packGarmentsSource.length/12;
  for(const [edgeItem,edgeItem2,edgeItem3,edgeItem4] of partItem.edges)packGarmentsEdges.push([edgeItem+startOffset,edgeItem2+startOffset,edgeItem3,edgeItem4]);
  meshGroups.push({name:entryName,simulation:partItem.simulation,frozen:partItem.frozen===true,background:partItem.background===true,affectsFit:partItem.affectsFit!==false,mobility:partItem.mobility,crotch:partItem.crotch,motionFrames:partItem.motionFrames,backdrop:partItem.backdrop,preparedTopology:partItem.preparedTopology,precomputation:partItem.precomputation,appearance:partItem.appearance,slot:partItem.slot,title:partItem.title,asset:partItem.asset,start:startOffset,count:packGarmentsCount2,indexStart:packGarmentsIndexStart,indexEnd:packGarmentsIo,rangeStart:rangesLength,rangeEnd:packGarmentsRanges.length,edges:partItem.edges,weldPairs:partItem.weldPairs,materialPanels:partItem.materialPanels,fasteners:partItem.fasteners,useGarmentMaterial:partItem.useGarmentMaterial,placementLandmarks:partItem.placementLandmarks,placement:partItem.placement||'body hull'});
 }
  
 return {preparedParts:packGarmentsParts,display:packDisplayMeshes(packGarmentsParts),meshStats:packGarmentsParts.filter(partItem=>partItem.meshStats).map(candidateItem=>({slot:candidateItem.slot,...candidateItem.meshStats})),contactRest:packGarmentsContactRest,p:packGarmentsPoint,r:packGarmentsResult,owner:packGarmentsOwner,idx:packGarmentsIndexBuffer,lines:packGarmentsLines,fasteners:packGarmentsFasteners,seams:new Uint32Array([...packGarmentsSeamPaths,...packGarmentsSeamLinks]),seamPathCount:packGarmentsSeamPaths.length,ab:packGarmentsAb,ranges:packGarmentsRanges,edges:packGarmentsEdges,groups:meshGroups,cons:packGarmentsParts.reduce((blendSample,blendCoordX)=>blendSample+blendCoordX.cons,0),materialTriangles:packGarmentsParts.reduce((blendSample,blendCoordX)=>blendSample+blendCoordX.materialTriangles,0),skippedTriangles:packGarmentsParts.reduce((blendSample,blendCoordX)=>blendSample+blendCoordX.skippedTriangles,0)};
}
