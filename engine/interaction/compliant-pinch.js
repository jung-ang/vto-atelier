 
 
export const PINCH_STIFFNESS = 500;  
export const PINCH_SPEED = .3;  

export class CompliantPinch {
 constructor(selection, positions, {stiffness=PINCH_STIFFNESS}={}) {
  const {ids,weights,targets}=selection;
  if(!ids?.length||weights?.length!==ids.length||targets?.length!==3*ids.length||
    ids.some(i=>!Number.isInteger(i)||i<0||4*i+3>=positions.length)||
    weights.some(w=>!Number.isFinite(w)||w<0||w>1)||targets.some(x=>!Number.isFinite(x)))
   throw Error('Invalid pinch selection');
  if(!(stiffness>0&&Number.isFinite(stiffness)))throw Error('Invalid pinch stiffness');
  this.ids=Array.from(ids);this.weights=Array.from(weights);
  this.targets=Float64Array.from(targets);this.frameStart=this.targets.slice();
  this.pending=[0,0,0];this.stiffness=stiffness;this.records=[];this.solverVersions=[];
 }
 move(delta) {
  if(delta?.length!==3||delta.some(x=>!Number.isFinite(x)))throw Error('Invalid pinch movement');
  for(let c=0;c<3;c++)this.pending[c]+=delta[c];
 }
 beginFrame(dt,positions=null) {
   
   
  if(positions)for(let i=0;i<this.ids.length;i++)if(this.weights[i]<.9999899864196777)
   for(let c=0;c<3;c++)this.targets[3*i+c]=positions[4*this.ids[i]+c];
  this.frameStart.set(this.targets);
  const length=Math.hypot(...this.pending),scale=length?Math.min(1,PINCH_SPEED*dt/length):0;
  for(let c=0;c<3;c++){
   const d=this.pending[c]*scale;this.pending[c]-=d;
   for(let i=c;i<this.targets.length;i+=3)this.targets[i]+=d;
  }
 }
 prepare(solvers) {
  const current=[...solvers.values()],versions=current.flatMap(s=>[s,s.activePhysical||s.top.physical]);
  if(versions.length===this.solverVersions.length&&versions.every((s,i)=>s===this.solverVersions[i]))return;
  this.solverVersions=versions;this.records=[];
  for(const solver of current){
   const {group,top}=solver,physicalTopology=solver.activePhysical||top.physical,selected=new Map();
   if(group.frozen)continue;
   for(let i=0;i<this.ids.length;i++){
    const local=this.ids[i]-group.start;if(local<0||local>=group.count||this.weights[i]<=0)continue;
    const physical=physicalTopology.map[local],old=selected.get(physical);
     
    if(!old||this.weights[i]>this.weights[old.selection])selected.set(physical,{solver,physical,selection:i,members:physicalTopology.members[physical]});
   }
   this.records.push(...selected.values());
  }
 }
 beginSubstep(solvers,step,steps,h) {
  this.prepare(solvers);this.alpha=(step+1)/steps;
  this.frameTime=h*steps;
  for(const solver of solvers.values())solver.pinchHandle=this;
 }
 assemble(solver,A,rhs,base,invMass,h,bdf) {
  const timeCoefficient=bdf?2*h/3:h;
  for(const r of this.records)if(r.solver===solver){
   const indices=[...new Set(r.members.map(local=>solver.top.physical.map[local]))];
   if(indices.some(i=>!(invMass[i]>0)))continue;
   const mass=indices.reduce((sum,i)=>sum+1/invMass[i],0);
   const stiffness=this.stiffness*this.weights[r.selection]**2;
   const damping=2*Math.sqrt(stiffness*mass);  
    
    
   const k=stiffness/indices.length,d=damping/indices.length;
   for(const i of indices){
    const diagonal=6*solver.A.rows[i],a=k+d/timeCoefficient;
    A[diagonal]+=a;A[diagonal+3]+=a;A[diagonal+5]+=a;
    for(let c=0;c<3;c++){
     const at=3*r.selection+c,target=this.frameStart[at]+this.alpha*(this.targets[at]-this.frameStart[at]);
     const targetVelocity=(this.targets[at]-this.frameStart[at])/this.frameTime;
     rhs[3*i+c]+=k*(target-base[3*i+c])+d*targetVelocity+(bdf?d*solver.oldDelta[3*i+c]/(3*timeCoefficient):0);
    }
   }
  }
 }
}
