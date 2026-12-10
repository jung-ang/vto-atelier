function multiply(multiplyFirst,multiplySecond){
  const multiplyOffset=new Float32Array(16);
  for(let multiplyComponent=0;multiplyComponent<4;multiplyComponent++)for(let multiplyResult=0;multiplyResult<4;multiplyResult++){
    let multiplyElementCount=0;for(let multiplyComponentIndex=0;multiplyComponentIndex<4;multiplyComponentIndex++)multiplyElementCount+=multiplyFirst[multiplyComponentIndex*4+multiplyResult]*multiplySecond[multiplyComponent*4+multiplyComponentIndex];multiplyOffset[multiplyComponent*4+multiplyResult]=multiplyElementCount;
  }
  return multiplyOffset;
}
function perspective(perspectiveFov,perspectiveAspect,perspectiveNear,perspectiveFar){
  const perspectiveFace=1/Math.tan(perspectiveFov/2),perspectiveOffset=new Float32Array(16);
  perspectiveOffset[0]=perspectiveFace/perspectiveAspect;perspectiveOffset[5]=perspectiveFace;perspectiveOffset[10]=perspectiveFar/(perspectiveNear-perspectiveFar);perspectiveOffset[11]=-1;perspectiveOffset[14]=perspectiveFar*perspectiveNear/(perspectiveNear-perspectiveFar);
  return perspectiveOffset;
}
const minus=(minusFirst,minusSecond)=>minusFirst.map((firstComponent,firstIndex)=>firstComponent-minusSecond[firstIndex]);
const dot=(dotFirst,dotSecond)=>dotFirst.reduce((cameraMatrixVertex,cameraMatrixCoordX,cameraMatrixIndex)=>cameraMatrixVertex+cameraMatrixCoordX*dotSecond[cameraMatrixIndex],0);
const cross=(crossFirst,crossSecond)=>[crossFirst[1]*crossSecond[2]-crossFirst[2]*crossSecond[1],crossFirst[2]*crossSecond[0]-crossFirst[0]*crossSecond[2],crossFirst[0]*crossSecond[1]-crossFirst[1]*crossSecond[0]];
const unit=unitFirst=>{const unitElementCount=Math.max(Math.sqrt(dot(unitFirst,unitFirst)),1e-9);return unitFirst.map(firstComponent=>firstComponent/unitElementCount);};
function viewMatrix(viewMatrixEye,targetValue){
  const viewMatrixCoordZ=unit(minus(viewMatrixEye,targetValue)),viewMatrixCoordX=unit(cross([0,1,0],viewMatrixCoordZ)),viewMatrixCoordY=cross(viewMatrixCoordZ,viewMatrixCoordX);
  return new Float32Array([viewMatrixCoordX[0],viewMatrixCoordY[0],viewMatrixCoordZ[0],0,viewMatrixCoordX[1],viewMatrixCoordY[1],viewMatrixCoordZ[1],0,
    viewMatrixCoordX[2],viewMatrixCoordY[2],viewMatrixCoordZ[2],0,-dot(viewMatrixCoordX,viewMatrixEye),-dot(viewMatrixCoordY,viewMatrixEye),-dot(viewMatrixCoordZ,viewMatrixEye),1]);
}

export const CAMERA_VERTICAL_FOV=50*Math.PI/180;

export function cameraMatrix(sceneCamera,spanWidth,cameraMatrixHeight){
 const {yaw:cameraMatrixCoordY,pitch:cameraMatrixPoint,distance:cameraMatrixDifference,target:cameraMatrixFraction}=sceneCamera;
 const cameraMatrixEye=[cameraMatrixFraction[0]+Math.sin(cameraMatrixCoordY)*Math.cos(cameraMatrixPoint)*cameraMatrixDifference,cameraMatrixFraction[1]+Math.sin(cameraMatrixPoint)*cameraMatrixDifference,cameraMatrixFraction[2]+Math.cos(cameraMatrixCoordY)*Math.cos(cameraMatrixPoint)*cameraMatrixDifference];
 return multiply(perspective(CAMERA_VERTICAL_FOV,Math.max(spanWidth/Math.max(cameraMatrixHeight,1),.01),.01,120),viewMatrix(cameraMatrixEye,cameraMatrixFraction));
}

                                                                                       
export function magnifierMatrix(view,{viewWidth,viewHeight,x,y,diameter=220,zoom=4}){
 const base=cameraMatrix(view,viewWidth,viewHeight),sx=zoom*viewWidth/diameter,sy=zoom*viewHeight/diameter;
 const crop=new Float32Array([sx,0,0,0,0,sy,0,0,0,0,1,0,-sx*(2*x/viewWidth-1),-sy*(1-2*y/viewHeight),0,1]);
 return multiply(crop,base);
}
