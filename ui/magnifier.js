                                                                                  
export function installMagnifier({root,canvas,photo,signal}){
 const button=document.createElement('button');button.id='studioMagnifier';button.type='button';button.setAttribute('aria-pressed','false');button.setAttribute('aria-label','돋보기');button.title='커서 주변 4배 확대 · Esc로 종료';
 button.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6M7 10h6m-3-3v6"/></svg><span>돋보기</span>';
 document.getElementById('studioFront').before(button);
 const lens=document.createElement('div');lens.id='studioMagnifierLens';lens.hidden=true;lens.setAttribute('aria-hidden','true');
 const image=document.createElement('canvas');image.width=330;image.height=330;
 const badge=document.createElement('span');badge.textContent='4×';lens.append(image,badge);root.append(lens);
 const frame=document.createElement('canvas');frame.width=image.width;frame.height=image.height;
 const ctx=image.getContext('2d',{alpha:false});let enabled=false,pointer=null;
 const hide=()=>{lens.hidden=true;delete canvas.dataset.magnifier;};
 function setEnabled(value){enabled=value;button.setAttribute('aria-pressed',String(value));button.title=value?'돋보기 끄기 · Esc':'커서 주변 4배 확대';if(!value)hide();}
 function render(event){
  if(!enabled||!pointer||document.body.dataset.ui!=='studio')return hide();
  const r=canvas.getBoundingClientRect(),x=pointer.x-r.left,y=pointer.y-r.top;
  if(x<0||y<0||x>r.width||y>r.height||!r.width||!r.height)return hide();
  const diameter=220,span=diameter/4;
  const pr=photo.getBoundingClientRect();
  ctx.fillStyle=pr.width&&pr.height?'#e8d8c1':getComputedStyle(canvas.closest('.canvas-wrap')).backgroundColor;
  ctx.fillRect(0,0,image.width,image.height);
  if(pr.width&&pr.height&&photo.complete&&photo.naturalWidth){const scale=Math.max(pr.width/photo.naturalWidth,pr.height/photo.naturalHeight),ox=(photo.naturalWidth*scale-pr.width)/2,oy=(photo.naturalHeight*scale-pr.height)/2;
   ctx.drawImage(photo,(pointer.x-pr.left-span/2+ox)/scale,(pointer.y-pr.top-span/2+oy)/scale,span/scale,span/scale,0,0,image.width,image.height);
  }
  if(!event.detail?.renderMagnifier(frame,{x,y,viewWidth:r.width,viewHeight:r.height,diameter,zoom:4}))return hide();
  ctx.drawImage(frame,0,0);
  lens.style.left=pointer.x+'px';lens.style.top=pointer.y+'px';lens.hidden=false;
 }
 button.addEventListener('click',()=>setEnabled(!enabled),{signal});
 canvas.addEventListener('pointermove',event=>{if(!enabled)return;pointer={x:event.clientX,y:event.clientY};canvas.dataset.magnifier='true';canvas.dispatchEvent(new Event('vto:presentation-change'));},{signal,passive:true});
 canvas.addEventListener('pointerleave',hide,{signal});canvas.addEventListener('vto:rendered',render,{signal});
 window.addEventListener('keydown',event=>{if(event.key==='Escape'&&enabled&&!document.querySelector('dialog:modal')){event.preventDefault();setEnabled(false);}},{signal});
 window.addEventListener('blur',hide,{signal});
 signal.addEventListener('abort',()=>{hide();button.remove();lens.remove();},{once:true});
}
