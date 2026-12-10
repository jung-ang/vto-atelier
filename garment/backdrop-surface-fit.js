import {createMotionMesh} from '../avatar/loadAvatar/motion.js';
import {CPUBodyCollider} from '../collision/cpu-geometry.js';
import {CPUBodySurface} from '../collision/cpu-body-surface.js';

 
 
 
export function fitBackdropSurface(fitBackdropSurfacePart,targetAvatar,{passes:fitBackdropSurfacePasses=12,clearance:fitBackdropSurfaceClearance=.007}={}){
 const motionMesh=createMotionMesh({...targetAvatar,preparedMotion:null}),fitBackdropSurfaceCollider=new CPUBodyCollider(motionMesh);
 fitBackdropSurfaceCollider.reuse=false;fitBackdropSurfaceCollider.setFrame(false);fitBackdropSurfaceCollider.steps=1;
 const fitBackdropSurfaceSurface=new CPUBodySurface(fitBackdropSurfacePart,fitBackdropSurfaceCollider,new Float64Array(fitBackdropSurfacePart.p.length*3));
 const meshGroups=[{indexStart:0,indexEnd:fitBackdropSurfacePart.idx.length}],blendWeights=Float32Array.from({length:fitBackdropSurfacePart.p.length/4},(surfaceFitUnused,surfaceFitIndex)=>fitBackdropSurfacePart.p[4*surfaceFitIndex+3]);
 const startOffset=fitBackdropSurfacePart.p.slice();let fitBackdropSurfaceIterations=0,hasChanged=0;
 for(let weightIndex=0;weightIndex<blendWeights.length;weightIndex++)fitBackdropSurfacePart.p[4*weightIndex+3]=1;
 for(;fitBackdropSurfaceIterations<fitBackdropSurfacePasses;fitBackdropSurfaceIterations++){
  let fitBackdropSurfaceMoved=0;
  for(let weightIndex=0;weightIndex<blendWeights.length;weightIndex++){
   const fitBackdropSurfaceAt=4*weightIndex,fitBackdropSurfaceSample=Array.from(fitBackdropSurfacePart.p.subarray(fitBackdropSurfaceAt,fitBackdropSurfaceAt+3)),fitBackdropSurfaceHit=fitBackdropSurfaceCollider.nearest(fitBackdropSurfaceSample,.04);
   if(!fitBackdropSurfaceHit||fitBackdropSurfaceHit.d>=fitBackdropSurfaceClearance-.0001)continue;
   const fitBackdropSurfaceStep=Math.min(.014,fitBackdropSurfaceClearance-fitBackdropSurfaceHit.d);for(let fitBackdropSurfaceComponentIndex=0;fitBackdropSurfaceComponentIndex<3;fitBackdropSurfaceComponentIndex++)fitBackdropSurfacePart.p[fitBackdropSurfaceAt+fitBackdropSurfaceComponentIndex]+=fitBackdropSurfaceStep*fitBackdropSurfaceHit.n[fitBackdropSurfaceComponentIndex];fitBackdropSurfaceMoved++;
  }
  const fitBackdropSurfaceStats=fitBackdropSurfaceSurface.run(fitBackdropSurfacePart.p,meshGroups);hasChanged+=fitBackdropSurfaceMoved+(fitBackdropSurfaceStats.changed||0);
  if(!fitBackdropSurfaceMoved&&!fitBackdropSurfaceStats.changed){fitBackdropSurfaceIterations++;break;}
 }
 let fitBackdropSurfaceMaxShift=0;for(let weightIndex=0;weightIndex<blendWeights.length;weightIndex++){const fitBackdropSurfaceAt=4*weightIndex;fitBackdropSurfaceMaxShift=Math.max(fitBackdropSurfaceMaxShift,Math.hypot(...[0,1,2].map(surfaceFitComponentIndex=>fitBackdropSurfacePart.p[fitBackdropSurfaceAt+surfaceFitComponentIndex]-startOffset[fitBackdropSurfaceAt+surfaceFitComponentIndex])));fitBackdropSurfacePart.p[fitBackdropSurfaceAt+3]=blendWeights[weightIndex];for(let fitBackdropSurfaceComponentIndex=0;fitBackdropSurfaceComponentIndex<3;fitBackdropSurfaceComponentIndex++)fitBackdropSurfacePart.r[fitBackdropSurfaceAt+fitBackdropSurfaceComponentIndex]=fitBackdropSurfacePart.p[fitBackdropSurfaceAt+fitBackdropSurfaceComponentIndex];}
 return {method:'full-body vertex-and-face clearance',iterations:fitBackdropSurfaceIterations,changed:hasChanged,maxShift:fitBackdropSurfaceMaxShift,clearance:fitBackdropSurfaceClearance};
}
