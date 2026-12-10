 
export class SolverLoop {
 constructor({substeps:substepCount,pcg:constructorPcg,shared:constructorShared}){if(!Number.isInteger(substepCount)||substepCount<1)throw Error('Invalid substeps');Object.assign(this,{substeps:substepCount,pcg:constructorPcg,shared:constructorShared});}
 encode({phase:encodePhase,groups:meshGroups,settings:encodeSettings,steps:encodeSteps=this.substeps,boundary=()=>{}}){
  if(!Number.isInteger(encodeSteps)||encodeSteps<1||encodeSteps>this.substeps)throw Error('Invalid step count');
  const encodePcg=meshGroups.filter(currentGroup=>!currentGroup.frozen);
  const count=(countVertex,countUpperBound=8)=>Math.max(1,Math.min(countUpperBound,Math.trunc(countVertex)||1));
  for(let stepIndex=0;stepIndex<encodeSteps;stepIndex++){
   this.shared.pre?.(encodePhase,stepIndex);
   if(stepIndex===0&&encodeSettings.recover)this.shared.recover?.(encodePhase,stepIndex,encodeSettings);
   if(encodePcg.length){this.pcg.predict(encodePhase,stepIndex,encodePcg);this.pcg.prepare(encodePhase,stepIndex,encodePcg,encodeSettings);this.pcg.solve(encodePhase,stepIndex,encodePcg);}boundary(stepIndex,'solve');
   this.shared.attachments?.(encodePhase,stepIndex);this.shared.pin?.(encodePhase,stepIndex);
   if(encodePcg.length)this.pcg.integrate(encodePhase,stepIndex,encodePcg);
   for(let elementIndex=0;elementIndex<count(encodeSettings.clothRounds);elementIndex++)this.shared.cloth(encodePhase,stepIndex,encodeSettings);boundary(stepIndex,'cloth');
   if(encodePcg.length)for(let elementIndex=0;elementIndex<count(encodeSettings.rounds);elementIndex++)this.pcg.collide(encodePhase,stepIndex,encodePcg,encodeSettings,elementIndex);
   if(encodePcg.length)this.pcg.finalize(encodePhase,stepIndex,encodePcg,encodeSettings);
   this.shared.fold?.(encodePhase,stepIndex,encodeSettings,stepIndex===encodeSteps-1);
   this.shared.post?.(encodePhase,stepIndex);boundary(stepIndex,'contact');
  }
 }
}
