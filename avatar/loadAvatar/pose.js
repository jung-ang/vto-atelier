 
 
 
 
 
const sub=(subFirst,subSecond)=>subFirst.map((firstComponent,firstIndex)=>firstComponent-subSecond[firstIndex]),add=(addFirst,addSecond)=>addFirst.map((firstComponent,firstIndex)=>firstComponent+addSecond[firstIndex]),dot=(dotFirst,dotSecond)=>dotFirst.reduce((poseSample,poseCoordX,poseIndex)=>poseSample+poseCoordX*dotSecond[poseIndex],0);
const cross=(crossFirst,crossSecond)=>[crossFirst[1]*crossSecond[2]-crossFirst[2]*crossSecond[1],crossFirst[2]*crossSecond[0]-crossFirst[0]*crossSecond[2],crossFirst[0]*crossSecond[1]-crossFirst[1]*crossSecond[0]],norm=normFirst=>Math.hypot(...normFirst),unit=unitFirst=>unitFirst.map(firstComponent=>firstComponent/norm(unitFirst));
const apply=(applyR,applyVertex)=>applyR.map(rItem=>dot(rItem,applyVertex));
const rotZ=rotZFirst=>{const rotZComponent=Math.cos(rotZFirst),rotZSample=Math.sin(rotZFirst);return [[rotZComponent,-rotZSample,0],[rotZSample,rotZComponent,0],[0,0,1]];};
const bare=entryName=>entryName.split(':').at(-1).toLowerCase();
const nodeNamed=(skeletonRig,entryName)=>skeletonRig.nodes.find(currentNode=>bare(currentNode.name)===entryName.toLowerCase());

 
 
export function aPoseAngles(aPoseAnglesBody,aPoseAnglesBelow=45){
 if(!aPoseAnglesBody.rig)return null;
 const outputBuffer={};
 for(const [aPoseAnglesSide,aPoseAnglesSign] of [['Left',1],['Right',-1]]){
  const aPoseAnglesArm=nodeNamed(aPoseAnglesBody.rig,aPoseAnglesSide+'_Arm'),aPoseAnglesHand=nodeNamed(aPoseAnglesBody.rig,aPoseAnglesSide+'_Hand');
  if(!aPoseAnglesArm||!aPoseAnglesHand)return null;
  const aPoseAnglesDifference=sub(aPoseAnglesHand.p,aPoseAnglesArm.p),aPoseAnglesNow=Math.atan2(-aPoseAnglesDifference[1],Math.abs(aPoseAnglesDifference[0]));
  outputBuffer[aPoseAnglesSide.toLowerCase()]=aPoseAnglesSign*(aPoseAnglesNow-aPoseAnglesBelow*Math.PI/180);
 }
 return outputBuffer;
}

 
 
 
export function applyArmPose(armPoseBody,armPoseAngles){
 const {rig:skeletonRig,packed:armPosePacked,positions:vertexPositions}=armPoseBody;
 if(!skeletonRig||!armPosePacked)throw Error('Arm pose needs the MAN rig and skin weights');
 const armPoseChildren=new Map();for(const currentNode of skeletonRig.nodes){if(!armPoseChildren.has(currentNode.parent))armPoseChildren.set(currentNode.parent,[]);armPoseChildren.get(currentNode.parent).push(currentNode);}
 const armPoseMoved=new Map();
 for(const [armPoseSide,angleRadians] of [['Left',armPoseAngles.left],['Right',armPoseAngles.right]]){
  if(!angleRadians)continue;
  const armPoseArm=nodeNamed(skeletonRig,armPoseSide+'_Arm');if(!armPoseArm)throw Error('Missing joint '+armPoseSide+'_Arm');
  const armPoseTurn={R:rotZ(angleRadians),pivot:armPoseArm.p.slice()},armPoseStack=[armPoseArm];
  while(armPoseStack.length){const armPoseElementCount=armPoseStack.pop();armPoseMoved.set(armPoseElementCount.id,armPoseTurn);for(const armPoseComponent of armPoseChildren.get(armPoseElementCount.id)||[])armPoseStack.push(armPoseComponent);}
 }
 if(!armPoseMoved.size)return {moved:0};
 const move=(moveTurn,movePoint)=>add(apply(moveTurn.R,sub(movePoint,moveTurn.pivot)),moveTurn.pivot);
  
 const armPoseSlots=skeletonRig.ids.map(elementId=>armPoseMoved.get(elementId)||null);let hasChanged=0;
 for(let armPoseIndex=0;armPoseIndex<vertexPositions.length/3;armPoseIndex++){
  const packedEntry=armPosePacked[2*armPoseIndex],blendWeights=armPosePacked[2*armPoseIndex+1],armPosePoint=[vertexPositions[3*armPoseIndex],vertexPositions[3*armPoseIndex+1],vertexPositions[3*armPoseIndex+2]];
  let armPoseTotal=0,armPoseAny=false;const armPoseSample=[0,0,0];
  for(let armPoseComponentIndex=0;armPoseComponentIndex<4;armPoseComponentIndex++){
   const armPoseWeight=(blendWeights>>>(8*armPoseComponentIndex))&255;if(!armPoseWeight)continue;
   const slotEntry=armPoseSlots[(packedEntry>>>(8*armPoseComponentIndex))&255],armPoseCoordX=slotEntry?move(slotEntry,armPosePoint):armPosePoint;
   armPoseTotal+=armPoseWeight;armPoseAny=armPoseAny||!!slotEntry;for(let armPoseFirst=0;armPoseFirst<3;armPoseFirst++)armPoseSample[armPoseFirst]+=armPoseWeight*armPoseCoordX[armPoseFirst];
  }
  if(armPoseAny&&armPoseTotal){for(let armPoseFirst=0;armPoseFirst<3;armPoseFirst++)vertexPositions[3*armPoseIndex+armPoseFirst]=armPoseSample[armPoseFirst]/armPoseTotal;hasChanged++;}
 }
  
 const armPoseBefore=new Map(skeletonRig.nodes.map(currentNode=>[bare(currentNode.name),{p:currentNode.p.slice(),turn:armPoseMoved.get(currentNode.id)||null}]));
 for(const currentNode of skeletonRig.nodes){const armPoseTurn=armPoseMoved.get(currentNode.id);if(armPoseTurn)currentNode.p=move(armPoseTurn,currentNode.p);}
 const frame=(frameP0,frameP1,frameHint)=>{const frameCoordY=unit(sub(frameP1,frameP0)),frameCoordX=unit(cross(frameCoordY,unit(frameHint))),frameCoordZ=cross(frameCoordX,frameCoordY);return {R:[0,1,2].map(poseIndex=>[frameCoordX[poseIndex],frameCoordY[poseIndex],frameCoordZ[poseIndex]]),t:[0,1,2].map(poseIndex=>(frameP0[poseIndex]+frameP1[poseIndex])*.5)};};
 let armPoseDispatches=0;
 for(const armPoseDispatch of armPoseBody.dispatches||[]){
  const armPoseJ0=armPoseDispatch.joint0&&armPoseBefore.get(armPoseDispatch.joint0.toLowerCase()),armPoseJ1=armPoseDispatch.joint1&&armPoseBefore.get(armPoseDispatch.joint1.toLowerCase());
  if(!armPoseJ0||!armPoseJ1||(!armPoseJ0.turn&&!armPoseJ1.turn))continue;
  const mm=mmPoint=>mmPoint.map(pointItem=>pointItem*1000),armPoseRest0=mm(armPoseJ0.p),armPoseRest1=mm(armPoseJ1.p),armPosePosed0=mm(armPoseJ0.turn?move(armPoseJ0.turn,armPoseJ0.p):armPoseJ0.p),armPosePosed1=mm(armPoseJ1.turn?move(armPoseJ1.turn,armPoseJ1.p):armPoseJ1.p);
  const dispatchMatrix=armPoseDispatch.matrix,column=columnInnerIndex=>[dispatchMatrix[0][columnInnerIndex],dispatchMatrix[1][columnInnerIndex],dispatchMatrix[2][columnInnerIndex]],armPoseDirection=sub(armPoseRest1,armPoseRest0);
  const armPoseHint=[2,0,1].map(column).find(mapItem=>norm(mapItem)>1e-8&&norm(cross(armPoseDirection,mapItem))>1e-5);
  if(!armPoseHint)throw Error(armPoseDispatch.name+': no valid dispatch orientation basis');
  const turned=turnedTurn=>turnedTurn?apply(turnedTurn.R,armPoseHint):armPoseHint;
  let armPosePosedHint=turned(armPoseJ0.turn);if(norm(cross(sub(armPosePosed1,armPosePosed0),armPosePosedHint))<1e-5)armPosePosedHint=turned(armPoseJ1.turn);
  const armPoseFirst=frame(armPoseRest0,armPoseRest1,armPoseHint),armPoseSecond=frame(armPosePosed0,armPosePosed1,armPosePosedHint);
   
  const armPoseD=[0,1,2].map(poseIndex=>[0,1,2].map(poseInnerIndex=>armPoseSecond.R[poseIndex][0]*armPoseFirst.R[poseInnerIndex][0]+armPoseSecond.R[poseIndex][1]*armPoseFirst.R[poseInnerIndex][1]+armPoseSecond.R[poseIndex][2]*armPoseFirst.R[poseInnerIndex][2]));
  const armPoseShift=sub(armPoseSecond.t,apply(armPoseD,armPoseFirst.t));
  armPoseDispatch.matrix=[0,1,2].map(poseIndex=>[0,1,2,3].map(poseInnerIndex=>armPoseD[poseIndex][0]*dispatchMatrix[0][poseInnerIndex]+armPoseD[poseIndex][1]*dispatchMatrix[1][poseInnerIndex]+armPoseD[poseIndex][2]*dispatchMatrix[2][poseInnerIndex]+(poseInnerIndex===3?armPoseShift[poseIndex]:0)));
  if(!armPoseDispatch.matrix.flat().every(Number.isFinite))throw Error(armPoseDispatch.name+': dispatch pose produced a nonfinite transform');
  armPoseDispatches++;
 }
 return {moved:armPoseMoved.size,vertices:hasChanged,dispatches:armPoseDispatches};
}

 
 
 
export function normalizeFittingPose(normalizeFittingPoseBody,{armBelow:normalizeFittingPoseArmBelow=45,legOut:normalizeFittingPoseLegOut=2}={}){
 if(!normalizeFittingPoseBody.rig||!normalizeFittingPoseBody.packed)throw Error('공통 착장 자세에는 관절과 스킨 웨이트가 필요합니다');
 if(!(normalizeFittingPoseArmBelow>10&&normalizeFittingPoseArmBelow<80&&normalizeFittingPoseLegOut>=0&&normalizeFittingPoseLegOut<15))throw Error('Invalid fitting pose angles');
 const {rig:skeletonRig,packed:normalizeFittingPosePacked,positions:vertexPositions}=normalizeFittingPoseBody,normalizeFittingPoseById=new Map(skeletonRig.nodes.map(currentNode=>[currentNode.id,currentNode]));
 const key=keySample=>bare(keySample).replace(/[^a-z0-9]/g,''),normalizeFittingPoseNamed=new Map(skeletonRig.nodes.map(currentNode=>[key(currentNode.name),currentNode]));
 const find=(findSide,findAliases)=>findAliases.map(aliaseItem=>normalizeFittingPoseNamed.get(findSide+aliaseItem)).find(Boolean);
 const normalizeFittingPoseChildren=new Map();for(const currentNode of skeletonRig.nodes){if(!normalizeFittingPoseChildren.has(currentNode.parent))normalizeFittingPoseChildren.set(currentNode.parent,[]);normalizeFittingPoseChildren.get(currentNode.parent).push(currentNode.id);}
 const identity=()=>[[1,0,0],[0,1,0],[0,0,1]],mul=(mulA,mulB)=>mulA.map(aItem=>[0,1,2].map(poseInnerIndex=>aItem.reduce((poseSample,poseVertex,poseComponentIndex)=>poseSample+poseVertex*mulB[poseComponentIndex][poseInnerIndex],0)));
 const transpose=transposeA=>transposeA[0].map((aItem,aIndex)=>transposeA.map(aItem2=>aItem2[aIndex]));
 const safeUnit=safeUnitVertex=>{const safeUnitLower=norm(safeUnitVertex);if(!(safeUnitLower>1e-9))throw Error('Zero-length fitting pose bone');return safeUnitVertex.map(vertexItem=>vertexItem/safeUnitLower);};
 const align=(alignFirst,alignSecond)=>{
  alignFirst=safeUnit(alignFirst);alignSecond=safeUnit(alignSecond);const alignComponent=Math.max(-1,Math.min(1,dot(alignFirst,alignSecond)));
  if(alignComponent>1-1e-12)return identity();
  if(alignComponent< -1+1e-10){const alignComponentU=safeUnit(cross(alignFirst,Math.abs(alignFirst[0])<.8?[1,0,0]:[0,1,0]));return alignComponentU.map((componentUItem,componentUIndex)=>alignComponentU.map((componentUItem2,componentUIndex2)=>2*componentUItem*componentUItem2-(componentUIndex===componentUIndex2?1:0)));}
  const [alignCoordX,alignCoordY,alignCoordZ]=cross(alignFirst,alignSecond),alignK=[[0,-alignCoordZ,alignCoordY],[alignCoordZ,0,-alignCoordX],[-alignCoordY,alignCoordX,0]],alignK2=mul(alignK,alignK);
  return identity().map((identityItem,identityIndex)=>identityItem.map((rowItem,rowIndex)=>rowItem+alignK[identityIndex][rowIndex]+alignK2[identityIndex][rowIndex]/(1+alignComponent)));
 };
 const path=(pathFirst,pathSecond)=>{const outputBuffer=[pathSecond];const pathSeen=new Set();while(outputBuffer.at(-1).id!==pathFirst.id){const pathElementCount=outputBuffer.at(-1);if(pathSeen.has(pathElementCount.id)||!normalizeFittingPoseById.has(pathElementCount.parent))throw Error('Invalid fitting joint hierarchy: '+pathFirst.name+' → '+pathSecond.name);pathSeen.add(pathElementCount.id);outputBuffer.push(normalizeFittingPoseById.get(pathElementCount.parent));}return outputBuffer.reverse();};
  
  
 const normalizeFittingPoseChains=[];
 for(const [normalizeFittingPoseSide,normalizeFittingPoseSign]of [['left',1],['right',-1]]){
  const normalizeFittingPoseArm=find(normalizeFittingPoseSide,['arm','upperarm']),normalizeFittingPoseElbow=find(normalizeFittingPoseSide,['forearm','lowerarm','elbow']),normalizeFittingPoseHand=find(normalizeFittingPoseSide,['hand','wrist']);
  if(!normalizeFittingPoseArm||!normalizeFittingPoseElbow||!normalizeFittingPoseHand)throw Error('착장 자세 관절 누락: '+normalizeFittingPoseSide+' arm/forearm/hand');
  const normalizeFittingPoseFirst=normalizeFittingPoseArmBelow*Math.PI/180,normalizeFittingPoseDifference=[normalizeFittingPoseSign*Math.cos(normalizeFittingPoseFirst),-Math.sin(normalizeFittingPoseFirst),0];
  normalizeFittingPoseChains.push({name:normalizeFittingPoseSide+' upper arm',nodes:path(normalizeFittingPoseArm,normalizeFittingPoseElbow),d:normalizeFittingPoseDifference},{name:normalizeFittingPoseSide+' forearm',nodes:path(normalizeFittingPoseElbow,normalizeFittingPoseHand),d:normalizeFittingPoseDifference});
  const normalizeFittingPoseThigh=find(normalizeFittingPoseSide,['thigh','upleg','upperleg']),normalizeFittingPoseShin=find(normalizeFittingPoseSide,['shin','leg','calf','lowerleg']),normalizeFittingPoseFoot=find(normalizeFittingPoseSide,['foot','ankle']);
  if(!normalizeFittingPoseThigh||!normalizeFittingPoseShin||!normalizeFittingPoseFoot)throw Error('착장 자세 관절 누락: '+normalizeFittingPoseSide+' thigh/shin/foot');
  const normalizeFittingPoseLower=normalizeFittingPoseLegOut*Math.PI/180,normalizeFittingPoseDown=[normalizeFittingPoseSign*Math.sin(normalizeFittingPoseLower),-Math.cos(normalizeFittingPoseLower),0];
  normalizeFittingPoseChains.push({name:normalizeFittingPoseSide+' thigh',nodes:path(normalizeFittingPoseThigh,normalizeFittingPoseShin),d:normalizeFittingPoseDown},{name:normalizeFittingPoseSide+' shin',nodes:path(normalizeFittingPoseShin,normalizeFittingPoseFoot),d:normalizeFittingPoseDown});
 }
 const normalizeFittingPoseBefore=new Map(skeletonRig.nodes.map(currentNode=>[currentNode.id,currentNode.p.slice()])),normalizeFittingPosePosed=new Map(skeletonRig.nodes.map(currentNode=>[currentNode.id,currentNode.p.slice()]));
 const normalizeFittingPoseTransforms=new Map(skeletonRig.nodes.map(currentNode=>[currentNode.id,{R:identity(),t:[0,0,0]}]));
 let normalizeFittingPoseRotations=0;
 for(const chainItem of normalizeFittingPoseChains)for(let normalizeFittingPoseComponentIndex=0;normalizeFittingPoseComponentIndex<chainItem.nodes.length-1;normalizeFittingPoseComponentIndex++){
  const nodeEntry=chainItem.nodes[normalizeFittingPoseComponentIndex],nodeEntry2=chainItem.nodes[normalizeFittingPoseComponentIndex+1],normalizeFittingPosePivot=normalizeFittingPosePosed.get(nodeEntry.id),normalizeFittingPoseR=align(sub(normalizeFittingPosePosed.get(nodeEntry2.id),normalizeFittingPosePivot),chainItem.d),normalizeFittingPoseFraction=sub(normalizeFittingPosePivot,apply(normalizeFittingPoseR,normalizeFittingPosePivot));
  const normalizeFittingPoseStack=[nodeEntry.id];while(normalizeFittingPoseStack.length){const normalizeFittingPoseIdentifier=normalizeFittingPoseStack.pop(),normalizeFittingPoseOld=normalizeFittingPoseTransforms.get(normalizeFittingPoseIdentifier);normalizeFittingPosePosed.set(normalizeFittingPoseIdentifier,add(apply(normalizeFittingPoseR,normalizeFittingPosePosed.get(normalizeFittingPoseIdentifier)),normalizeFittingPoseFraction));normalizeFittingPoseTransforms.set(normalizeFittingPoseIdentifier,{R:mul(normalizeFittingPoseR,normalizeFittingPoseOld.R),t:add(apply(normalizeFittingPoseR,normalizeFittingPoseOld.t),normalizeFittingPoseFraction)});normalizeFittingPoseStack.push(...(normalizeFittingPoseChildren.get(normalizeFittingPoseIdentifier)||[]));}
  normalizeFittingPoseRotations++;
 }
  
  
 const normalizeFittingPoseHands={profile:'fingers-together-v1',rotations:0,skipped:[]};
 for(const normalizeFittingPoseSide of normalizeFittingPoseBody.fittingHandPose?[]:['left','right']){
  const normalizeFittingPoseSuffix=normalizeFittingPoseSide==='left'?'l':'r';
  const finger=(fingerNumber,fingerSegment)=>normalizeFittingPoseNamed.get('finger'+fingerNumber+fingerSegment+normalizeFittingPoseSuffix)||normalizeFittingPoseNamed.get(normalizeFittingPoseSide+'hand'+({1:'thumb',2:'index',3:'middle',4:'ring',5:'pinky'}[fingerNumber])+fingerSegment);
  const normalizeFittingPoseMiddle=finger(3,1),normalizeFittingPoseMiddle2=finger(3,2);
  if(!normalizeFittingPoseMiddle||!normalizeFittingPoseMiddle2){normalizeFittingPoseHands.skipped.push(normalizeFittingPoseSide);continue;}
  const normalizeFittingPoseDirection=safeUnit(sub(normalizeFittingPosePosed.get(normalizeFittingPoseMiddle2.id),normalizeFittingPosePosed.get(normalizeFittingPoseMiddle.id)));
  for(const normalizeFittingPoseNumber of [2,4,5,1]){
   const rootNode=finger(normalizeFittingPoseNumber,1),normalizeFittingPoseNext=finger(normalizeFittingPoseNumber,2);if(!rootNode||!normalizeFittingPoseNext)continue;
   const normalizeFittingPosePivot=normalizeFittingPosePosed.get(rootNode.id),normalizeFittingPoseFrom=safeUnit(sub(normalizeFittingPosePosed.get(normalizeFittingPoseNext.id),normalizeFittingPosePivot));
   const angleRadians=Math.acos(Math.max(-1,Math.min(1,dot(normalizeFittingPoseFrom,normalizeFittingPoseDirection))));
    
   const upperLimit=(normalizeFittingPoseNumber===1?25:20)*Math.PI/180,normalizeFittingPoseAmount=angleRadians>upperLimit?upperLimit/angleRadians:1;
   const targetValue=safeUnit(normalizeFittingPoseFrom.map((fromItem,fromIndex)=>fromItem*(1-normalizeFittingPoseAmount)+normalizeFittingPoseDirection[fromIndex]*normalizeFittingPoseAmount));
   const normalizeFittingPoseR=align(normalizeFittingPoseFrom,targetValue),normalizeFittingPoseFraction=sub(normalizeFittingPosePivot,apply(normalizeFittingPoseR,normalizeFittingPosePivot)),normalizeFittingPoseStack=[rootNode.id];
   while(normalizeFittingPoseStack.length){const normalizeFittingPoseIdentifier=normalizeFittingPoseStack.pop(),normalizeFittingPoseOld=normalizeFittingPoseTransforms.get(normalizeFittingPoseIdentifier);normalizeFittingPosePosed.set(normalizeFittingPoseIdentifier,add(apply(normalizeFittingPoseR,normalizeFittingPosePosed.get(normalizeFittingPoseIdentifier)),normalizeFittingPoseFraction));normalizeFittingPoseTransforms.set(normalizeFittingPoseIdentifier,{R:mul(normalizeFittingPoseR,normalizeFittingPoseOld.R),t:add(apply(normalizeFittingPoseR,normalizeFittingPoseOld.t),normalizeFittingPoseFraction)});normalizeFittingPoseStack.push(...(normalizeFittingPoseChildren.get(normalizeFittingPoseIdentifier)||[]));}
   normalizeFittingPoseHands.rotations++;
  }
 }
 const normalizeFittingPosePalette=skeletonRig.ids.map(elementId=>{if(!normalizeFittingPoseTransforms.has(elementId))throw Error('Missing skin joint '+elementId);return normalizeFittingPoseTransforms.get(elementId);});
 const normalizeFittingPoseOutput=new Float32Array(vertexPositions.length);let hasChanged=0;
 for(let normalizeFittingPoseIndex=0;normalizeFittingPoseIndex<vertexPositions.length/3;normalizeFittingPoseIndex++){
  const normalizeFittingPosePoint=Array.from(vertexPositions.subarray(3*normalizeFittingPoseIndex,3*normalizeFittingPoseIndex+3)),normalizeFittingPoseSample=[0,0,0];let normalizeFittingPoseTotal=0;
  for(let normalizeFittingPoseComponentIndex=0;normalizeFittingPoseComponentIndex<4;normalizeFittingPoseComponentIndex++){const normalizeFittingPoseWeight=(normalizeFittingPosePacked[2*normalizeFittingPoseIndex+1]>>>(8*normalizeFittingPoseComponentIndex))&255;if(!normalizeFittingPoseWeight)continue;const paletteEntry=normalizeFittingPosePalette[(normalizeFittingPosePacked[2*normalizeFittingPoseIndex]>>>(8*normalizeFittingPoseComponentIndex))&255];if(!paletteEntry)throw Error('Invalid fitting skin joint slot');const normalizeFittingPoseCoordX2=add(apply(paletteEntry.R,normalizeFittingPosePoint),paletteEntry.t);for(let normalizeFittingPoseInnerIndex=0;normalizeFittingPoseInnerIndex<3;normalizeFittingPoseInnerIndex++)normalizeFittingPoseSample[normalizeFittingPoseInnerIndex]+=normalizeFittingPoseWeight*normalizeFittingPoseCoordX2[normalizeFittingPoseInnerIndex];normalizeFittingPoseTotal+=normalizeFittingPoseWeight;}
  const normalizeFittingPoseCoordX=normalizeFittingPoseTotal?normalizeFittingPoseSample.map(sampleItem=>sampleItem/normalizeFittingPoseTotal):normalizeFittingPosePoint;normalizeFittingPoseOutput.set(normalizeFittingPoseCoordX,3*normalizeFittingPoseIndex);if(norm(sub(normalizeFittingPoseCoordX,normalizeFittingPosePoint))>1e-8)hasChanged++;
 }
  
  
 const frame=(frameFirst,frameSecond,frameHeight)=>{const frameCoordY=safeUnit(sub(frameSecond,frameFirst)),frameCoordX=safeUnit(cross(frameCoordY,frameHeight)),frameCoordZ=cross(frameCoordX,frameCoordY);return {R:[0,1,2].map(poseIndex=>[frameCoordX[poseIndex],frameCoordY[poseIndex],frameCoordZ[poseIndex]]),t:frameFirst.map((firstComponent,firstIndex)=>(firstComponent+frameSecond[firstIndex])*.5)};};
 const normalizeFittingPoseUpdates=[],normalizeFittingPoseWarnings=[];let normalizeFittingPoseDispatches=0;
 for(const normalizeFittingPoseDispatch of normalizeFittingPoseBody.dispatches||[]){
  const normalizeFittingPoseFirst=normalizeFittingPoseNamed.get(key(normalizeFittingPoseDispatch.joint0||'')),normalizeFittingPoseSecond=normalizeFittingPoseNamed.get(key(normalizeFittingPoseDispatch.joint1||''));if(!normalizeFittingPoseFirst||!normalizeFittingPoseSecond){if(normalizeFittingPoseDispatch.joint0||normalizeFittingPoseDispatch.joint1)normalizeFittingPoseWarnings.push(normalizeFittingPoseDispatch.name+': dispatch 참조 관절 없음');continue;}
  const normalizeFittingPoseA=normalizeFittingPoseTransforms.get(normalizeFittingPoseFirst.id),normalizeFittingPoseB=normalizeFittingPoseTransforms.get(normalizeFittingPoseSecond.id),dispatchMatrix=normalizeFittingPoseDispatch.matrix;
  const mm=mmPoint=>mmPoint.map(pointItem=>1000*pointItem),normalizeFittingPosePa=mm(normalizeFittingPoseBefore.get(normalizeFittingPoseFirst.id)),normalizeFittingPosePb=mm(normalizeFittingPoseBefore.get(normalizeFittingPoseSecond.id)),normalizeFittingPoseQa=mm(normalizeFittingPosePosed.get(normalizeFittingPoseFirst.id)),normalizeFittingPoseQb=mm(normalizeFittingPosePosed.get(normalizeFittingPoseSecond.id));
  let normalizeFittingPoseD,normalizeFittingPoseShift;
  if(norm(sub(normalizeFittingPosePb,normalizeFittingPosePa))<1e-8||norm(sub(normalizeFittingPoseQb,normalizeFittingPoseQa))<1e-8){normalizeFittingPoseD=normalizeFittingPoseA.R;normalizeFittingPoseShift=mm(normalizeFittingPoseA.t);}
  else{
   const normalizeFittingPoseHints=[2,0,1].map(poseInnerIndex=>dispatchMatrix.map(mItem=>mItem[poseInnerIndex])),normalizeFittingPoseHint=normalizeFittingPoseHints.find(hintItem=>norm(cross(sub(normalizeFittingPosePb,normalizeFittingPosePa),hintItem))>1e-7);if(!normalizeFittingPoseHint)throw Error(normalizeFittingPoseDispatch.name+': Invalid dispatch basis');
   let normalizeFittingPosePosedHint=apply(normalizeFittingPoseA.R,normalizeFittingPoseHint);if(norm(cross(sub(normalizeFittingPoseQb,normalizeFittingPoseQa),normalizeFittingPosePosedHint))<1e-7)normalizeFittingPosePosedHint=apply(normalizeFittingPoseB.R,normalizeFittingPoseHint);
   const normalizeFittingPoseFace=frame(normalizeFittingPosePa,normalizeFittingPosePb,normalizeFittingPoseHint),normalizeFittingPoseGroup=frame(normalizeFittingPoseQa,normalizeFittingPoseQb,normalizeFittingPosePosedHint);normalizeFittingPoseD=mul(normalizeFittingPoseGroup.R,transpose(normalizeFittingPoseFace.R));normalizeFittingPoseShift=sub(normalizeFittingPoseGroup.t,apply(normalizeFittingPoseD,normalizeFittingPoseFace.t));
  }
  const normalizeFittingPoseNext=dispatchMatrix.map((mItem,mIndex)=>[0,1,2,3].map(poseInnerIndex=>normalizeFittingPoseD[mIndex].reduce((poseSample,poseVertex,poseComponentIndex)=>poseSample+poseVertex*dispatchMatrix[poseComponentIndex][poseInnerIndex],0)+(poseInnerIndex===3?normalizeFittingPoseShift[mIndex]:0)));
  if(!normalizeFittingPoseNext.flat().every(Number.isFinite))throw Error(normalizeFittingPoseDispatch.name+': Nonfinite fitting dispatch');normalizeFittingPoseUpdates.push([normalizeFittingPoseDispatch,normalizeFittingPoseNext]);normalizeFittingPoseDispatches++;
 }
 let normalizeFittingPoseMaxDirectionError=0,normalizeFittingPoseMaxBoneLengthError=0;
 for(const chainItem of normalizeFittingPoseChains)for(let normalizeFittingPoseComponentIndex=0;normalizeFittingPoseComponentIndex<chainItem.nodes.length-1;normalizeFittingPoseComponentIndex++){const nodeIdentifier=chainItem.nodes[normalizeFittingPoseComponentIndex].id,nodeIdentifier2=chainItem.nodes[normalizeFittingPoseComponentIndex+1].id,normalizeFittingPoseDifference=sub(normalizeFittingPosePosed.get(nodeIdentifier2),normalizeFittingPosePosed.get(nodeIdentifier));normalizeFittingPoseMaxDirectionError=Math.max(normalizeFittingPoseMaxDirectionError,norm(sub(safeUnit(normalizeFittingPoseDifference),chainItem.d)));normalizeFittingPoseMaxBoneLengthError=Math.max(normalizeFittingPoseMaxBoneLengthError,Math.abs(norm(normalizeFittingPoseDifference)-norm(sub(normalizeFittingPoseBefore.get(nodeIdentifier2),normalizeFittingPoseBefore.get(nodeIdentifier)))));}
  
  
 normalizeFittingPoseBody.fittingHandPose='fingers-together-v1';vertexPositions.set(normalizeFittingPoseOutput);for(const currentNode of skeletonRig.nodes)currentNode.p=normalizeFittingPosePosed.get(currentNode.id);for(const [updateItem,updateItem2]of normalizeFittingPoseUpdates)updateItem.matrix=updateItem2;
 return {normalized:true,profile:'fitting-a45-hands-v2',hands:normalizeFittingPoseHands,armBelow:normalizeFittingPoseArmBelow,legOut:normalizeFittingPoseLegOut,rotations:normalizeFittingPoseRotations,vertices:hasChanged,dispatches:normalizeFittingPoseDispatches,maxDirectionError:normalizeFittingPoseMaxDirectionError,maxBoneLengthError:normalizeFittingPoseMaxBoneLengthError,warnings:normalizeFittingPoseWarnings};
}
