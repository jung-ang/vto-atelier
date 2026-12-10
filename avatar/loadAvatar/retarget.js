 
const I=()=>[1,0,0,0,1,0,0,0,1];
const add=(addFirst,addSecond)=>addFirst.map((firstComponent,firstIndex)=>firstComponent+addSecond[firstIndex]),sub=(subFirst,subSecond)=>subFirst.map((firstComponent,firstIndex)=>firstComponent-subSecond[firstIndex]),scale=(scaleFirst,scaleSample)=>scaleFirst.map(firstComponent=>firstComponent*scaleSample);
const dot=(dotFirst,dotSecond)=>dotFirst.reduce((retargetSample,retargetVertex,retargetIndex)=>retargetSample+retargetVertex*dotSecond[retargetIndex],0),cross=(crossFirst,crossSecond)=>[crossFirst[1]*crossSecond[2]-crossFirst[2]*crossSecond[1],crossFirst[2]*crossSecond[0]-crossFirst[0]*crossSecond[2],crossFirst[0]*crossSecond[1]-crossFirst[1]*crossSecond[0]];
const len=lengthFirst=>Math.hypot(...lengthFirst),unit=unitFirst=>scale(unitFirst,1/(len(unitFirst)||1));
const mv=(mvFirst,mvVertex)=>[dot(mvFirst.slice(0,3),mvVertex),dot(mvFirst.slice(3,6),mvVertex),dot(mvFirst.slice(6,9),mvVertex)];
const mul=(mulFirst,mulSecond)=>Array.from({length:9},(retargetUnused,retargetIndex)=>{let retargetResult=(retargetIndex/3|0)*3,retargetComponent=retargetIndex%3;return mulFirst[retargetResult]*mulSecond[retargetComponent]+mulFirst[retargetResult+1]*mulSecond[retargetComponent+3]+mulFirst[retargetResult+2]*mulSecond[retargetComponent+6]});
const tr=trFirst=>[trFirst[0],trFirst[3],trFirst[6],trFirst[1],trFirst[4],trFirst[7],trFirst[2],trFirst[5],trFirst[8]];
function rot(rotAxis,rotFirst){let rotComponent=Math.cos(rotFirst),rotSample=Math.sin(rotFirst);return rotAxis===0?[1,0,0,0,rotComponent,-rotSample,0,rotSample,rotComponent]:rotAxis===1?[rotComponent,0,rotSample,0,1,0,-rotSample,0,rotComponent]:[rotComponent,-rotSample,0,rotSample,rotComponent,0,0,0,1]}
 
function quat(quatMatrix){
 let quatSample,quatFraction=quatMatrix[0]+quatMatrix[4]+quatMatrix[8],quatSample2;
 if(quatFraction>0){quatSample2=2*Math.sqrt(quatFraction+1);quatSample=[quatSample2/4,(quatMatrix[7]-quatMatrix[5])/quatSample2,(quatMatrix[2]-quatMatrix[6])/quatSample2,(quatMatrix[3]-quatMatrix[1])/quatSample2];}
 else if(quatMatrix[0]>quatMatrix[4]&&quatMatrix[0]>quatMatrix[8]){quatSample2=2*Math.sqrt(1+quatMatrix[0]-quatMatrix[4]-quatMatrix[8]);quatSample=[(quatMatrix[7]-quatMatrix[5])/quatSample2,quatSample2/4,(quatMatrix[1]+quatMatrix[3])/quatSample2,(quatMatrix[2]+quatMatrix[6])/quatSample2];}
 else if(quatMatrix[4]>quatMatrix[8]){quatSample2=2*Math.sqrt(1+quatMatrix[4]-quatMatrix[0]-quatMatrix[8]);quatSample=[(quatMatrix[2]-quatMatrix[6])/quatSample2,(quatMatrix[1]+quatMatrix[3])/quatSample2,quatSample2/4,(quatMatrix[5]+quatMatrix[7])/quatSample2];}
 else{quatSample2=2*Math.sqrt(1+quatMatrix[8]-quatMatrix[0]-quatMatrix[4]);quatSample=[(quatMatrix[3]-quatMatrix[1])/quatSample2,(quatMatrix[2]+quatMatrix[6])/quatSample2,(quatMatrix[5]+quatMatrix[7])/quatSample2,quatSample2/4];}
 return unit(quatSample);
}
function mat([matWeight,matCoordX,matCoordY,matCoordZ]){return [1-2*(matCoordY*matCoordY+matCoordZ*matCoordZ),2*(matCoordX*matCoordY-matCoordZ*matWeight),2*(matCoordX*matCoordZ+matCoordY*matWeight),2*(matCoordX*matCoordY+matCoordZ*matWeight),1-2*(matCoordX*matCoordX+matCoordZ*matCoordZ),2*(matCoordY*matCoordZ-matCoordX*matWeight),2*(matCoordX*matCoordZ-matCoordY*matWeight),2*(matCoordY*matCoordZ+matCoordX*matWeight),1-2*(matCoordX*matCoordX+matCoordY*matCoordY)];}
function slerp(slerpFirst,slerpSecond,slerpFraction){
 let slerpDifference=dot(slerpFirst,slerpSecond);if(slerpDifference<0){slerpSecond=scale(slerpSecond,-1);slerpDifference=-slerpDifference;}
 slerpDifference=Math.min(1,slerpDifference);if(slerpDifference>.9995)return unit(add(scale(slerpFirst,1-slerpFraction),scale(slerpSecond,slerpFraction)));
 const slerpHeight=Math.acos(slerpDifference),slerpSample=Math.sin(slerpHeight);return add(scale(slerpFirst,Math.sin((1-slerpFraction)*slerpHeight)/slerpSample),scale(slerpSecond,Math.sin(slerpFraction*slerpHeight)/slerpSample));
}
export {quat as rotationQuaternion,mat as quaternionRotation,slerp as interpolateQuaternion};
function align(alignFirst,alignSecond){
 alignFirst=unit(alignFirst);alignSecond=unit(alignSecond);if(len(alignFirst)<.5||len(alignSecond)<.5)return I();
 let alignComponent=Math.max(-1,Math.min(1,dot(alignFirst,alignSecond))),alignVertex=cross(alignFirst,alignSecond);
 if(alignComponent>1-1e-9)return I();
 if(alignComponent<-1+1e-9){let alignComponentU=unit(cross(alignFirst,Math.abs(alignFirst[0])<.8?[1,0,0]:[0,1,0]));return Array.from({length:9},(retargetUnused,retargetIndex)=>2*alignComponentU[retargetIndex/3|0]*alignComponentU[retargetIndex%3]-((retargetIndex/3|0)===retargetIndex%3?1:0));}
 const [alignCoordX,alignCoordY,alignCoordZ]=alignVertex,alignK=[0,-alignCoordZ,alignCoordY,alignCoordZ,0,-alignCoordX,-alignCoordY,alignCoordX,0],alignK2=mul(alignK,alignK);
 return I().map((iItem,iIndex)=>iItem+alignK[iIndex]+alignK2[iIndex]/(1+alignComponent));
}
const normName=normNameSample=>normNameSample.toLowerCase().split(':').at(-1).replace(/[^a-z0-9]/g,'');
function role(roleSample){
 let roleElementCount=normName(roleSample).replace(/^mixamorig/,'').replace(/^bip0?1/,'');
 let roleSide='',rolePart=roleElementCount;
 if(roleElementCount.startsWith('left')){roleSide='l';rolePart=roleElementCount.slice(4)}else if(roleElementCount.startsWith('right')){roleSide='r';rolePart=roleElementCount.slice(5)}
 else if(/^[lr](hip|thigh|upleg|upperleg|knee|shin|calf|leg|lowerleg|ankle|foot|toe|shoulder|clavicle|collar|arm|upperarm|forearm|lowerarm|elbow|hand|wrist)/.test(roleElementCount)){roleSide=roleElementCount[0];rolePart=roleElementCount.slice(1)}
 else if(/(left|right)$/.test(roleElementCount)){roleSide=roleElementCount.endsWith('left')?'l':'r';rolePart=roleElementCount.replace(/(left|right)$/,'')}
 if(roleSide){const roleAliases2={hip:'thigh',thigh:'thigh',upleg:'thigh',upperleg:'thigh',femur:'thigh',knee:'shin',shin:'shin',calf:'shin',leg:'shin',lowerleg:'shin',tibia:'shin',ankle:'foot',foot:'foot',toe:'toe',toebase:'toe',toes:'toe',shoulder:'shoulder',clavicle:'shoulder',collar:'shoulder',arm:'arm',upperarm:'arm',humerus:'arm',forearm:'forearm',lowerarm:'forearm',elbow:'forearm',hand:'hand',wrist:'hand'};return roleAliases2[rolePart]?roleSide+roleAliases2[rolePart]:roleElementCount;}
 const roleAliases={hips:'hips',hip:'hips',pelvis:'hips',root:'hips',joint:'hips',ab:'spine',abdomen:'spine',spine:'spine',spine0:'spine',lowerback:'spine',spine1:'spine1',chest:'spine1',spine2:'spine2',upperchest:'spine2',thorax:'spine2',neck:'neck',neck1:'neck',head:'head'};
 return roleAliases[roleElementCount]||roleElementCount;
}
 
export function bakeWalkFootContacts(avatar,clip){
 const {rig,vertices,packed}=avatar;
 if(!rig||!vertices||!packed||clip.footContactVersion===1)return clip;
 const nodes=new Map(rig.nodes.map(node=>[node.id,node]));
 const slots=new Map(Array.from(rig.ids,(id,i)=>[id,i]));
 const stride=rig.ids.length*12;
 const childrenOf=(id,parent)=>{
  for(let n=nodes.get(id);n;n=nodes.get(n.parent)){
   if(n.id===parent)return true;
   if(n.parent===n.id)break;
  }
  return false;
 };
 function makeLeg(side){
  const find=part=>rig.nodes.find(n=>role(n.name)===side+part&&slots.has(n.id));
  const hip=find('thigh'),knee=find('shin'),ankle=find('foot');
  if(!hip||!knee||!ankle||!childrenOf(knee.id,hip.id)||!childrenOf(ankle.id,knee.id))return null;
  const segments=[[],[],[]];
  for(const [id,slot] of slots){
   if(childrenOf(id,ankle.id))segments[2].push(slot);
   else if(childrenOf(id,knee.id))segments[1].push(slot);
   else if(childrenOf(id,hip.id))segments[0].push(slot);
  }
  const footSlots=new Set(segments[2]),sole=[];
  for(let v=0;v<vertices.length/6;v++){
   const ids=packed[v*2],weights=packed[v*2+1];
   let footWeight=0;
   for(let k=0;k<4;k++)if(footSlots.has((ids>>>(8*k))&255))footWeight+=(weights>>>(8*k))&255;
   if(footWeight>=128)sole.push(v);
  }
  const joints=[hip,knee,ankle].map(n=>({slot:slots.get(n.id),rest:sub(n.p,rig.shift||[0,0,0])}));
  return sole.length?{segments,sole,joints}:null;
 }
 const legs=['l','r'].map(makeLeg);
 if(legs.some(l=>!l))return clip;
 function soleHeight(frame,leg){
  let min=Infinity;
  for(const v of leg.sole){
   const ids=packed[2*v],weights=packed[2*v+1],p=6*v;
   let y=0;
   for(let k=0;k<4;k++){
    const weight=(weights>>>(8*k))&255;
    if(!weight)continue;
    const b=12*((ids>>>(8*k))&255)+4;
    y+=weight*(frame[b]*vertices[p]+frame[b+1]*vertices[p+1]+frame[b+2]*vertices[p+2]+frame[b+3]);
   }
   min=Math.min(min,y/255);
  }
  return min;
 }
 function jointPosition(frame,{slot,rest}){
  return [0,1,2].map(row=>{
   const i=12*slot+4*row;
   return frame[i]*rest[0]+frame[i+1]*rest[1]+frame[i+2]*rest[2]+frame[i+3];
  });
 }
 function rotateSegment(frame,slots,rotation,from,to){
  for(const slot of slots){
   const i=12*slot;
   for(let col=0;col<4;col++){
    const j=i+col,column=[frame[j],frame[j+4],frame[j+8]];
    const value=col===3?add(to,mv(rotation,sub(column,from))):mv(rotation,column);
    frame[j]=value[0];frame[j+4]=value[1];frame[j+8]=value[2];
   }
  }
 }
 function placeFoot(frame,leg,offset){
  if(Math.abs(offset)<1e-7)return;
  const [hip,knee,ankle]=leg.joints.map(j=>jointPosition(frame,j));
  const thigh=sub(knee,hip),shin=sub(ankle,knee),a=len(thigh),b=len(shin);
  if(Math.min(a,b)<1e-6)return;
  const reach=sub(add(ankle,[0,offset,0]),hip),axis=unit(reach);
  const d=Math.max(Math.abs(a-b)+1e-8,Math.min(len(reach),a+b));
  const target=add(hip,scale(axis,d));
   
  const oldAxis=unit(sub(ankle,hip));
  let pole=sub(thigh,scale(oldAxis,dot(thigh,oldAxis)));
  if(len(pole)<1e-5){
   const j=leg.joints[2].slot*12;
   pole=[frame[j+2],frame[j+6],frame[j+10]];
  }
  const bend=unit(sub(pole,scale(axis,dot(pole,axis))));
  const along=(a*a-b*b+d*d)/(2*d);
  const newKnee=add(add(hip,scale(axis,along)),scale(bend,Math.sqrt(Math.max(0,a*a-along*along))));
  rotateSegment(frame,leg.segments[0],align(thigh,sub(newKnee,hip)),hip,hip);
  rotateSegment(frame,leg.segments[1],align(shin,sub(target,newKnee)),knee,newKnee);
   
  const delta=sub(target,ankle);
  for(const slot of leg.segments[2])for(let row=0;row<3;row++)frame[12*slot+4*row+3]+=delta[row];
 }
 for(const data of [clip.intro,clip.data]){
  for(let i=0;i<data.length;i+=stride){
   const frame=data.subarray(i,i+stride);
   const heights=legs.map(leg=>soleHeight(frame,leg));
   const support=heights[0]<=heights[1]?0:1;
   for(let side=0;side<2;side++){
    if(side===support||heights[side]<0)placeFoot(frame,legs[side],-heights[side]);
   }
   const residual=Math.min(...legs.map(leg=>soleHeight(frame,leg)));
   for(let slot=0;slot<stride;slot+=12)frame[slot+7]-=residual;
  }
 }
 clip.footContactVersion=1;
 return clip;
}
export function parseBVH(bVHInput){
 const bVHTok=bVHInput.replace(/^\uFEFF/,'').match(/[{}]|[^\s{}]+/g)||[];let bVHAt=0,bVHChannels=0;const nodeList=[];
 const take=()=>{if(bVHAt>=bVHTok.length)throw Error('Unexpected end of BVH');return bVHTok[bVHAt++]};
 const expect=expectCoordX=>{let expectVertex=take();if(expectVertex.toLowerCase()!==expectCoordX.toLowerCase())throw Error('BVH: expected '+expectCoordX+', got '+expectVertex)};
 const num=()=>{const numSample=take(),numVertex=Number(numSample);if(!Number.isFinite(numVertex))throw Error('Invalid BVH number '+numSample);return numVertex};
 const vec=()=>[num(),num(),num()];
 function joint(jointParent,jointDepth){
  if(jointDepth>128||nodeList.length>=2048)throw Error('BVH hierarchy too large');
  const entryName=take(),nodesLength=nodeList.length,jointSample={id:nodesLength,parent:jointParent,name:entryName,offset:null,channels:[],start:0,end:null};nodeList.push(jointSample);expect('{');expect('OFFSET');jointSample.offset=vec();expect('CHANNELS');const jointElementCount=num();
  if(!Number.isInteger(jointElementCount)||jointElementCount<0||jointElementCount>6)throw Error('Invalid BVH channel count');jointSample.start=bVHChannels;bVHChannels+=jointElementCount;
  for(let elementIndex=0;elementIndex<jointElementCount;elementIndex++){const jointComponent=take().toLowerCase();if(!/^[xyz](position|rotation)$/.test(jointComponent)||jointSample.channels.includes(jointComponent))throw Error('Invalid BVH channel '+jointComponent);jointSample.channels.push(jointComponent);}
  while(true){const jointFraction=take().toLowerCase();if(jointFraction==='}')break;if(jointFraction==='joint')joint(nodesLength,jointDepth+1);else if(jointFraction==='end'){expect('Site');expect('{');expect('OFFSET');jointSample.end=vec();expect('}');}else throw Error('Invalid BVH hierarchy '+jointFraction);}
 }
 expect('HIERARCHY');expect('ROOT');joint(-1,0);expect('MOTION');
 const label=labelSample=>{let labelVertex=take();if(labelVertex.toLowerCase()===labelSample.toLowerCase()){expect(':');}else if(labelVertex.toLowerCase()!==labelSample.toLowerCase()+':')throw Error('BVH: expected '+labelSample+':')};
 label('Frames');const frameData=num();expect('Frame');label('Time');const frameSeconds=num();
 if(!Number.isInteger(frameData)||frameData<1||frameSeconds<=0||bVHChannels<1||frameData*bVHChannels>10000000)throw Error('Unsupported BVH motion dimensions');
 if(bVHTok.length-bVHAt!==frameData*bVHChannels)throw Error('BVH frame/channel count mismatch');
 const bVHValues=new Float32Array(frameData*bVHChannels);for(let valueIndex=0;valueIndex<bVHValues.length;valueIndex++){bVHValues[valueIndex]=num();if(!Number.isFinite(bVHValues[valueIndex]))throw Error('BVH number out of range');}
 for(const currentNode of nodeList)currentNode.p=currentNode.parent<0?currentNode.offset.slice():add(nodeList[currentNode.parent].p,currentNode.offset);
 return {nodes:nodeList,frames:frameData,frameTime:frameSeconds,channels:bVHChannels,values:bVHValues};
}
 
 
function walkGuard(targetValue,walkGuardById,walkGuardRoleOf,walkGuardDesc,targetAvatar){
 const walkGuardParts=new Map();for(const targetItem of targetValue){const walkGuardResult=walkGuardRoleOf(targetItem);if(!walkGuardParts.has(walkGuardResult))walkGuardParts.set(walkGuardResult,targetItem);}
 const walkGuardLimbs=[],walkGuardObstacles=[];
 const point=(pointSample,pointP)=>pointP.get(pointSample.id);
 for(const walkGuardSide of ['l','r']){
  const walkGuardThigh=walkGuardParts.get(walkGuardSide+'thigh'),walkGuardShin=walkGuardParts.get(walkGuardSide+'shin'),walkGuardArm=walkGuardParts.get(walkGuardSide+'arm'),walkGuardFore=walkGuardParts.get(walkGuardSide+'forearm'),walkGuardHand=walkGuardParts.get(walkGuardSide+'hand');
  if(!walkGuardThigh||!walkGuardShin)continue;
  const walkGuardAxis=sub(walkGuardShin.p,walkGuardThigh.p),walkGuardL=len(walkGuardAxis),walkGuardComponentU=unit(walkGuardAxis);
  if(walkGuardL<1e-6)continue;
  const walkGuardBins=Array.from({length:5},()=>[]);
  if(targetAvatar?.vertices&&targetAvatar?.packed)for(let walkGuardIndex=0;walkGuardIndex<targetAvatar.vertices.length/6;walkGuardIndex++){
   const walkGuardInnerIndex=targetAvatar.packed[walkGuardIndex*2]&255,walkGuardSample=walkGuardById.get(targetAvatar.rig.ids[walkGuardInnerIndex]);
   if(!walkGuardSample||!(walkGuardSample===walkGuardThigh||walkGuardDesc(walkGuardSample,walkGuardThigh.id,walkGuardById))||walkGuardSample===walkGuardShin||walkGuardDesc(walkGuardSample,walkGuardShin.id,walkGuardById))continue;
   const walkGuardPoint=Array.from(targetAvatar.vertices.subarray(walkGuardIndex*6,walkGuardIndex*6+3)),walkGuardVertex=sub(walkGuardPoint,walkGuardThigh.p),walkGuardFraction=dot(walkGuardVertex,walkGuardComponentU)/walkGuardL;
   if(walkGuardFraction>=-.15&&walkGuardFraction<=1.05)walkGuardBins[Math.min(4,Math.max(0,Math.floor(walkGuardFraction*5)))].push(len(sub(walkGuardVertex,scale(walkGuardComponentU,walkGuardFraction*walkGuardL))));
  }
  const walkGuardRadii=walkGuardBins.map((binItem,binIndex)=>{binItem.sort((retargetFirst,retargetSecond)=>retargetFirst-retargetSecond);return binItem.length?Math.max(.025,binItem[Math.floor((binItem.length-1)*.97)]):walkGuardL*(.25-.018*binIndex);});
  walkGuardObstacles.push({side:walkGuardSide,thigh:walkGuardThigh,shin:walkGuardShin,radii:walkGuardRadii});
  if(!walkGuardArm||!walkGuardFore||!walkGuardHand)continue;
  const walkGuardTips=targetValue.filter(targetItem=>walkGuardDesc(targetItem,walkGuardHand.id,walkGuardById)&&/tip$/.test(normName(targetItem.name)));
  const walkGuardPalm=targetValue.find(targetItem=>walkGuardDesc(targetItem,walkGuardHand.id,walkGuardById)&&/handmiddle2$/.test(normName(targetItem.name)));
  const walkGuardRestPoints=[walkGuardHand,...(walkGuardPalm?[walkGuardPalm]:[]),...walkGuardTips];
  if(!walkGuardTips.length)walkGuardRestPoints.push({id:null,p:add(walkGuardHand.p,scale(unit(sub(walkGuardHand.p,walkGuardFore.p)),.13))});
  const walkGuardArmRadius=Math.max(.024,Math.min(.045,len(sub(walkGuardHand.p,walkGuardFore.p))*.14));
  walkGuardLimbs.push({side:walkGuardSide,arm:walkGuardArm,fore:walkGuardFore,hand:walkGuardHand,restPoints:walkGuardRestPoints,armRadius:walkGuardArmRadius,children:targetValue.filter(targetItem=>targetItem===walkGuardArm||walkGuardDesc(targetItem,walkGuardArm.id,walkGuardById))});
 }
 return {obstacles:walkGuardObstacles,limbs:walkGuardLimbs,apply(retargetP,retargetR,rootNode){
  const retargetRootR=retargetR.get(rootNode.id)||I(),retargetInv=tr(retargetRootR),retargetOrigin=retargetP.get(rootNode.id);
  const local=localPoint=>mv(retargetInv,sub(localPoint,retargetOrigin));
  let retargetMaxAngle=0,retargetUnresolved=0;
  for(const limbItem of walkGuardLimbs){
   const retargetPivot=point(limbItem.arm,retargetP),retargetSide=limbItem.side==='l'?1:-1;
   const retargetObs=walkGuardObstacles.find(obstacleItem=>obstacleItem.side===limbItem.side);if(!retargetObs)continue;
   const retargetFirst=local(point(retargetObs.thigh,retargetP)),retargetSecond=local(point(retargetObs.shin,retargetP)),retargetDifference=sub(retargetSecond,retargetFirst);
   const retargetSamples=[];
   const retargetWrist=point(limbItem.hand,retargetP),retargetElbow=point(limbItem.fore,retargetP);
   for(let retargetIndex=0;retargetIndex<=5;retargetIndex++)retargetSamples.push({p:add(retargetElbow,scale(sub(retargetWrist,retargetElbow),retargetIndex/5)),r:limbItem.armRadius});
   for(const restPointItem of limbItem.restPoints){
    const retargetPoint=restPointItem.id===null?add(retargetWrist,mv(retargetR.get(limbItem.hand.id),sub(restPointItem.p,limbItem.hand.p))):point(restPointItem,retargetP);
    retargetSamples.push({p:retargetPoint,r:restPointItem===limbItem.hand?limbItem.armRadius:.024});
   }
   const clearance=angleRadians2=>{
    const clearanceQ=mul(mul(retargetRootR,rot(2,retargetSide*angleRadians2)),retargetInv);let clearanceGap=Infinity;
    for(const sampleItem of retargetSamples){
     const clearancePoint=local(add(retargetPivot,mv(clearanceQ,sub(sampleItem.p,retargetPivot))));
      
      
     for(let clearanceComponentIndex=0;clearanceComponentIndex<5;clearanceComponentIndex++){
      const clearanceAa=add(retargetFirst,scale(retargetDifference,clearanceComponentIndex/5)),clearanceBb=add(retargetFirst,scale(retargetDifference,(clearanceComponentIndex+1)/5)),clearanceEntry=sub(clearanceBb,clearanceAa),clearanceVertex=sub(clearancePoint,clearanceAa);
      const clearanceDenominator=clearanceEntry[1]*clearanceEntry[1]+clearanceEntry[2]*clearanceEntry[2],clearanceFraction=clearanceDenominator>1e-10?Math.max(0,Math.min(1,(clearanceVertex[1]*clearanceEntry[1]+clearanceVertex[2]*clearanceEntry[2])/clearanceDenominator)):0;
      const clearanceComponent=add(clearanceAa,scale(clearanceEntry,clearanceFraction)),clearanceResult=retargetObs.radii[clearanceComponentIndex]+sampleItem.r+.006,deltaY=clearancePoint[1]-clearanceComponent[1],deltaZ=clearancePoint[2]-clearanceComponent[2],clearanceRr=clearanceResult*clearanceResult-deltaY*deltaY-deltaZ*deltaZ;
      if(clearanceRr>0)clearanceGap=Math.min(clearanceGap,retargetSide*(clearancePoint[0]-clearanceComponent[0])-Math.sqrt(clearanceRr));
     }
    }
    return clearanceGap;
   };
   if(clearance(0)>=0)continue;
   let angleRadians=0,retargetOk=false,retargetBest=0,retargetBestGap=clearance(0);
   for(let retargetComponentIndex=1;retargetComponentIndex<=55;retargetComponentIndex++){const retargetFraction=retargetComponentIndex*Math.PI/180,retargetGroup=clearance(retargetFraction);if(retargetGroup>retargetBestGap){retargetBest=retargetFraction;retargetBestGap=retargetGroup;}if(retargetGroup>=0){let retargetLowerBound=(retargetComponentIndex-1)*Math.PI/180,retargetUpperBound=retargetFraction;for(let retargetElementCount=0;retargetElementCount<7;retargetElementCount++){const retargetMiddle=(retargetLowerBound+retargetUpperBound)/2;if(clearance(retargetMiddle)>=0)retargetUpperBound=retargetMiddle;else retargetLowerBound=retargetMiddle;}angleRadians=retargetUpperBound;retargetOk=true;break;}}
   if(!retargetOk){angleRadians=retargetBest;retargetUnresolved++;}
   retargetMaxAngle=Math.max(retargetMaxAngle,angleRadians);
   const retargetQ=mul(mul(retargetRootR,rot(2,retargetSide*angleRadians)),retargetInv);
   for(const childrenItem of limbItem.children){retargetP.set(childrenItem.id,add(retargetPivot,mv(retargetQ,sub(retargetP.get(childrenItem.id),retargetPivot))));retargetR.set(childrenItem.id,mul(retargetQ,retargetR.get(childrenItem.id)));}
  }
  return {maxAngle:retargetMaxAngle,unresolved:retargetUnresolved};
 }};
}
export function retargetBVH(retargetBVHSource,skeletonRig,targetAvatar=null,{uprightReference:retargetBVHUprightReference=false}={}){
 if(!skeletonRig||!skeletonRig.ids?.length||!skeletonRig.nodes?.length)throw Error('MAN skeleton unavailable');
 const targetValue=skeletonRig.nodes.map(currentNode=>({...currentNode,p:sub(currentNode.p,skeletonRig.shift||[0,0,0])})),retargetBVHById=new Map(targetValue.map(targetItem=>[targetItem.id,targetItem]));
 const retargetBVHSourceNames=new Set(retargetBVHSource.nodes.map(currentNode=>normName(currentNode.name)));
 const retargetBVHSourceRoles=new Map();for(const currentNode of retargetBVHSource.nodes){let retargetBVHResult2=role(currentNode.name);const retargetBVHElementCount=normName(currentNode.name);if(retargetBVHElementCount==='leftshoulder'&&retargetBVHSourceNames.has('leftcollar'))retargetBVHResult2='larm';if(retargetBVHElementCount==='rightshoulder'&&retargetBVHSourceNames.has('rightcollar'))retargetBVHResult2='rarm';if(!retargetBVHSourceRoles.has(retargetBVHResult2)||['hips','hip','pelvis'].includes(normName(currentNode.name)))retargetBVHSourceRoles.set(retargetBVHResult2,currentNode);}
  
 const ancestor=(ancestorSample,ancestorIdentifier)=>{while(ancestorSample){if(ancestorSample.id===ancestorIdentifier)return true;ancestorSample=retargetBVHById.get(ancestorSample.parent);}return false;};
 const retargetBVHHipsCandidates=targetValue.filter(targetItem=>role(targetItem.name)==='hips');
 const retargetBVHTrunk=targetValue.filter(targetItem=>['spine','lthigh','rthigh'].includes(role(targetItem.name)));
 const retargetBVHHips=retargetBVHHipsCandidates.find(hipsCandidateItem=>retargetBVHTrunk.every(trunkItem=>ancestor(trunkItem,hipsCandidateItem.id)))||retargetBVHHipsCandidates.find(hipsCandidateItem=>['hips','hip','pelvis'].includes(normName(hipsCandidateItem.name)))||retargetBVHHipsCandidates[0];
  
  
  
 const spineRole=spineRoleResult=>/^spine\d*$/.test(spineRoleResult);
 const retargetBVHTargetSpines=targetValue.filter(targetItem=>spineRole(role(targetItem.name))).sort((retargetFirst,retargetSecond)=>retargetFirst.p[1]-retargetSecond.p[1]);
 const retargetBVHSourceSpines=[...retargetBVHSourceRoles.entries()].filter(([retargetResult])=>spineRole(retargetResult)).sort((retargetFirst,retargetSecond)=>retargetFirst[1].p[1]-retargetSecond[1].p[1]);
 const retargetBVHTrunkRoles=new Map(retargetBVHTargetSpines.map(targetSpineItem=>[targetSpineItem.id,'spineIntermediate']));
 if(retargetBVHSourceSpines.length===1){if(retargetBVHTargetSpines.length)retargetBVHTrunkRoles.set(retargetBVHTargetSpines.at(-1).id,retargetBVHSourceSpines[0][0]);}
 else if(retargetBVHSourceSpines.length<=retargetBVHTargetSpines.length){retargetBVHSourceSpines.forEach(([sourceSpineItem],sourceSpineIndex)=>retargetBVHTrunkRoles.set(retargetBVHTargetSpines[Math.round(sourceSpineIndex*(retargetBVHTargetSpines.length-1)/(retargetBVHSourceSpines.length-1))].id,sourceSpineItem));}
 else {retargetBVHTargetSpines.forEach((targetSpineItem,targetSpineIndex)=>retargetBVHTrunkRoles.set(targetSpineItem.id,retargetBVHSourceSpines[Math.round(targetSpineIndex*(retargetBVHSourceSpines.length-1)/Math.max(1,retargetBVHTargetSpines.length-1))][0]));}
  
  
 const retargetBVHFingerRoles=new Map();
 for(const retargetBVHSide of ['left','right'])for(const retargetBVHFinger of ['thumb','index','middle','ring','pinky']){
  const retargetBVHPrefix=retargetBVHSide+'hand'+retargetBVHFinger,retargetBVHMatch=new RegExp('^'+retargetBVHPrefix+'(\\d+|tip)$'),order=orderSample=>orderSample.endsWith('tip')?999:Number(orderSample.match(/\d+$/)?.[0]||0);
  const retargetBVHTargets=targetValue.filter(targetItem=>retargetBVHMatch.test(normName(targetItem.name))).sort((retargetFirst,retargetSecond)=>order(normName(retargetFirst.name))-order(normName(retargetSecond.name)));
  const retargetBVHSources=[...retargetBVHSourceRoles.entries()].filter(([retargetResult])=>retargetBVHMatch.test(retargetResult)).sort((retargetFirst,retargetSecond)=>order(retargetFirst[0])-order(retargetSecond[0]));
  if(retargetBVHTargets.length&&retargetBVHSources.length&&retargetBVHTargets.length>=retargetBVHSources.length){
   for(const targetItem of retargetBVHTargets)retargetBVHFingerRoles.set(targetItem.id,'fingerIntermediate');
   const retargetBVHDistal=retargetBVHTargets.slice(-retargetBVHSources.length);retargetBVHSources.forEach(([sourceItem],sourceIndex)=>retargetBVHFingerRoles.set(retargetBVHDistal[sourceIndex].id,sourceItem));
  }
 }
 const roleOf=roleOfSample=>retargetBVHFingerRoles.get(roleOfSample.id)||retargetBVHTrunkRoles.get(roleOfSample.id)||role(roleOfSample.name);
 const retargetBVHMap=new Map(),retargetBVHUsed=new Set();
 for(const targetItem of targetValue){const retargetBVHResult2=roleOf(targetItem);if(retargetBVHResult2==='hips'&&targetItem!==retargetBVHHips)continue;const retargetBVHSample=retargetBVHSourceRoles.get(retargetBVHResult2);if(retargetBVHSample&&!retargetBVHUsed.has(retargetBVHSample.id)){retargetBVHMap.set(targetItem.id,retargetBVHSample);retargetBVHUsed.add(retargetBVHSample.id);}}
 const retargetBVHRequired=['hips','lthigh','rthigh','lshin','rshin'];
 const retargetBVHMissing=retargetBVHRequired.filter(requiredItem=>!targetValue.some(targetItem=>role(targetItem.name)===requiredItem&&retargetBVHMap.has(targetItem.id)));
 if(retargetBVHMissing.length)throw Error('Unmatched required joints: '+retargetBVHMissing.join(', '));
 const tRole=tRoleResult=>targetValue.find(targetItem=>roleOf(targetItem)===tRoleResult&&retargetBVHMap.has(targetItem.id));
 const retargetBVHLower=tRole('lthigh'),retargetBVHResult=tRole('rthigh'),retargetBVHSl=retargetBVHMap.get(retargetBVHLower.id),retargetBVHSr=retargetBVHMap.get(retargetBVHResult.id);
 const retargetBVHTv=sub(retargetBVHLower.p,retargetBVHResult.p),retargetBVHSv=sub(retargetBVHSl.p,retargetBVHSr.p);retargetBVHTv[1]=retargetBVHSv[1]=0;
 if(len(retargetBVHTv)<1e-8||len(retargetBVHSv)<1e-8)throw Error('Cannot align left/right hips');
 const retargetBVHC=rot(1,Math.atan2(retargetBVHTv[0],retargetBVHTv[2])-Math.atan2(retargetBVHSv[0],retargetBVHSv[2])),retargetBVHCt=tr(retargetBVHC);
 const isDesc=(isDescSample,isDescIdentifier,isDescTable)=>{let sampleParent=isDescSample.parent;while(isDescTable.has(sampleParent)){if(sampleParent===isDescIdentifier)return true;sampleParent=isDescTable.get(sampleParent).parent;}return false};
 const retargetBVHSmap=new Map(retargetBVHSource.nodes.map(currentNode=>[currentNode.id,currentNode])),retargetBVHA=new Map();
 for(const targetItem of targetValue){
  const retargetBVHSample=retargetBVHMap.get(targetItem.id);if(!retargetBVHSample)continue;
   
   
  if(targetItem===retargetBVHHips||/^(spine\d*|neck\d*|head|[lr]shoulder)$/.test(roleOf(targetItem))){retargetBVHA.set(targetItem.id,I());continue;}
  if(/^[lr]hand$/.test(roleOf(targetItem))){
   const retargetBVHSide=roleOf(targetItem)[0]==='l'?'left':'right',joint=jointFace=>targetValue.find(targetItem2=>roleOf(targetItem2)===retargetBVHSide+'hand'+jointFace+'1'),retargetBVHMiddle=joint('middle'),retargetBVHIndex=joint('index'),retargetBVHPinky=joint('pinky');
   if(retargetBVHMiddle&&retargetBVHIndex&&retargetBVHPinky&&retargetBVHMap.has(retargetBVHMiddle.id)&&retargetBVHMap.has(retargetBVHIndex.id)&&retargetBVHMap.has(retargetBVHPinky.id)){
    const basis=(basisLong,basisAcross)=>{if(len(basisLong)<1e-8)return null;const basisCoordY=unit(basisLong),basisLateral=sub(basisAcross,scale(basisCoordY,dot(basisAcross,basisCoordY)));if(len(basisLateral)<1e-8)return null;const basisCoordX=unit(basisLateral),basisCoordZ=cross(basisCoordX,basisCoordY);return [0,1,2].flatMap(retargetComponentIndex=>[basisCoordX[retargetComponentIndex],basisCoordY[retargetComponentIndex],basisCoordZ[retargetComponentIndex]]);};
    const retargetBVHT=basis(sub(retargetBVHMiddle.p,targetItem.p),sub(retargetBVHIndex.p,retargetBVHPinky.p));
    const retargetBVHS=basis(mv(retargetBVHC,sub(retargetBVHMap.get(retargetBVHMiddle.id).p,retargetBVHSample.p)),mv(retargetBVHC,sub(retargetBVHMap.get(retargetBVHIndex.id).p,retargetBVHMap.get(retargetBVHPinky.id).p)));
    if(retargetBVHT&&retargetBVHS){retargetBVHA.set(targetItem.id,mul(retargetBVHS,tr(retargetBVHT)));continue;}
   }
  }
  let retargetBVHNext=null,distanceValue=Infinity;
  for(const targetItem2 of targetValue){const retargetBVHSc=retargetBVHMap.get(targetItem2.id);if(!retargetBVHSc||!isDesc(targetItem2,targetItem.id,retargetBVHById)||!isDesc(retargetBVHSc,retargetBVHSample.id,retargetBVHSmap))continue;
   const retargetBVHDifference=len(sub(targetItem2.p,targetItem.p));if(retargetBVHDifference>1e-8&&retargetBVHDifference<distanceValue&&len(sub(retargetBVHSc.p,retargetBVHSample.p))>1e-8){retargetBVHNext=targetItem2;distanceValue=retargetBVHDifference;}}
   
   
  const retargetBVHRoleName=roleOf(targetItem);
  const retargetBVHTerminal=/^[lr]hand$/.test(retargetBVHRoleName)?targetValue.find(targetItem2=>isDesc(targetItem2,targetItem.id,retargetBVHById)&&/handmiddle_tip$/i.test(targetItem2.name)): /^[lr]foot$/.test(retargetBVHRoleName)?targetValue.find(targetItem2=>isDesc(targetItem2,targetItem.id,retargetBVHById)&&/toe.?tip$/i.test(targetItem2.name)):null;
  if(retargetBVHSample.end&&retargetBVHTerminal)retargetBVHA.set(targetItem.id,align(sub(retargetBVHTerminal.p,targetItem.p),mv(retargetBVHC,retargetBVHSample.end)));
  else if(retargetBVHNext)retargetBVHA.set(targetItem.id,align(sub(retargetBVHNext.p,targetItem.p),mv(retargetBVHC,sub(retargetBVHMap.get(retargetBVHNext.id).p,retargetBVHSample.p))));
  else {let sampleParent=targetItem.parent;while(retargetBVHById.has(sampleParent)&&!retargetBVHA.has(sampleParent))sampleParent=retargetBVHById.get(sampleParent).parent;retargetBVHA.set(targetItem.id,retargetBVHA.get(sampleParent)||I());}
 }
 const legLen=(legLenFirst,legLenSecond)=>len(sub(legLenFirst.p,legLenSecond.p)),retargetBVHTl=(legLen(retargetBVHLower,tRole('lshin'))+legLen(retargetBVHResult,tRole('rshin')))/2,retargetBVHBl=(legLen(retargetBVHSl,retargetBVHMap.get(tRole('lshin').id))+legLen(retargetBVHSr,retargetBVHMap.get(tRole('rshin').id)))/2;
 if(!(retargetBVHTl>1e-8&&retargetBVHBl>1e-8))throw Error('Invalid thigh length');
 const retargetBVHRatio=retargetBVHTl/retargetBVHBl,retargetBVHNb=skeletonRig.ids.length*12,retargetBVHHz=60,frameSeconds=1/retargetBVHHz,frameData=Math.max(1,Math.round(retargetBVHSource.frames*retargetBVHSource.frameTime*retargetBVHHz)),introFrameCount=24;
 if((frameData+introFrameCount)*retargetBVHNb>16000000)throw Error('Retargeted clip too large');
  
 const retargetBVHRaw=Array.from({length:retargetBVHSource.frames},(retargetUnused,retargetFace)=>retargetBVHSource.nodes.map(currentNode=>{
  let retargetR=I(),retargetPoint=currentNode.offset.slice();
   
  for(let channelIndex=0;channelIndex<currentNode.channels.length;channelIndex++){const channelEntry=currentNode.channels[channelIndex],retargetAxis='xyz'.indexOf(channelEntry[0]),valueEntry=retargetBVHSource.values[retargetFace*retargetBVHSource.channels+currentNode.start+channelIndex];if(channelEntry.endsWith('rotation'))retargetR=mul(retargetR,rot(retargetAxis,valueEntry*Math.PI/180));else retargetPoint=add(retargetPoint,mv(retargetR,scale([retargetAxis===0?1:0,retargetAxis===1?1:0,retargetAxis===2?1:0],valueEntry)));}
  return {q:quat(retargetR),p:retargetPoint};
 }));
  
  
  
 const retargetBVHAxialReference=new Map();
 if(retargetBVHUprightReference){
  const retargetBVHAxial=[...new Set([...retargetBVHMap.values()].filter(retargetSample=>/^(hips|spine\d*|neck\d*|head)$/.test(role(retargetSample.name))).map(candidateItem=>candidateItem.id))];
  const retargetBVHSums=new Map(retargetBVHAxial.map(axialItem=>[axialItem,[0,0,0,0]])),retargetBVHFirst=new Map();
  for(let frameIndex=0;frameIndex<retargetBVHSource.frames;frameIndex++){
   const retargetBVHWorld=[];for(const currentNode of retargetBVHSource.nodes){const retargetBVHR=mat(retargetBVHRaw[frameIndex][currentNode.id].q);retargetBVHWorld[currentNode.id]=currentNode.parent<0?retargetBVHR:mul(retargetBVHWorld[currentNode.parent],retargetBVHR);}
   for(const axialItem of retargetBVHAxial){let retargetBVHSample=quat(retargetBVHWorld[axialItem]);if(!retargetBVHFirst.has(axialItem))retargetBVHFirst.set(axialItem,retargetBVHSample);if(dot(retargetBVHSample,retargetBVHFirst.get(axialItem))<0)retargetBVHSample=scale(retargetBVHSample,-1);retargetBVHSums.set(axialItem,add(retargetBVHSums.get(axialItem),retargetBVHSample));}
  }
  for(const [sumItem,sumItem2]of retargetBVHSums)retargetBVHAxialReference.set(sumItem,tr(mat(unit(sumItem2))));
 }
  
  
  
  
 const retargetBVHCorrectedSourceR=[];
 const sourceRotation=sourceRotationIdentifier=>retargetBVHCorrectedSourceR[sourceRotationIdentifier];
 const retargetBVHGuard=walkGuard(targetValue,retargetBVHById,roleOf,isDesc,targetAvatar);
 let retargetBVHMaxArmCorrection=0,retargetBVHUnresolvedContacts=0;
 const retargetBVHData=new Float32Array(frameData*retargetBVHNb),retargetBVHIntro=new Float32Array(introFrameCount*retargetBVHNb),retargetBVHSrcRoot=retargetBVHMap.get(retargetBVHHips.id),retargetBVHSourceR=[],retargetBVHSourceP=[],retargetBVHDesired=new Map(),retargetBVHDestR=new Map(),retargetBVHDestP=new Map();let retargetBVHInitialY;
 function bake(bakeTick,bakeAmount,outputBuffer,bakeAt){
  const bakeFace=(bakeTick%frameData)*retargetBVHSource.frames/frameData,bakeIndex=Math.floor(bakeFace),bakeInnerIndex=(bakeIndex+1)%retargetBVHSource.frames,bakeComponentU=bakeFace-bakeIndex;
  for(const currentNode of retargetBVHSource.nodes){
   const rawEntry=retargetBVHRaw[bakeIndex][currentNode.id],rawEntry2=retargetBVHRaw[bakeInnerIndex][currentNode.id],bakeR=mat(slerp(rawEntry.q,rawEntry2.q,bakeComponentU)),bakePoint=add(scale(rawEntry.p,1-bakeComponentU),scale(rawEntry2.p,bakeComponentU));
   retargetBVHSourceR[currentNode.id]=currentNode.parent<0?bakeR:mul(retargetBVHSourceR[currentNode.parent],bakeR);retargetBVHSourceP[currentNode.id]=currentNode.parent<0?bakePoint:add(retargetBVHSourceP[currentNode.parent],mv(retargetBVHSourceR[currentNode.parent],bakePoint));
   retargetBVHCorrectedSourceR[currentNode.id]=retargetBVHAxialReference.has(currentNode.id)?mul(retargetBVHSourceR[currentNode.id],retargetBVHAxialReference.get(currentNode.id)):
    currentNode.parent<0?retargetBVHSourceR[currentNode.id]:mul(mul(retargetBVHCorrectedSourceR[currentNode.parent],tr(retargetBVHSourceR[currentNode.parent])),retargetBVHSourceR[currentNode.id]);
  }
  const sourcePEntry=retargetBVHSourceP[retargetBVHSrcRoot.id][1];if(retargetBVHInitialY===undefined)retargetBVHInitialY=sourcePEntry;
  for(const targetItem of targetValue){
   const bakeParent=retargetBVHById.get(targetItem.parent),bakePr=retargetBVHDestR.get(targetItem.parent)||I(),bakeDr=retargetBVHDesired.get(targetItem.parent)||I(),bakePp=retargetBVHDestP.get(targetItem.parent),bakeSample=retargetBVHMap.get(targetItem.id);
   let bakeGoal=bakeSample?mul(mul(mul(retargetBVHC,sourceRotation(bakeSample.id)),retargetBVHCt),retargetBVHA.get(targetItem.id)):bakeDr;
    
    
   if(!bakeSample&&spineRole(role(targetItem.name))){
    const bakeAnchors=retargetBVHTargetSpines.filter(targetSpineItem=>retargetBVHMap.has(targetSpineItem.id)),last=bakeAnchors.findLast(retargetVertex=>retargetVertex.p[1]<targetItem.p[1]),bakeHigh=bakeAnchors.find(anchorItem=>anchorItem.p[1]>targetItem.p[1]);
    if(last&&bakeHigh&&retargetBVHDesired.has(last.id)){
     const bakeComponentU2=(targetItem.p[1]-last.p[1])/(bakeHigh.p[1]-last.p[1]);
     const bakeHighR=mul(mul(mul(retargetBVHC,sourceRotation(retargetBVHMap.get(bakeHigh.id).id)),retargetBVHCt),retargetBVHA.get(bakeHigh.id));
     bakeGoal=mat(slerp(quat(retargetBVHDesired.get(last.id)),quat(bakeHighR),bakeComponentU2));
    }
   }
   retargetBVHDesired.set(targetItem.id,bakeGoal);
    
   const bakeR=bakeAmount===1?bakeGoal:mul(bakePr,mat(slerp([1,0,0,0],quat(mul(tr(bakeDr),bakeGoal)),bakeAmount)));
   let bakePoint=bakeParent?add(bakePp,mv(bakePr,sub(targetItem.p,bakeParent.p))):targetItem.p.slice();
   if(targetItem===retargetBVHHips)bakePoint[1]+=(sourcePEntry-retargetBVHInitialY)*retargetBVHRatio*bakeAmount;
   retargetBVHDestR.set(targetItem.id,bakeR);retargetBVHDestP.set(targetItem.id,bakePoint);
  }
   
  if(bakeAmount>0){const bakeReport=retargetBVHGuard.apply(retargetBVHDestP,retargetBVHDestR,retargetBVHHips);retargetBVHMaxArmCorrection=Math.max(retargetBVHMaxArmCorrection,bakeReport.maxAngle);retargetBVHUnresolvedContacts+=bakeReport.unresolved;}
  for(let identifierIndex=0;identifierIndex<skeletonRig.ids.length;identifierIndex++){const bakeSample=retargetBVHById.get(skeletonRig.ids[identifierIndex]);if(!bakeSample)throw Error('Missing MAN skin joint');const bakeR=retargetBVHDestR.get(bakeSample.id),bakeSecond=sub(retargetBVHDestP.get(bakeSample.id),mv(bakeR,bakeSample.p));for(let bakeComponentIndex=0;bakeComponentIndex<3;bakeComponentIndex++)outputBuffer.set([bakeR[bakeComponentIndex*3],bakeR[bakeComponentIndex*3+1],bakeR[bakeComponentIndex*3+2],bakeSecond[bakeComponentIndex]],bakeAt*retargetBVHNb+identifierIndex*12+bakeComponentIndex*4);}
 }
 for(let frameIndex=0;frameIndex<frameData;frameIndex++)bake(frameIndex,1,retargetBVHData,frameIndex);
 for(let introFrameIndex=0;introFrameIndex<introFrameCount;introFrameIndex++)bake(introFrameIndex,introFrameIndex/introFrameCount,retargetBVHIntro,introFrameIndex);
 if(retargetBVHData.some(dataItem=>!Number.isFinite(dataItem))||retargetBVHIntro.some(introItem=>!Number.isFinite(introItem)))throw Error('Nonfinite retargeted transform');
 return {data:retargetBVHData,intro:retargetBVHIntro,introFrames:introFrameCount,frames:frameData,frameTime:frameSeconds,maxArmCorrection:retargetBVHMaxArmCorrection*180/Math.PI,unresolvedContacts:retargetBVHUnresolvedContacts,sourceFrames:retargetBVHSource.frames,sourceFrameTime:retargetBVHSource.frameTime,uprightReference:retargetBVHUprightReference,matches:[...retargetBVHMap].map(([retargetIdentifier,retargetSample])=>retargetSample.name+' = '+retargetBVHById.get(retargetIdentifier).name),unmapped:targetValue.filter(targetItem=>!retargetBVHMap.has(targetItem.id)).map(candidateItem=>candidateItem.name)};
}
