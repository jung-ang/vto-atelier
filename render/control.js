import {CAMERA_VERTICAL_FOV} from './camera-matrix.js';

const clamp=(clampVertex,clampLowerBound,clampUpperBound)=>Math.max(clampLowerBound,Math.min(clampUpperBound,clampVertex));

let activeCamera=null,turntable=null,upperMeshSource=null,upperViewCanvas=null,upperFrame=null,framedUpper=null;
export function setPresentationTurntable(value){turntable=value;}
export function getActiveCamera(){return activeCamera;}
export function setStudioUpperMeshSource(source){upperMeshSource=source;}
export function setStudioUpperView(canvas){
  if(upperViewCanvas===canvas)return;
  upperViewCanvas=canvas;
  framedUpper=upperFrame=null;
}
export function hasStudioUpperBounds(){return !!upperMeshSource?.();}
const roomDistance=2.55;
const fixedView={yaw:0,pitch:.09,distance:roomDistance,target:[0,roomDistance*.35,0]};
const fixedStudio=()=>document.body.dataset.ui==='studio';

const upperTanY=Math.tan(CAMERA_VERTICAL_FOV*.5)*.90;

export function measureUpperFrame(positions,{start,count}){
  let radius=0,bottom=Infinity,top=-Infinity;
  for(let vertex=start;vertex<start+count;vertex++){
    const x=positions[4*vertex],y=positions[4*vertex+1],z=positions[4*vertex+2];
    if(!Number.isFinite(x+y+z))continue;
    const reach=Math.hypot(x,z);
    radius=Math.max(radius,reach);
    bottom=Math.min(bottom,y-reach*upperTanY);
    top=Math.max(top,y+reach*upperTanY);
  }
  return Number.isFinite(top)?{radius,bottom,top}:null;
}

export function fitUpperView({radius,bottom,top},width,height,actorYaw=0){
  const tanX=upperTanY*Math.max(width/Math.max(height,1),.01);
  const distance=Math.max(.35,radius*Math.hypot(1,1/tanX),(top-bottom)/(2*upperTanY));
  return {yaw:0,pitch:0,distance,target:[0,(top+bottom)*.5,0],actorYaw};
}

export function createCamera(){
  activeCamera={yaw:.6,pitch:.16,distance:1.85,target:[0,1.15,0],actorYaw:0};
  return activeCamera;
}
export function presentationView(sceneCamera){
  if(!fixedStudio())return {...sceneCamera,actorYaw:0};
  if(upperViewCanvas){
    const source=upperMeshSource?.();
    if(source&&framedUpper!==source.group){
      upperFrame=measureUpperFrame(source.positions,source.group);
      framedUpper=source.group;
    }
    if(source&&upperFrame)return fitUpperView(upperFrame,upperViewCanvas.clientWidth,upperViewCanvas.clientHeight,sceneCamera.actorYaw);
  }
  return {...fixedView,target:[...fixedView.target],actorYaw:sceneCamera.actorYaw};
}
 
export function actorRenderView(actorRenderViewView){
  const actorRenderViewYaw=actorRenderViewView.actorYaw||0,actorRenderViewComponent=Math.cos(actorRenderViewYaw),actorRenderViewSample=Math.sin(actorRenderViewYaw),[viewTarget,viewTarget2,viewTarget3]=actorRenderViewView.target;
  return {...actorRenderViewView,yaw:actorRenderViewView.yaw-actorRenderViewYaw,target:[viewTarget*actorRenderViewComponent-viewTarget3*actorRenderViewSample,viewTarget2,viewTarget*actorRenderViewSample+viewTarget3*actorRenderViewComponent]};
}
export function resetActorView(resetActorViewCanvas){
  if(!activeCamera)return;
  if(turntable){turntable.front();return;}
  activeCamera.actorYaw=0;
  resetActorViewCanvas.dispatchEvent(new Event('vto:presentation-change'));
  resetActorViewCanvas.focus({preventScroll:true});
}

export function orbit(sceneCamera,deltaX,deltaY2){
  sceneCamera.yaw-=deltaX*.008;
  sceneCamera.pitch=clamp(sceneCamera.pitch+deltaY2*.008,-1.35,1.35);
}

export function pan(sceneCamera,deltaX,deltaY2){
  const cameraYaw=sceneCamera.yaw,cameraPitch=sceneCamera.pitch;
  const panRight=[Math.cos(cameraYaw),0,-Math.sin(cameraYaw)];
  const panUp=[-Math.sin(cameraYaw)*Math.sin(cameraPitch),Math.cos(cameraPitch),-Math.cos(cameraYaw)*Math.sin(cameraPitch)];
  for(let panIndex=0;panIndex<3;panIndex++)sceneCamera.target[panIndex]+=(-panRight[panIndex]*deltaX+panUp[panIndex]*deltaY2)*.001*sceneCamera.distance;
}

export function zoom(sceneCamera,zoomDeltaY){
  if(zoomDeltaY===0)return;
  sceneCamera.distance=clamp(sceneCamera.distance*(zoomDeltaY<0?.88:1.14),.18,30);
}

export function bindControls(bindControlsCanvas,sceneCamera){
  let bindControlsDrag=null;
  bindControlsCanvas.addEventListener('contextmenu',controlEntry=>controlEntry.preventDefault());
  bindControlsCanvas.addEventListener('auxclick',controlEntry=>{if(controlEntry.button===1)controlEntry.preventDefault();});
  bindControlsCanvas.addEventListener('pointerdown',controlEntry=>{
    if(bindControlsDrag||!(controlEntry.button===2||controlEntry.button===1))return;
    controlEntry.preventDefault();
    if(fixedStudio()&&controlEntry.button!==2)return;
    const controlMode=fixedStudio()?'actor':controlEntry.button===2?'orbit':'pan';
    bindControlsDrag={id:controlEntry.pointerId,mode:controlMode,mask:controlEntry.button===2?2:4,x:controlEntry.clientX,y:controlEntry.clientY};
    bindControlsCanvas.setPointerCapture(controlEntry.pointerId);
    bindControlsCanvas.style.cursor=bindControlsDrag.mode==='pan'?'move':'grabbing';
  });
  function finish(finishEntry){
    if(!bindControlsDrag||finishEntry.pointerId!==bindControlsDrag.id)return;
    const dragIdentifier=bindControlsDrag.id;bindControlsDrag=null;bindControlsCanvas.style.cursor='';
    if(bindControlsCanvas.hasPointerCapture(dragIdentifier))bindControlsCanvas.releasePointerCapture(dragIdentifier);
  }
  bindControlsCanvas.addEventListener('pointermove',controlEntry=>{
    if(!bindControlsDrag||controlEntry.pointerId!==bindControlsDrag.id)return;
    if(!(controlEntry.buttons&bindControlsDrag.mask)){finish(controlEntry);return;}
    const deltaX=controlEntry.clientX-bindControlsDrag.x,deltaY2=controlEntry.clientY-bindControlsDrag.y;
    if(bindControlsDrag.mode==='actor')sceneCamera.actorYaw+=deltaX*.008;
    else if(bindControlsDrag.mode==='orbit')orbit(sceneCamera,deltaX,deltaY2);
    else pan(sceneCamera,deltaX,deltaY2);
    bindControlsDrag.x=controlEntry.clientX;bindControlsDrag.y=controlEntry.clientY;
  });
  bindControlsCanvas.addEventListener('pointerup',controlEntry=>{if(bindControlsDrag&&!(controlEntry.buttons&bindControlsDrag.mask))finish(controlEntry);});
  for(const inputEvent of ['pointercancel','lostpointercapture'])bindControlsCanvas.addEventListener(inputEvent,finish);
  bindControlsCanvas.addEventListener('wheel',controlEntry=>{controlEntry.preventDefault();if(!fixedStudio())zoom(sceneCamera,controlEntry.deltaY);},{passive:false});
  bindControlsCanvas.addEventListener('keydown',controlEntry=>{
     
    if(!fixedStudio()&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(controlEntry.key)){
      controlEntry.preventDefault();
      if(controlEntry.key==='ArrowLeft'||controlEntry.key==='ArrowRight')sceneCamera.yaw+=controlEntry.key==='ArrowLeft'?-.14:.14;
      else sceneCamera.pitch=clamp(sceneCamera.pitch+(controlEntry.key==='ArrowUp'?.1:-.1),-1.35,1.35);
      bindControlsCanvas.dispatchEvent(new Event('vto:presentation-change'));return;
    }
    if(!fixedStudio()||!['ArrowLeft','ArrowRight'].includes(controlEntry.key))return;
    controlEntry.preventDefault();
    sceneCamera.actorYaw+=controlEntry.key==='ArrowLeft'?-.14:.14;
    bindControlsCanvas.dispatchEvent(new Event('vto:presentation-change'));
  });
}
