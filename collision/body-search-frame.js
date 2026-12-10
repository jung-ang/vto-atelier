


export class BodySearchFrame {
 constructor(){this.shift=new Float32Array(4);this.enabled=true;this.work=null;this.nodes=null;}
 update(updateMotion,updateMoving=true,updateTight=true){
  this.shift.fill(0);this.nodes=updateMotion.nodes;if(!this.enabled||!updateMoving||!updateMotion.n)return this;
  const motionPosed=updateMotion.posed,motionElementCount=updateMotion.n,updateOld=4*motionElementCount;let updateCoordX=0,updateCoordY=0,updateCoordZ=0;
  for(let elementIndex=0;elementIndex<motionElementCount;elementIndex++){const updateFirst=4*elementIndex;updateCoordX+=motionPosed[updateOld+updateFirst]-motionPosed[updateFirst];updateCoordY+=motionPosed[updateOld+updateFirst+1]-motionPosed[updateFirst+1];updateCoordZ+=motionPosed[updateOld+updateFirst+2]-motionPosed[updateFirst+2];}
  this.shift.set([updateCoordX/motionElementCount,updateCoordY/motionElementCount,updateCoordZ/motionElementCount,0]);
  if(Math.hypot(...this.shift)<1e-9)return this;
  const motionNodes=updateMotion.nodes;if(!this.work||this.work.length!==motionNodes.length)this.work=new Float32Array(motionNodes.length);



  if(!updateTight){for(let sourceIndex=0;sourceIndex<motionNodes.length;sourceIndex+=8){for(let updateComponentIndex=0;updateComponentIndex<3;updateComponentIndex++){const updatePad=2e-7*Math.max(1,Math.abs(motionNodes[sourceIndex+updateComponentIndex]),Math.abs(motionNodes[sourceIndex+4+updateComponentIndex]));this.work[sourceIndex+updateComponentIndex]=motionNodes[sourceIndex+updateComponentIndex]+Math.min(0,this.shift[updateComponentIndex])-updatePad;this.work[sourceIndex+4+updateComponentIndex]=motionNodes[sourceIndex+4+updateComponentIndex]+Math.max(0,this.shift[updateComponentIndex])+updatePad;}this.work[sourceIndex+3]=motionNodes[sourceIndex+3];this.work[sourceIndex+7]=motionNodes[sourceIndex+7];}this.nodes=this.work;return this;}
  const nodeList=this.work,updateStack=[0],updateOrder=[];while(updateStack.length){const treeNode=updateStack.pop(),updateFirst=8*treeNode;updateOrder.push(treeNode);if(motionNodes[updateFirst+3]>=0)updateStack.push(motionNodes[updateFirst+3],motionNodes[updateFirst+7]);}
  const motionTriangle=updateMotion.tri,updateComponent=this.shift;
  for(let updateInnerIndex=updateOrder.length-1;updateInnerIndex>=0;updateInnerIndex--){const updateFirst=8*updateOrder[updateInnerIndex],sourceEntry=motionNodes[updateFirst+3],sourceEntry2=motionNodes[updateFirst+7];nodeList[updateFirst+3]=sourceEntry;nodeList[updateFirst+7]=sourceEntry2;
   if(sourceEntry>=0){for(let updateComponentIndex=0;updateComponentIndex<3;updateComponentIndex++){nodeList[updateFirst+updateComponentIndex]=Math.min(nodeList[8*sourceEntry+updateComponentIndex],nodeList[8*sourceEntry2+updateComponentIndex]);nodeList[updateFirst+4+updateComponentIndex]=Math.max(nodeList[8*sourceEntry+4+updateComponentIndex],nodeList[8*sourceEntry2+4+updateComponentIndex]);}}
   else{for(let updateComponentIndex=0;updateComponentIndex<3;updateComponentIndex++){let updateLowerBound=Infinity,updateUpperBound=-Infinity;for(let updateFraction=sourceEntry2;updateFraction<sourceEntry2-sourceEntry;updateFraction++)for(let updateVertex=0;updateVertex<3;updateVertex++){const updateIndex=4*motionTriangle[4*updateFraction+updateVertex]+updateComponentIndex;updateLowerBound=Math.min(updateLowerBound,motionPosed[updateIndex]+updateComponent[updateComponentIndex],motionPosed[updateOld+updateIndex]);updateUpperBound=Math.max(updateUpperBound,motionPosed[updateIndex]+updateComponent[updateComponentIndex],motionPosed[updateOld+updateIndex]);}const updatePad=2e-7*Math.max(1,Math.abs(updateLowerBound),Math.abs(updateUpperBound));nodeList[updateFirst+updateComponentIndex]=updateLowerBound-updatePad;nodeList[updateFirst+4+updateComponentIndex]=updateUpperBound+updatePad;}}
  }
  this.nodes=nodeList;return this;
 }
 bounds(boundsOld,boundsPoint,searchRadius,boundsPreviousAlpha=0,blendAmount=1){const boundsComponent=this.shift,boundsLowerBound=[0,0,0],boundsUpperBound=[0,0,0];for(let boundsComponentIndex=0;boundsComponentIndex<3;boundsComponentIndex++){const boundsFirst=boundsOld[boundsComponentIndex]+boundsPreviousAlpha*boundsComponent[boundsComponentIndex],boundsSecond=boundsPoint[boundsComponentIndex]+blendAmount*boundsComponent[boundsComponentIndex];boundsLowerBound[boundsComponentIndex]=Math.min(boundsFirst,boundsSecond)-searchRadius;boundsUpperBound[boundsComponentIndex]=Math.max(boundsFirst,boundsSecond)+searchRadius;}return [boundsLowerBound,boundsUpperBound];}
}
