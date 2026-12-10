                                                                                      
const clone=value=>structuredClone(value);
const arrays=object=>Object.fromEntries(Object.entries(object||{}).filter(([,v])=>ArrayBuffer.isView(v)).map(([k,v])=>[k,v.slice()]));
export function captureCPUFit(physics){
 if(physics.walking||physics.posedActive||physics.pinch)throw Error('걷기·핀칭을 끝내고 기본 자세에서 저장하세요.');
 return {version:1,p:physics.p.slice(),prev:physics.prev.slice(),vel:physics.vel.slice(),ticks:physics.ticks,
  time:clone(Object.fromEntries(['level','quiet','accepted','physicalTime','cooldown','rejections','reason','last','costs'].map(k=>[k,physics.time[k]]))),
  edgeHistory:physics.edgeHistory.slice(),contacts:arrays(physics.contactFrames),
  groups:physics.mesh.groups.map(g=>({slot:g.slot,asset:g.asset,start:g.start,count:g.count,weldPairs:clone(g.weldPairs),weldCandidates:clone(g.weldCandidates),frozen:g.frozen})),
  solvers:[...physics.solvers].map(([g,s])=>({slot:g.slot,n:s.n,history:s.history,lastH:s.lastH,oldDelta:s.oldDelta.slice(),oldVel:s.oldVel.slice(),materialState:s.materialState.slice()}))};
}
export function validateCPUFit(state,length,groups){
 if(state?.version!==1||!Number.isInteger(state.ticks)||state.ticks<0)throw Error('지원하지 않는 착장 상태 파일입니다.');
 for(const key of ['p','prev','vel'])if(!(state[key] instanceof Float32Array)||state[key].length!==length||state[key].some(x=>!Number.isFinite(x)))throw Error('착장 좌표·속도 데이터가 올바르지 않습니다.');
 if(state.groups?.length!==groups.length||groups.some((g,i)=>['slot','asset','start','count'].some(k=>g[k]!==state.groups[i][k])))throw Error('착장 메쉬 구성이 다릅니다.');
 for(const g of state.groups)for(const [a,b] of g.weldPairs||[])if(!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<0||a>=g.count||b>=g.count)throw Error('봉제 동일화 인덱스가 올바르지 않습니다.');
}
export function restoreCPUFit(physics,state){
 validateCPUFit(state,physics.p.length,physics.mesh.groups);
 for(const [i,g]of physics.mesh.groups.entries()){
  const saved=state.groups[i];g.weldPairs=clone(saved.weldPairs);g.weldCandidates=clone(saved.weldCandidates);g.frozen=saved.frozen;
  if(!g.frozen)physics.buildPCG(g);
 }
                                                                                             
 physics.p.set(state.p);physics.prev.set(state.prev);physics.vel.set(state.vel);physics.ticks=state.ticks;
 if(state.edgeHistory?.length===physics.edgeHistory.length)physics.edgeHistory.set(state.edgeHistory);
 if(state.time)for(const k of ['level','quiet','accepted','physicalTime','cooldown','rejections','reason','last','costs'])if(state.time[k]!==undefined)physics.time[k]=clone(state.time[k]);
 for(const [g,s]of physics.solvers){const saved=state.solvers?.find(x=>x.slot===g.slot&&x.n===s.n);if(!saved)continue;
  for(const k of ['oldDelta','oldVel','materialState'])if(saved[k]?.length===s[k].length)s[k].set(saved[k]);
  s.history=!!saved.history;s.lastH=saved.lastH;
 }
 for(const [k,v]of Object.entries(state.contacts||{}))if(ArrayBuffer.isView(physics.contactFrames?.[k])&&physics.contactFrames[k].length===v.length)physics.contactFrames[k].set(v);
 physics.walking=false;physics.posedActive=false;
 return {ticks:physics.ticks,restoredFit:true,pose:{active:false,playing:false,returning:false,amount:0}};
}
