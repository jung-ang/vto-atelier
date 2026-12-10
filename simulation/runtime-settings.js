import {physicalFrameTime} from './physics-policy.js';

                                                                              
                                                                            
export function physicsSettings(c,url,{pantsPreset='cotton',quality='medium'}={}){
 const p=url.searchParams;
 const requestedSteps=Math.max(1,+c('substeps').value);
 const steps=quality==='low'?Math.min(5,requestedSteps):requestedSteps;
 const extraContactPass=quality==='high'?1:0;
 return {bodyCompensation:p.get('bodyCompensation')!=='off',motionPrediction:p.get('motionPrediction')==='on',coherentContacts:p.get('cpuContactCoherence')!=='off',parallel:p.get('cpuParallel')!=='off',threads:Number(p.get('cpuThreads')||4),nativePreconditioner:p.get('cpuPreconditioner')||'jacobi',integrator:'bdf2',frameTime:physicalFrameTime(p),initialSteps:+c('substeps').value,nativeBody:p.get('cpuNativeBody')!=='off',precision:p.get('cpuPrecision')||'simd',positionTolerance:Number(p.get('pcgPositionTolerance')??0.0001),native:p.get('cpuNative')!=='off',persistentTopology:p.get('persistentTopology')!=='off',bodyGrid:p.get('cpuBodyBroadphase')!=='bvh',bodyCombinedQueries:p.get('cpuCombinedBody')!=='off',bodyFaceGrid:p.get('cpuBodyFaceGrid')!=='off',skipUnchangedContact:p.get('skipUnchangedContact')!=='off',reuseCandidates:p.get('reuseCandidates')!=='off',materialResponse:'linear',materialScale:Number(p.get('materialScale')||.001),substeps:steps,rounds:+c('contactRounds').value+extraContactPass,clothRounds:+c('clothContactRounds').value+extraContactPass,cloth:c('clothContact').checked,self:c('selfContact').checked,edgeCCD:c('clothEdgeCCD').checked,adaptive:c('timeControl').value==='adaptive',pantsPreset};
}
