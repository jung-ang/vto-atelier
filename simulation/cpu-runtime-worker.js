import {connectWorkerAssetClient} from '../shared/io/asset-store.js';
connectWorkerAssetClient();
import {restoreCPUFit} from './cpu-fit-state.js';
import {createCPUParallel} from './cpu-parallel.js';
import {initCPUNative} from '../solver/cpu-native.js';
import {CPUPhysics} from './cpu-physics.js';
import {loadAvatar} from '../avatar/loadAvatar/avatar.js';
import {sdfRaw} from '../avatar/loadAvatar/avatar.js';
import {createCPUPeriodicRelease} from './cpu-periodic-release.js';
let physics=null,lastPoseVersion=null,periodicRelease=null;
self.onmessage=async({data:runtimeWorkerDifference})=>{try{let computedResult;
 if(runtimeWorkerDifference.type==='init'){if(runtimeWorkerDifference.settings.native!==false)await initCPUNative(null,{body:runtimeWorkerDifference.settings.nativeBody===true});await loadAvatar(runtimeWorkerDifference.avatar);physics=new CPUPhysics(runtimeWorkerDifference);periodicRelease=createCPUPeriodicRelease(physics,{sdf:sdfRaw,diagnostics:physics.settings.releaseDiagnostics===true});lastPoseVersion=null;if(runtimeWorkerDifference.settings.parallel!==false)try{await createCPUParallel(physics,{threads:runtimeWorkerDifference.settings.threads||4});}catch(caughtFailure){console.warn('CPU single-worker fallback',caughtFailure);}computedResult={backdrop:physics.mesh.groups.filter(currentGroup=>currentGroup.background).map(candidateItem=>({slot:candidateItem.slot,frozen:candidateItem.frozen,vertices:candidateItem.count,bake:candidateItem.backdrop})),ticks:0,ms:0,pcg:[...physics.solvers].map(([runtimeWorkerGroup,runtimeWorkerSample])=>({slot:runtimeWorkerGroup.slot,vertices:runtimeWorkerSample.n,iterations:0,status:0}))};}
 else if(runtimeWorkerDifference.type==='tick'){physics.walking=runtimeWorkerDifference.walking;computedResult=physics.tick();periodicRelease??=createCPUPeriodicRelease(physics,{sdf:sdfRaw,diagnostics:physics.settings.releaseDiagnostics===true});const runtimeWorkerReleaseStep=await periodicRelease.tick();if(runtimeWorkerReleaseStep){computedResult.stages.shared_release=runtimeWorkerReleaseStep.totalMs;computedResult.ms+=runtimeWorkerReleaseStep.totalMs;computedResult.release=periodicRelease.report;}}
 else if(runtimeWorkerDifference.type==='snapshot'){computedResult={snapshot:{prev:physics.prev.slice(),vel:physics.vel.slice(),groups:physics.mesh.groups.map(currentGroup=>({slot:currentGroup.slot,asset:currentGroup.asset,start:currentGroup.start,count:currentGroup.count,weldPairs:currentGroup.weldPairs,weldCandidates:currentGroup.weldCandidates,frozen:currentGroup.frozen}))}};}
 else if(runtimeWorkerDifference.type==='restoreFit'){computedResult=restoreCPUFit(physics,runtimeWorkerDifference.state);periodicRelease=createCPUPeriodicRelease(physics,{sdf:sdfRaw,diagnostics:physics.settings.releaseDiagnostics===true});lastPoseVersion=null;}
 else if(runtimeWorkerDifference.type==='configure'){physics.configure(runtimeWorkerDifference.settings);computedResult={configured:true};}
 else if(runtimeWorkerDifference.type==='pinch'){physics.setPinch(runtimeWorkerDifference.selection);computedResult={};}
 else if(runtimeWorkerDifference.type==='movePinch'){physics.movePinch(runtimeWorkerDifference.move);computedResult={};}
 else throw Error('Unknown CPU request '+runtimeWorkerDifference.type);
 if(runtimeWorkerDifference.type==='init'&&runtimeWorkerDifference.fitState){Object.assign(computedResult,restoreCPUFit(physics,runtimeWorkerDifference.fitState));periodicRelease=createCPUPeriodicRelease(physics,{sdf:sdfRaw,diagnostics:physics.settings.releaseDiagnostics===true});}
 if(runtimeWorkerDifference.type==='init')computedResult.release=periodicRelease.report;
 if(runtimeWorkerDifference.type==='pinch'||runtimeWorkerDifference.type==='movePinch'){self.postMessage({id:runtimeWorkerDifference.id,result:computedResult});return;}
 const runtimeWorkerPoint=physics.p.slice(),runtimeWorkerBody=physics.motion&&(runtimeWorkerDifference.type==='init'||physics.poseVersion!==lastPoseVersion)?new Float32Array((physics.motion.renderPosed||physics.motion.posed).subarray(0,physics.avatar.vertices.length/6*4)):null;
 if(runtimeWorkerBody)lastPoseVersion=physics.poseVersion;self.postMessage({id:runtimeWorkerDifference.id,result:computedResult,p:runtimeWorkerPoint,body:runtimeWorkerBody},runtimeWorkerBody?[runtimeWorkerPoint.buffer,runtimeWorkerBody.buffer]:[runtimeWorkerPoint.buffer]);
 }catch(caughtFailure){self.postMessage({id:runtimeWorkerDifference.id,error:caughtFailure.stack||caughtFailure.message});}};
