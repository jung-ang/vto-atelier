import {setAssetImage} from '../shared/io/asset-store.js';
import {installHallAccess} from './hall-access.js';
import {installMagnifier} from './magnifier.js';
import {cameraMatrix} from '../render/camera-matrix.js';
import {installHallControls} from './hall-controls.js';
import {resetActorView,getActiveCamera,setPresentationTurntable,presentationView,setStudioUpperView,hasStudioUpperBounds} from '../render/control.js';
import {createTurntable} from '../render/turntable.js';
import {selectLightEnvironment} from '../render/presentation-lights.js';
import {icon} from './icons.js';

export function mountHall(root,{openAvatar}){
 const canvas=document.getElementById('view');
 const oldLabel=canvas.getAttribute('aria-label'),abort=new AbortController(),options={signal:abort.signal};
 canvas.setAttribute('aria-label','3D 착장. 우클릭 드래그 또는 방향키로 회전.');
 const stage=document.createElement('div');stage.className='hall-photo-stage';stage.style.overflow='hidden';
 const photo=document.createElement('img');photo.className='hall-photo';setAssetImage(photo,new URL('./assets/hybrid/room.webp',import.meta.url));photo.alt='';photo.draggable=false;
 const shadow=document.createElement('div');shadow.className='hall-photo-shadow';shadow.setAttribute('aria-hidden','true');
 stage.append(photo,shadow,canvas);document.getElementById('studioCanvasMount').append(stage);
                                                                   
 function placeShadow(){
  const width=stage.clientWidth,height=stage.clientHeight;if(!width||!height||root.dataset.upperView==='true')return;
  const m=cameraMatrix(presentationView(getActiveCamera()||{}),width,height);
  const project=(x,y,z)=>{const w=m[3]*x+m[7]*y+m[11]*z+m[15];return [(m[0]*x+m[4]*y+m[8]*z+m[12])/w*.5+.5,.5-(m[1]*x+m[5]*y+m[9]*z+m[13])/w*.5];};
  const center=project(0,0,0),left=project(-.35,0,0),right=project(.35,0,0),span=Math.abs(right[0]-left[0])*width;
  Object.assign(shadow.style,{left:center[0]*100+'%',top:center[1]*100+'%',width:span+'px',height:span*.22+'px'});
 }
 const shadowResize=new ResizeObserver(placeShadow);shadowResize.observe(stage);
 abort.signal.addEventListener('abort',()=>shadowResize.disconnect(),{once:true});

 installHallControls({signal:abort.signal});
 installMagnifier({root,canvas,photo,signal:abort.signal});
 const magnifierButton=document.getElementById('studioMagnifier');
 const upperButton=document.createElement('button');upperButton.id='studioUpperView';upperButton.type='button';
 upperButton.setAttribute('aria-controls','studioCanvasMount');upperButton.innerHTML=icon('expand')+'<span>상의 확대</span>';
 magnifierButton.before(upperButton);
 let upperView=false;
 document.getElementById('studioFront').onclick=()=>resetActorView(canvas);
 const rotate=document.createElement('button');rotate.id='studioAutoRotate';rotate.type='button';
 rotate.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M20 7v5h-5M4 17v-5h5M19 12a7 7 0 0 0-12-5M5 12a7 7 0 0 0 12 5"/></svg><span>자동 회전</span>';
 document.getElementById('studioFront').before(rotate);
 const turntable=createTurntable(canvas,getActiveCamera,{signal:abort.signal,
  blocked:()=>document.body.dataset.ui!=='studio'||document.body.dataset.atelierScreen==='shop'||document.getElementById('run')?.disabled||!!document.querySelector('dialog[open]'),
  onChange:enabled=>{rotate.setAttribute('aria-pressed',String(enabled));rotate.title=enabled?'자동 회전 멈추기':'자동 회전 시작';}
 });
 setPresentationTurntable(turntable);rotate.addEventListener('click',()=>turntable.setEnabled(!turntable.enabled),options);
 abort.signal.addEventListener('abort',()=>{setPresentationTurntable(null);rotate.remove();},{once:true});

 installHallAccess({root,stage,openAvatar,signal:abort.signal});
                                                                           
                                                                             
 const heatmap=document.getElementById('studioHeatmap');
 const walk=document.getElementById('studioWalk');
 const walkingPhotos={park:new URL('./assets/hybrid/park.webp',import.meta.url).href,city:new URL('./assets/hybrid/city.webp',import.meta.url).href,resort:new URL('./assets/hybrid/amusement-park.png',import.meta.url).href};
 let walkingPlace='resort';
 const placePicker=document.createElement('div');placePicker.className='walking-place-picker';placePicker.hidden=true;
 placePicker.innerHTML=`<div role="group" aria-label="산책 장소 선택"><button type="button" data-walking-place="city" aria-pressed="${walkingPlace==='city'}"><img data-asset-src="${walkingPhotos.city}" alt=""><span>도심</span></button><button type="button" data-walking-place="park" aria-pressed="${walkingPlace==='park'}"><img data-asset-src="${walkingPhotos.park}" alt=""><span>공원</span></button><button type="button" data-walking-place="resort" aria-pressed="${walkingPlace==='resort'}"><img data-asset-src="${walkingPhotos.resort}" alt=""><span>유원지</span></button></div>`;
 for(const image of placePicker.querySelectorAll('[data-asset-src]'))setAssetImage(image,image.dataset.assetSrc);
 document.querySelector('.studio-sill').append(placePicker);
 for(const button of placePicker.querySelectorAll('button'))button.addEventListener('click',()=>{
  walkingPlace=button.dataset.walkingPlace;
  for(const choice of placePicker.querySelectorAll('button'))choice.setAttribute('aria-pressed',String(choice===button));
  syncBackdrop();
 },options);
 abort.signal.addEventListener('abort',()=>placePicker.remove(),{once:true});
 const roomPhoto=new URL('./assets/hybrid/room.webp',import.meta.url).href,mirrorPhoto=new URL('./assets/hybrid/mirror.webp',import.meta.url).href;
 const mirrorPreload=new Image();setAssetImage(mirrorPreload,mirrorPhoto);
 const backdropSettings={x:-2.9,y:5.8,zoom:112};
 function syncBackdrop(){
  const walking=walk.getAttribute('aria-pressed')==='true';
  root.dataset.walking=String(walking);
  const active=!walking&&heatmap.getAttribute('aria-pressed')==='true';
  const upperAvailable=!walking&&!active&&hasStudioUpperBounds();
  if(!upperAvailable)upperView=false;
  const changed=(root.dataset.upperView==='true')!==upperView;
  root.dataset.upperView=String(upperView);
  setStudioUpperView(upperView?canvas:null);
  upperButton.querySelector('span').textContent=upperView?'전체 보기':'상의 확대';
  upperButton.disabled=!upperAvailable||document.getElementById('run').disabled;
  const next=walking?walkingPhotos[walkingPlace]:active?mirrorPhoto:roomPhoto;setAssetImage(photo,next);
  const lightChanged=selectLightEnvironment(walking?walkingPlace:upperView?'inspection':'room');
  if(lightChanged)canvas.dispatchEvent(new Event('vto:light-environment'));
  if(changed||lightChanged)canvas.dispatchEvent(new Event('vto:presentation-change'));
  placePicker.hidden=!walking;
                                                                           
                                                                          
  photo.style.transformOrigin='center';
  photo.style.transform=active?`translate(${backdropSettings.x}%,${backdropSettings.y}%) scale(${backdropSettings.zoom/100})`:'';
 }
 upperButton.addEventListener('click',()=>{upperView=!upperView;syncBackdrop();},options);
 window.addEventListener('keydown',event=>{
  if(event.key!=='Escape'||event.defaultPrevented||!upperView||document.querySelector('dialog:modal'))return;
  event.preventDefault();upperView=false;syncBackdrop();upperButton.focus({preventScroll:true});
 },options);
 const backdropObserver=new MutationObserver(syncBackdrop);
 for(const control of [heatmap,walk])backdropObserver.observe(control,{attributes:true,attributeFilter:['aria-pressed']});
 backdropObserver.observe(document.getElementById('run'),{attributes:true,attributeFilter:['disabled']});syncBackdrop();
 abort.signal.addEventListener('abort',()=>{backdropObserver.disconnect();setStudioUpperView(null);upperButton.remove();},{once:true});
 const unmount=new MutationObserver(()=>{
  if(root.isConnected)return;unmount.disconnect();abort.abort();
  if(oldLabel===null)canvas.removeAttribute('aria-label');else canvas.setAttribute('aria-label',oldLabel);
 });
 unmount.observe(document.body,{attributes:true,attributeFilter:['data-ui']});
}
