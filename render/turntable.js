const wrap=angle=>Math.atan2(Math.sin(angle),Math.cos(angle));

                                                                                 
export function createTurntable(canvas,getCamera,{signal,blocked=()=>false,onChange=()=>{},reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches}={}){
 let enabled=false,transition=null,frame=0,lastTime=null,disposed=false;
 const redraw=()=>canvas.dispatchEvent(new Event('vto:presentation-change'));
 const notify=()=>onChange(enabled);
 function schedule(){if(!frame&&!disposed&&(enabled||transition))frame=requestAnimationFrame(tick);}
 function setEnabled(value){enabled=!!value;transition=null;lastTime=null;notify();schedule();}
 function stop(){setEnabled(false);}
 function front(){
  enabled=false;lastTime=null;notify();const camera=getCamera();if(!camera)return;
  const start=wrap(camera.actorYaw||0);camera.actorYaw=start;
  transition={camera,start,started:null,duration:reducedMotion?0:Math.min(1500,700+Math.abs(start)*220)};
  schedule();canvas.focus({preventScroll:true});
 }
 function tick(now){
  frame=0;if(disposed)return;
  const camera=getCamera(),paused=document.hidden||blocked();
  if(paused){lastTime=null;if(transition){transition.start=transition.camera.actorYaw;transition.started=null;}schedule();return;}
  if(transition){
   if(camera!==transition.camera){transition=null;}else{
    transition.started??=now;const t=transition.duration?Math.min(1,(now-transition.started)/transition.duration):1;
    const eased=t*t*(3-2*t);camera.actorYaw=transition.start*(1-eased);redraw();
    if(t===1){camera.actorYaw=0;transition=null;}
   }
  }else if(enabled&&camera){
   const dt=lastTime===null?0:Math.min(.05,Math.max(0,(now-lastTime)/1000));
   camera.actorYaw=wrap((camera.actorYaw||0)+dt*(70*Math.PI/180));if(dt)redraw();
  }
  lastTime=now;schedule();
 }
 canvas.addEventListener('pointerdown',stop,{signal});
 canvas.addEventListener('keydown',event=>{if(event.key.startsWith('Arrow'))stop();},{signal});
 function dispose(){disposed=true;cancelAnimationFrame(frame);frame=0;enabled=false;transition=null;}
 signal?.addEventListener('abort',dispose,{once:true});notify();schedule();
 return {setEnabled,stop,front,dispose,get enabled(){return enabled;}};
}
