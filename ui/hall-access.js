import {icon} from './icons.js';

export function installHallAccess({root,stage,openAvatar,signal}){
 const options={signal};
 const dialog=document.getElementById('wardrobeDialog');
 const upper=document.getElementById('wardrobeUpper');
 const run=document.getElementById('run');
 const actions=[
  {key:'wardrobe',label:'옷 고르기',symbol:'shirt',open:()=>upper.click()},
  {key:'avatar',label:'체형 바꾸기',symbol:'person',open:openAvatar},
 ];
 const access=document.createElement('nav');access.className='hall-access';access.setAttribute('aria-label','옷장과 체형');access.tabIndex=0;
 access.innerHTML='<span class="wardrobe-hotspot" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8" stroke="var(--hotspot-shadow)" stroke-width="1.5"/><circle cx="12" cy="12" r="6.5" stroke="var(--hotspot-highlight)" stroke-width=".9"/><circle cx="12" cy="12" r="1.7" fill="var(--hotspot-brass)"/></svg></span><div id="hallAccessOptions" class="hall-access-options"></div>';
 const menu=access.querySelector('.hall-access-options');
 let hovered=false,keyboard=false,dismissed=false,restoreFocus=false;
 function open(action,event){
  if(dialog.open||run.disabled||(action.key==='wardrobe'&&upper.disabled))return;
  action.open();
  if(!dialog.open)return;
  restoreFocus=event.isTrusted;
  hovered=false;keyboard=false;dismissed=true;
  sync();
 }
 for(const action of actions){
  const button=document.createElement('button');button.type='button';button.dataset.hallObject=action.key;
  button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-controls',dialog.id);
  button.innerHTML=icon(action.symbol)+'<span>'+action.label+'</span>';
  button.addEventListener('click',event=>open(action,event),options);
  menu.append(button);
 }
 function sync(){
  const expanded=!dismissed&&(hovered||keyboard);access.dataset.expanded=String(expanded);
  access.hidden=document.body.dataset.atelierScreen==='shop'||root.dataset.walking==='true'||dialog.open;
  for(const button of menu.children)button.disabled=run.disabled||(button.dataset.hallObject==='wardrobe'&&upper.disabled);
 }
 access.addEventListener('pointerenter',()=>{hovered=true;dismissed=false;sync();},options);
 access.addEventListener('pointerleave',()=>{hovered=false;keyboard=false;sync();},options);
 access.addEventListener('click',event=>{if(!event.target.closest('.hall-access-options'))open(actions[0],event);},options);
 access.addEventListener('focusin',event=>{keyboard=event.target.matches(':focus-visible');dismissed=false;sync();},options);
 access.addEventListener('focusout',()=>queueMicrotask(()=>{keyboard=access.matches(':focus-visible')||!!access.querySelector(':focus-visible');sync();}),options);
 access.addEventListener('keydown',event=>{if(event.target===access&&['Enter',' '].includes(event.key)){event.preventDefault();open(actions[0],event);return;}if(event.key==='Escape'){hovered=false;keyboard=false;dismissed=true;sync();}},options);
 dialog.addEventListener('close',()=>{
  sync();
  if(restoreFocus&&!access.hidden&&!document.querySelector('dialog:modal'))access.focus({preventScroll:true});
  restoreFocus=false;
 },options);
 stage.append(access);
 const observer=new MutationObserver(sync);
 observer.observe(document.body,{attributeFilter:['data-atelier-screen']});
 observer.observe(root,{attributeFilter:['data-walking']});
 observer.observe(dialog,{attributeFilter:['open']});
 for(const source of [run,upper])observer.observe(source,{attributeFilter:['disabled']});
 signal.addEventListener('abort',()=>{observer.disconnect();access.remove();},{once:true});
 sync();
}
