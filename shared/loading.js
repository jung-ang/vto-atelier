                                                                               
export function createLoadingTask(kind, {total=1, notify=()=>{}}={}) {
 let completed=0,status='pending',revision=0;const children=[];
 const changed=()=>{revision++;notify();};
 const task={kind,
  child(kind,options={}){const child=createLoadingTask(kind,{...options,notify:changed});children.push(child);changed();return child;},
  start(){if(status!=='pending')return;status='running';changed();},
  progress(value,limit=total){if(status==='done'||status==='skipped'||status==='failed'||status==='cancelled')return;
   if(!Number.isFinite(limit)||limit<0||!Number.isFinite(value))throw Error('Invalid loading count');
   const next=Math.min(limit,Math.max(completed,value));if(next===completed&&limit===total&&status==='running')return;
   completed=next;total=limit;status='running';changed();},
  complete(){if(status==='done')return;for(const c of children){if(c.snapshot().status==='pending')c.skip();else if(c.snapshot().status==='running')c.complete();}completed=total;status='done';changed();},
  skip(){if(status==='skipped')return;status='skipped';changed();},
  fail(){status='failed';changed();},cancel(){status='cancelled';changed();},
  snapshot(){const list=children.map(c=>c.snapshot());return {kind,status,completed,total,revision,children:list};}
 };return task;
}
