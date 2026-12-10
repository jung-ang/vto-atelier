 
export const PHYSICS_FRAME_TIME=1/60;
export function physicalFrameTime(parameters){const fieldValue=parameters?.get('physicsFrameTime');if(fieldValue===null||fieldValue===undefined)return PHYSICS_FRAME_TIME;const deltaSeconds=Number(fieldValue);if(!(deltaSeconds>0&&deltaSeconds<=.1))throw Error('Invalid physicsFrameTime');return deltaSeconds;}
export function timePolicy(substepCount,frameSeconds=PHYSICS_FRAME_TIME,timePolicyMaterialResponse='linear'){const timePolicyAccurate=timePolicyMaterialResponse!=='linear',timePolicyBaseSteps=timePolicyAccurate?Math.max(20,substepCount):substepCount;return {baseSteps:timePolicyBaseSteps,frameTime:frameSeconds,minimumSteps:timePolicyAccurate?2:1,initialSteps:timePolicyAccurate?timePolicyBaseSteps:Math.min(2,timePolicyBaseSteps),solveAware:timePolicyAccurate};}
export class AvatarPlayback {
 constructor({returnDuration:constructorReturnDuration=0}={}){this.returnDuration=constructorReturnDuration;this.reset();}
 reset(){this.time=0;this.amount=0;this.active=false;this.playing=false;this.returning=false;this.elapsed=0;this.resumeElapsed=.4;this.revision=(this.revision||0)+1;}
 advance(advancePlaying,deltaSeconds){
  if(!this.returnDuration){const hasChanged2=advancePlaying||this.playing!==advancePlaying;if(advancePlaying){this.time+=deltaSeconds;this.active=true;}this.playing=advancePlaying;this.amount=this.active?1:0;if(hasChanged2)this.revision++;return {time:this.time,amount:this.amount,active:this.active,returning:false,changed:hasChanged2,revision:this.revision};}
  const priorTime=this.time,advanceOldAmount=this.amount,ease=easeFraction=>easeFraction*easeFraction*easeFraction*(10+easeFraction*(-15+6*easeFraction));
  if(advancePlaying){
   if(!this.playing){this.resumeStart=this.amount;this.resumeElapsed=this.active?0:.4;}
   this.returning=false;this.time+=deltaSeconds;this.resumeElapsed=Math.min(.4,this.resumeElapsed+deltaSeconds);this.amount=this.resumeStart+(1-this.resumeStart)*ease(this.resumeElapsed/.4);
  }else if(this.active){
   if(this.playing){this.elapsed=0;this.returnStart=this.amount;}
   this.elapsed=Math.min(this.returnDuration,this.elapsed+deltaSeconds);this.amount=this.returnStart*(1-ease(this.elapsed/this.returnDuration));this.returning=this.amount>1e-8;
   if(!this.returning){this.amount=0;this.time=0;}
  }
  this.playing=advancePlaying;this.active=this.amount>0;const hasChanged=priorTime!==this.time||advanceOldAmount!==this.amount;if(hasChanged)this.revision++;
  return {time:this.time,amount:this.amount,active:this.active,returning:this.returning,changed:hasChanged,revision:this.revision};
 }
}
