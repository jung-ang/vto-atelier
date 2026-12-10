



export const HARD_WEIGHT=0.9999899864196777;
export const MAX_PINCH_MOVE=.005;
const EPS=1e-5;
const sub=(subFirst,subSecond)=>subFirst.map((firstComponent,firstIndex)=>firstComponent-subSecond[firstIndex]),dot=(dotFirst,dotSecond)=>dotFirst.reduce((selectionSample,selectionVertex,selectionIndex)=>selectionSample+selectionVertex*dotSecond[selectionIndex],0);
const cross=(crossFirst,crossSecond)=>[crossFirst[1]*crossSecond[2]-crossFirst[2]*crossSecond[1],crossFirst[2]*crossSecond[0]-crossFirst[0]*crossSecond[2],crossFirst[0]*crossSecond[1]-crossFirst[1]*crossSecond[0]];
const norm=normFirst=>Math.hypot(...normFirst),unit=unitFirst=>{const unitElementCount=norm(unitFirst);return unitFirst.map(firstComponent=>firstComponent/unitElementCount);};
const xyz=(xyzPoint,xyzIndex)=>[xyzPoint[4*xyzIndex],xyzPoint[4*xyzIndex+1],xyzPoint[4*xyzIndex+2]];
export function falloff(falloffDistance,searchRadius,falloffFirst=1){
 if(searchRadius<EPS)return falloffDistance===0?1:0;
 const falloffSample=Math.abs(falloffDistance/searchRadius);
 return falloffSample<1?Math.exp(falloffFirst-falloffFirst/(1-falloffSample*falloffSample)):0;
}
export function cameraBasis(sceneCamera){
 const {yaw:cameraBasisCoordY,pitch:cameraBasisPoint,distance:cameraBasisDifference,target:cameraBasisFraction}=sceneCamera;
 const cameraBasisBack=[Math.sin(cameraBasisCoordY)*Math.cos(cameraBasisPoint),Math.sin(cameraBasisPoint),Math.cos(cameraBasisCoordY)*Math.cos(cameraBasisPoint)];
 const cameraBasisRight=[Math.cos(cameraBasisCoordY),0,-Math.sin(cameraBasisCoordY)],cameraBasisUp=cross(cameraBasisBack,cameraBasisRight);
 return {back:cameraBasisBack,right:cameraBasisRight,up:cameraBasisUp,eye:cameraBasisFraction.map((fractionItem,fractionIndex)=>fractionItem+cameraBasisDifference*cameraBasisBack[fractionIndex])};
}
export function screenRay(sceneCamera,screenRayRect,screenRayCoordX,screenRayCoordY){
 const screenRaySecond=cameraBasis(sceneCamera),screenRayHeight=Math.max(screenRayRect.height,1),screenRayWeight=Math.max(screenRayRect.width,1),screenRayFace=Math.tan(25*Math.PI/180);
 const screenRayComponentU=(2*(screenRayCoordX-screenRayRect.left)/screenRayWeight-1)*screenRayFace*screenRayWeight/screenRayHeight,screenRayVertex=(1-2*(screenRayCoordY-screenRayRect.top)/screenRayHeight)*screenRayFace;
 return {origin:screenRaySecond.eye,dir:unit(screenRaySecond.back.map((backItem,backIndex)=>-backItem+screenRayComponentU*screenRaySecond.right[backIndex]+screenRayVertex*screenRaySecond.up[backIndex]))};
}
function triangleHit(triangleHitRay,triangleHitFirst,triangleHitSecond,triangleHitComponent){
 const triangleHitE1=sub(triangleHitSecond,triangleHitFirst),triangleHitE2=sub(triangleHitComponent,triangleHitFirst),triangleHitPoint=cross(triangleHitRay.dir,triangleHitE2),determinant=dot(triangleHitE1,triangleHitPoint);
 if(Math.abs(determinant)<1e-12)return Infinity;
 const triangleHitFraction=sub(triangleHitRay.origin,triangleHitFirst),triangleHitComponentU=dot(triangleHitFraction,triangleHitPoint)/determinant;if(triangleHitComponentU<0||triangleHitComponentU>1)return Infinity;
 const triangleHitSample=cross(triangleHitFraction,triangleHitE1),triangleHitVertex=dot(triangleHitRay.dir,triangleHitSample)/determinant;if(triangleHitVertex<0||triangleHitComponentU+triangleHitVertex>1)return Infinity;
 const triangleHitDifference=dot(triangleHitE2,triangleHitSample)/determinant;return triangleHitDifference>=.01&&triangleHitDifference<=120?triangleHitDifference:Infinity;
}
export function pickCloth(pickClothPoint,elementIndices,meshGroups,pickClothRay){
 let pickClothBest=Infinity,pickClothTriangle=null;
 for(let indexIndex=0;indexIndex+2<elementIndices.length;indexIndex+=3){
  const pickClothIdentifiers=[elementIndices[indexIndex],elementIndices[indexIndex+1],elementIndices[indexIndex+2]];
  const pickClothFraction=triangleHit(pickClothRay,...pickClothIdentifiers.map(elementId=>xyz(pickClothPoint,elementId)));
  if(pickClothFraction<pickClothBest){pickClothBest=pickClothFraction;pickClothTriangle=pickClothIdentifiers;}
 }
 if(!pickClothTriangle)return null;
 const pickClothHit=pickClothRay.origin.map((originItem,originIndex)=>originItem+pickClothBest*pickClothRay.dir[originIndex]);
 const sortEntry=pickClothTriangle.filter(triangleItem=>pickClothPoint[4*triangleItem+3]>0).sort((selectionFirst,selectionSecond)=>norm(sub(xyz(pickClothPoint,selectionFirst),pickClothHit))-norm(sub(xyz(pickClothPoint,selectionSecond),pickClothHit)))[0];
 if(sortEntry===undefined)return null;
 const pickClothGroup=meshGroups.find(currentGroup=>sortEntry>=currentGroup.start&&sortEntry<currentGroup.start+currentGroup.count);if(!pickClothGroup)return null;
 return {seed:sortEntry,group:pickClothGroup,hit:pickClothHit,distance:pickClothBest};
}
export function buildSurfaceGraph(meshData){
 const surfaceGraphNeighbors=Array.from({length:meshData.p.length/4},()=>new Set());
 function connect(connectFirst,connectSecond){if(connectFirst===connectSecond)return;if(!Number.isInteger(connectFirst)||!Number.isInteger(connectSecond)||!surfaceGraphNeighbors[connectFirst]||!surfaceGraphNeighbors[connectSecond])throw Error('Invalid pinching topology');surfaceGraphNeighbors[connectFirst].add(connectSecond);surfaceGraphNeighbors[connectSecond].add(connectFirst);}
 for(let indexOffset=0;indexOffset+2<meshData.idx.length;indexOffset+=3){const indexedValue=meshData.idx[indexOffset],indexedValue2=meshData.idx[indexOffset+1],indexedValue3=meshData.idx[indexOffset+2];connect(indexedValue,indexedValue2);connect(indexedValue2,indexedValue3);connect(indexedValue3,indexedValue);}


 for(const [surfaceGraphFirst,surfaceGraphSecond,,surfaceGraphKind] of meshData.edges||[])if(surfaceGraphKind===4)connect(surfaceGraphFirst,surfaceGraphSecond);
 return surfaceGraphNeighbors.map(neighborItem=>Array.from(neighborItem));
}
export function buildSelection(selectionPoint,selectionSeed,selectionGroup,searchRadius=.1,selectionFirst=1,selectionNeighbors){
 if(!(searchRadius>=0&&Number.isFinite(searchRadius)&&selectionFirst>0&&Number.isFinite(selectionFirst)))throw Error('Invalid pinching falloff');
 if(!selectionNeighbors||selectionNeighbors.length!==selectionPoint.length/4)throw Error('Missing pinching surface topology');
 const endOffset=selectionGroup.start+selectionGroup.count;
 if(!Number.isInteger(selectionSeed)||selectionSeed<selectionGroup.start||selectionSeed>=endOffset)throw Error('Invalid pinching seed');
 const selectionIdentifiers=[],blendWeights=[],selectionTargets=[];
 if(!(selectionPoint[4*selectionSeed+3]>0))return {ids:selectionIdentifiers,weights:blendWeights,targets:selectionTargets};


 const selectionDistances=new Float64Array(selectionGroup.count).fill(Infinity),selectionHeap=[];
 function push(pushIdentifier,pushDifference){let heapLength=selectionHeap.length;selectionHeap.push([pushIdentifier,pushDifference]);while(heapLength){const pushParent=(heapLength-1)>>1;if(selectionHeap[pushParent][1]<=pushDifference)break;selectionHeap[heapLength]=selectionHeap[pushParent];heapLength=pushParent;}selectionHeap[heapLength]=[pushIdentifier,pushDifference];}
 function pop(){const heapEntry=selectionHeap[0],popLast=selectionHeap.pop();if(selectionHeap.length){let popAt=0;while(popAt*2+1<selectionHeap.length){let popChild=popAt*2+1;if(popChild+1<selectionHeap.length&&selectionHeap[popChild+1][1]<selectionHeap[popChild][1])popChild++;if(selectionHeap[popChild][1]>=popLast[1])break;selectionHeap[popAt]=selectionHeap[popChild];popAt=popChild;}selectionHeap[popAt]=popLast;}return heapEntry;}
 selectionDistances[selectionSeed-selectionGroup.start]=0;push(selectionSeed,0);
 while(selectionHeap.length){
  const [selectionIndex,selectionDifference]=pop();if(selectionDifference!==selectionDistances[selectionIndex-selectionGroup.start])continue;
  const targetValue=xyz(selectionPoint,selectionIndex),selectionWeight=searchRadius<EPS?(selectionIndex===selectionSeed?1:0):falloff(selectionDifference,searchRadius,selectionFirst);
  if(selectionPoint[4*selectionIndex+3]>0&&selectionWeight>EPS){selectionIdentifiers.push(selectionIndex);blendWeights.push(selectionWeight);selectionTargets.push(...targetValue);}
  if(searchRadius<EPS)continue;
  for(const neighborItem of selectionNeighbors[selectionIndex]){
   if(neighborItem<selectionGroup.start||neighborItem>=endOffset)continue;
   const selectionNext=selectionDifference+norm(sub(xyz(selectionPoint,neighborItem),targetValue));
   if(selectionNext<searchRadius&&selectionNext<selectionDistances[neighborItem-selectionGroup.start]){selectionDistances[neighborItem-selectionGroup.start]=selectionNext;push(neighborItem,selectionNext);}
  }
 }
 return {ids:selectionIdentifiers,weights:blendWeights,targets:selectionTargets};
}
export function limitPinchMove(limitPinchMoveDelta){
 const spanLength=norm(limitPinchMoveDelta);return spanLength>MAX_PINCH_MOVE?limitPinchMoveDelta.map(deltaItem=>deltaItem*MAX_PINCH_MOVE/spanLength):limitPinchMoveDelta.slice();
}
export function screenMove(sceneCamera,screenMoveRect,deltaX,deltaY,screenMoveDistance){
 const screenMoveSecond=cameraBasis(sceneCamera),scaleFactor=2*Math.tan(25*Math.PI/180)*screenMoveDistance/Math.max(screenMoveRect.height,1);
 return screenMoveSecond.right.map((rightItem,rightIndex)=>(rightItem*deltaX-screenMoveSecond.up[rightIndex]*deltaY)*scaleFactor);
}
export function bindPinching(bindPinchingCanvas,{camera:sceneCamera,getCamera:readCamera=()=>sceneCamera,getScene:bindPinchingGetScene,canPick:bindPinchingCanPick,readPositions:bindPinchingReadPositions,radius:searchRadius,falloffA:bindPinchingFalloffA,onStatus=()=>{},onPickTiming=()=>{}}){
 const bindPinchingListeners=new AbortController(),bindPinchingSurfaces=new WeakMap();let bindPinchingDrag=null;
 const configOptions={signal:bindPinchingListeners.signal};
 function finish(){
  const finishDifference=bindPinchingDrag;bindPinchingDrag=null;
  if(finishDifference){finishDifference.scene.state.clear();if(bindPinchingCanvas.hasPointerCapture(finishDifference.id))bindPinchingCanvas.releasePointerCapture(finishDifference.id);bindPinchingCanvas.style.cursor='';}
  onStatus('');
 }
 async function press(pressEntry){
  if(pressEntry.button!==0||pressEntry.buttons!==1||bindPinchingDrag||!bindPinchingCanPick())return;
  const currentScene=bindPinchingGetScene();if(!currentScene||!currentScene.mesh.idx.length)return;
  pressEntry.preventDefault();const boundingClientRect=bindPinchingCanvas.getBoundingClientRect(),pressCam=structuredClone(readCamera());
  const pressDifference={scene:currentScene,id:pressEntry.pointerId,rect:boundingClientRect,cam:pressCam,x:pressEntry.clientX,y:pressEntry.clientY,dx:0,dy:0,hit:null};bindPinchingDrag=pressDifference;
  bindPinchingCanvas.setPointerCapture(pressEntry.pointerId);bindPinchingCanvas.style.cursor='grabbing';onStatus('정점 선택 중');
  const startOffset=performance.now();
  try{
   const vertexPositions=await bindPinchingReadPositions(currentScene);
   if(bindPinchingDrag!==pressDifference)return;
   if(bindPinchingGetScene()?.state!==currentScene.state||!bindPinchingCanPick()){finish();return;}
   const pressHit=pickCloth(vertexPositions,currentScene.mesh.idx,currentScene.mesh.groups,screenRay(pressCam,boundingClientRect,pressDifference.x,pressDifference.y));
   if(!pressHit){finish();return;}
   if(!bindPinchingSurfaces.has(currentScene.mesh))bindPinchingSurfaces.set(currentScene.mesh,buildSurfaceGraph(currentScene.mesh));
   const currentSelection=buildSelection(vertexPositions,pressHit.seed,pressHit.group,searchRadius(),bindPinchingFalloffA(),bindPinchingSurfaces.get(currentScene.mesh));
   currentScene.state.setSelection(currentSelection);pressDifference.hit=pressHit;pressHit.distance=-dot(sub(pressHit.hit,cameraBasis(pressCam).eye),cameraBasis(pressCam).back);pressDifference.x+=pressDifference.dx;pressDifference.y+=pressDifference.dy;
   currentScene.state.addMove(screenMove(pressCam,boundingClientRect,pressDifference.dx,pressDifference.dy,pressHit.distance));pressDifference.dx=0;pressDifference.dy=0;
   onStatus('선택 '+currentScene.state.size+' 정점');
  }catch(caughtFailure){if(bindPinchingDrag===pressDifference){finish();onStatus('Pinching: '+caughtFailure.message);}}
  finally{onPickTiming(performance.now()-startOffset);}
 }
 function move(moveEntry){
  const moveDifference=bindPinchingDrag;if(!moveDifference||moveEntry.pointerId!==moveDifference.id)return;
  if(!(moveEntry.buttons&1)||!bindPinchingCanPick()){finish();return;}
  moveEntry.preventDefault();
  if(!moveDifference.hit){moveDifference.dx=moveEntry.clientX-moveDifference.x;moveDifference.dy=moveEntry.clientY-moveDifference.y;return;}
  moveDifference.scene.state.addMove(screenMove(moveDifference.cam,moveDifference.rect,moveEntry.clientX-moveDifference.x,moveEntry.clientY-moveDifference.y,moveDifference.hit.distance));
  moveDifference.x=moveEntry.clientX;moveDifference.y=moveEntry.clientY;
 }
 function release(releaseEntry){if(bindPinchingDrag&&releaseEntry.pointerId===bindPinchingDrag.id&&(releaseEntry.type!=='pointerup'||!(releaseEntry.buttons&1)))finish();}
 bindPinchingCanvas.addEventListener('pointerdown',press,configOptions);bindPinchingCanvas.addEventListener('pointermove',move,configOptions);
 for(const entryName of ['pointerup','pointercancel','lostpointercapture'])bindPinchingCanvas.addEventListener(entryName,release,configOptions);
 window.addEventListener('blur',finish,configOptions);
 return {cancel:finish,dispose(){finish();bindPinchingListeners.abort();},get selecting(){return !!bindPinchingDrag&&!bindPinchingDrag.hit;}};
}
