export function installHallControls({signal}){
 const options={signal};
 const transport=document.querySelector('.studio-transport'),source=document.getElementById('strainEnabled');
 const eye=document.createElement('button');eye.id='studioHeatmap';eye.type='button';eye.className='heatmap-toggle';eye.setAttribute('aria-pressed','false');
 eye.innerHTML='<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
 transport.prepend(eye);
 function syncHeatmap(){
  const active=source.checked;
  eye.setAttribute('aria-pressed',String(active));eye.setAttribute('aria-label',active?'늘어남 히트맵 끄기':'늘어남 히트맵 보기');eye.title=active?'히트맵 끄기':'히트맵 보기';
  eye.disabled=document.getElementById('run').disabled;
 }
 eye.addEventListener('click',()=>source.click(),options);
 for(const event of ['input','change'])source.addEventListener(event,syncHeatmap,options);
 for(const event of ['vto:fit-display','vto:fit-analyze'])document.addEventListener(event,()=>queueMicrotask(syncHeatmap),options);
 const readiness=new MutationObserver(syncHeatmap);readiness.observe(document.getElementById('run'),{attributes:true,attributeFilter:['disabled']});syncHeatmap();
 signal.addEventListener('abort',()=>{readiness.disconnect();eye.remove();},{once:true});
}
