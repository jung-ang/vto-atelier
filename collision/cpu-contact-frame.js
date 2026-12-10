import {bary,cross,sub} from './cpu-geometry.js';

 
 
export class CPUContactFrames {
 constructor(constructorCount){this.refreshed=0;this.saved=0;this.data=new Float64Array(constructorCount*13);this.ids=new Uint32Array(constructorCount*3);this.faces=new Int32Array(constructorCount).fill(-1);}
 clear(clearIndex){this.data[13*clearIndex]=0;}
 save(saveIndex,saveHit,saveBody,saveSurface){
  if(!saveHit?.ids)return;const bodyMotion=saveBody.motion;
  if(this.tri!==bodyMotion.tri||this.n!==bodyMotion.n||this.version!==bodyMotion.topologyVersion){this.data.fill(0);this.tri=bodyMotion.tri;this.n=bodyMotion.n;this.version=bodyMotion.topologyVersion;}
  const saveFirst=saveHit.ids.map(elementId=>saveBody.vertex(elementId)),saveWeight=bary(saveHit.q,...saveFirst);
  if(!saveWeight.every(Number.isFinite)||saveWeight.some(weightItem=>weightItem<-.0001||weightItem>1.0001))return;
  const saveResult=13*saveIndex;this.data[saveResult]=1;this.data.set(saveWeight,saveResult+1);this.ids.set(saveHit.ids,3*saveIndex);this.faces[saveIndex]=Number.isInteger(saveHit.face)?saveHit.face:-1;
  this.remember(saveIndex,saveSurface);this.saved++;
 }
 remember(rememberIndex,rememberSample){const rememberResult=13*rememberIndex,rememberComponent=12*rememberIndex;this.data.set(rememberSample.subarray(rememberComponent,rememberComponent+8),rememberResult+4);}
 refresh(refreshIndex,refreshBody,refreshSurface){
  const refreshResult=13*refreshIndex,refreshComponent=12*refreshIndex,bodyMotion=refreshBody.motion,refreshDifference=this.data;
  if(!refreshDifference[refreshResult]||this.tri!==bodyMotion.tri||this.n!==bodyMotion.n||this.version!==bodyMotion.topologyVersion)return false;
   
   
  for(let refreshComponentIndex=0;refreshComponentIndex<8;refreshComponentIndex++)if(refreshSurface[refreshComponent+refreshComponentIndex]!==refreshDifference[refreshResult+4+refreshComponentIndex]){this.clear(refreshIndex);return false;}
   
   
   
  if(!refreshBody.moving&&this.faces[refreshIndex]>=0&&refreshBody.nativeGeometry?.frame){
   const refreshGroup=refreshBody.nativeGeometry.frame(),refreshFirst=32*this.faces[refreshIndex],refreshLength2=Math.hypot(refreshGroup[refreshFirst+29],refreshGroup[refreshFirst+30],refreshGroup[refreshFirst+31]);if(refreshLength2<1e-10){this.clear(refreshIndex);return false;}
   for(let refreshComponentIndex=0;refreshComponentIndex<3;refreshComponentIndex++){const refreshElementCount=refreshGroup[refreshFirst+29+refreshComponentIndex]/refreshLength2*bodyMotion.winding;let refreshSample=0;for(let refreshInnerIndex=0;refreshInnerIndex<3;refreshInnerIndex++)refreshSample+=refreshDifference[refreshResult+1+refreshInnerIndex]*refreshGroup[refreshFirst+3*refreshInnerIndex+refreshComponentIndex];refreshSurface[refreshComponent+refreshComponentIndex]=refreshElementCount;refreshSurface[refreshComponent+4+refreshComponentIndex]=refreshSample+.007*refreshElementCount;refreshSurface[refreshComponent+8+refreshComponentIndex]=0;}
   refreshSurface[refreshComponent+3]=1;this.remember(refreshIndex,refreshSurface);this.refreshed++;return true;
  }
  const pointList=[],refreshOld=[];for(let refreshInnerIndex=0;refreshInnerIndex<3;refreshInnerIndex++){const identifierEntry=this.ids[3*refreshIndex+refreshInnerIndex];pointList.push(refreshBody.vertex(identifierEntry));refreshOld.push(refreshBody.vertex(identifierEntry,refreshBody.moving?refreshBody.previousAlpha:1));}
  const refreshNn=cross(sub(pointList[1],pointList[0]),sub(pointList[2],pointList[0])),refreshLength=Math.hypot(...refreshNn);
  if(refreshLength<1e-10){this.clear(refreshIndex);return false;}
  for(let refreshComponentIndex=0;refreshComponentIndex<3;refreshComponentIndex++){
   const refreshElementCount=refreshNn[refreshComponentIndex]/refreshLength*bodyMotion.winding;let refreshSample=0,refreshDelta=0;
   for(let refreshInnerIndex=0;refreshInnerIndex<3;refreshInnerIndex++){refreshSample+=refreshDifference[refreshResult+1+refreshInnerIndex]*pointList[refreshInnerIndex][refreshComponentIndex];refreshDelta+=refreshDifference[refreshResult+1+refreshInnerIndex]*(pointList[refreshInnerIndex][refreshComponentIndex]-refreshOld[refreshInnerIndex][refreshComponentIndex]);}
   refreshSurface[refreshComponent+refreshComponentIndex]=refreshElementCount;refreshSurface[refreshComponent+4+refreshComponentIndex]=refreshSample+.007*refreshElementCount;refreshSurface[refreshComponent+8+refreshComponentIndex]=refreshDelta;
  }
  refreshSurface[refreshComponent+3]=1;this.remember(refreshIndex,refreshSurface);this.refreshed++;return true;
 }
 snapshot(){return {data:this.data.slice(),ids:this.ids.slice(),faces:this.faces.slice(),tri:this.tri,n:this.n,version:this.version};}
 restore(restoreSample){this.data.set(restoreSample.data);this.ids.set(restoreSample.ids);this.faces.set(restoreSample.faces||new Int32Array(this.faces.length).fill(-1));this.tri=restoreSample.tri;this.n=restoreSample.n;this.version=restoreSample.version;}
}
