import {rememberControlSettings} from '../shared/backend-navigation.js';
import {studioUI} from './studio.js';
import {icon} from './icons.js';
import {setupControls} from './control-setup.js';
import {setupAvatarAppearance} from './avatar-appearance.js';

const $=id=>document.getElementById(id);
const cache=new Map();
const slotControls={inner:'wardrobeUpper',lower:'wardrobeLower'};
let locked=false,studio;
const controls=document.createElement('div');
controls.hidden=true;
controls.innerHTML=`<button id="run" title="물리 시뮬레이션 시작 / 일시정지"></button>
<button id="reset" title="초기 상태로 되돌리기" data-icon="reset"></button>
<button id="walk" title="보행 시뮬레이션" data-icon="motion"></button>
<button id="defaultAvatar" title="기본 아바타·의류·모션 불러오기"></button>
<button id="wardrobeUpper" data-slot="inner" class="wardrobe-card empty" aria-haspopup="dialog"></button>
<button id="wardrobeLower" data-slot="lower" class="wardrobe-card empty" aria-haspopup="dialog"></button>
<input id="sourceColor" type="checkbox" checked>
<input id="sourceTextures" type="checkbox" checked>
<select id="dispatchPlacement"><option value="auto">자동</option></select>
<input id="pantsHem" type="number" min=".03" max=".6" step=".01" value=".3">
<input id="legHem" type="number" min=".2" max="1.5" step=".01" value=".42">
<input id="aPose" type="checkbox" checked>
<select id="substeps"><option>1</option><option>2</option><option>5</option><option selected>10</option><option>20</option></select>
<select id="contactRounds"><option selected>1</option><option>2</option><option>3</option></select>
<select id="contactRefresh"><option selected>1</option><option>2</option><option>3</option></select>
<select id="constraintModel"><option value="triangle" selected>삼각형 4방향</option><option value="edge">기존 거리 제약</option></select>
<select id="sourceMaterial"><option value="garment" selected>면적 × 의류 밀도</option><option value="preset">기존 정규화 질량</option></select>
<input id="pinchingEnabled" type="checkbox" checked>
<input id="pinchingRadius" type="number" min="0" max="1" step=".01" value=".1">
<input id="pinchingFalloff" type="number" min=".01" max="10" step=".1" value="1">
<input id="clothContact" type="checkbox" checked>
<input id="selfContact" type="checkbox" checked>
<input id="clothEdgeCCD" type="checkbox">
<input id="initialPlacementGuard" type="checkbox" checked>
<div id="status" role="status"></div>
<div id="metrics"></div>
<span id="renderDevice"></span>
<small id="appearanceStatus"></small>
<p id="importStatus"></p>
<small id="pinchingStatus"></small>
<p id="error" role="alert"></p>
<canvas id="view" tabindex="0" aria-label="3D 의류 시뮬레이션. 우클릭 드래그로 회전, 중클릭 드래그로 이동, 휠로 확대 및 축소"></canvas>
<section id="page-display"></section><section id="page-avatar"></section><section id="page-garment"></section>`;
document.body.prepend(controls);
document.body.insertAdjacentHTML('beforeend',`<dialog id="wardrobeDialog" aria-labelledby="wardrobeDialogTitle"><div class="wardrobe-modal-head"><h2 id="wardrobeDialogTitle" hidden>의류 선택</h2><button id="wardrobeClose" type="button" aria-label="닫기">닫기</button></div><div id="wardrobeOptions"></div><p id="wardrobeDialogStatus" role="status"></p></dialog>`);
const canvas=$('view');
const sceneLighting=Object.freeze({enabled:true});
let preferences={};
try{preferences=JSON.parse(localStorage.getItem('vto.workspace.v1'))||{};}catch{}
const avatarAppearance=setupAvatarAppearance($('page-avatar'),preferences.avatarAppearance,value=>{
 preferences.avatarAppearance=value;
 try{localStorage.setItem('vto.workspace.v1',JSON.stringify(preferences));}catch{}
 canvas.dispatchEvent(new Event('vto:presentation-change'));
 studio?.syncAvatarAppearance();
});
for(const id of ['avatarRoughness','avatarSpecular']) $(id).disabled=true;
setupControls($);
function control(entryName) {
  if (cache.has(entryName)) return cache.get(entryName);
  const treeNode = $(entryName); if (!treeNode) throw Error('Unknown UI control: '+entryName);
  const controlPort = {trigger:() => treeNode.click()};
  for (const lookupKey of ['value','valueAsNumber','checked','disabled','min','max','title','files']) {
    Object.defineProperty(controlPort,lookupKey,{get:()=>treeNode[lookupKey],set:fieldValue=>{treeNode[lookupKey]=fieldValue;}});
  }
  Object.defineProperties(controlPort,{
    text:{get:()=>treeNode.textContent,set:fieldValue=>{treeNode.textContent=fieldValue;}},
    active:{get:()=>treeNode.classList.contains('active'),set:fieldValue=>treeNode.classList.toggle('active',!!fieldValue)},
    visible:{get:()=>!treeNode.hidden,set:fieldValue=>{treeNode.hidden=!fieldValue;}},
    onClick:{get:()=>treeNode.onclick,set:callback=>{treeNode.onclick=callback;}},
    onChange:{get:()=>treeNode.onchange,set:callback=>{treeNode.onchange=callback;}},
    onInput:{get:()=>treeNode.oninput,set:callback=>{treeNode.oninput=callback;}},
  });
  cache.set(entryName,controlPort); return controlPort;
}
function setOptions(entryName,itemList) { $(entryName).replaceChildren(...itemList.map(listEntry => new Option(listEntry.label,String(listEntry.value)))); }
function dismissOnBackdrop(dismissOnBackdropDialog){dismissOnBackdropDialog.addEventListener('click',interfaceEntry=>{if(interfaceEntry.target!==dismissOnBackdropDialog)return;const boundingClientRect=dismissOnBackdropDialog.getBoundingClientRect();if(interfaceEntry.clientX<boundingClientRect.left||interfaceEntry.clientX>boundingClientRect.right||interfaceEntry.clientY<boundingClientRect.top||interfaceEntry.clientY>boundingClientRect.bottom)dismissOnBackdropDialog.close();});}
document.querySelectorAll('dialog').forEach(dismissOnBackdrop);

studio=studioUI.mount({element:$,icon,dismissOnBackdrop,avatarAppearance:()=>avatarAppearance.value,avatarLighting:()=>sceneLighting});
$('wardrobeClose').onclick=()=>$('wardrobeDialog').close();
export const uiBridge = {
  control,setOptions,
  optionAvailable(entryName,fieldValue,isEnabled){const interfaceOption=[...$(entryName).options].find(interfaceItem=>interfaceItem.value===fieldValue);if(interfaceOption)interfaceOption.disabled=!isEnabled;},


  viewport:{set backend(fieldValue){document.querySelectorAll('.viewport-tag').forEach(querySelectorAllItem=>querySelectorAllItem.textContent=fieldValue);},get lighting(){return sceneLighting;},get avatarMaterial(){return avatarAppearance.value;},canvas,alphaMode:'premultiplied',get clearColor(){return {r:0,g:0,b:0,a:0};}},
  get interactionLocked(){return locked;},
  set interactionLocked(fieldValue){locked=!!fieldValue;if(studio)studio.setLocked(locked);},
  wardrobe:{
    onOpen(interfaceSlot,interfaceHandler){$(slotControls[interfaceSlot]).onclick=interfaceHandler;},
    update(itemList){for(const listEntry of itemList){const interfaceCard=$(slotControls[listEntry.slot]);const asset=listEntry.asset||'';if(interfaceCard.dataset.asset!==asset)interfaceCard.dataset.asset=asset;interfaceCard.replaceChildren();interfaceCard.classList.toggle('equipped',listEntry.equipped);interfaceCard.classList.toggle('empty',listEntry.empty);
      const spanElement=document.createElement('span');spanElement.className='item-name';spanElement.textContent=listEntry.title;
      const spanElement2=document.createElement('span');spanElement2.className='item-meta';spanElement2.textContent=listEntry.meta;interfaceCard.append(spanElement,spanElement2);}},
    options(itemList){$('wardrobeOptions').replaceChildren(...itemList.map(listEntry=>{const buttonElement=document.createElement('button');buttonElement.type='button';buttonElement.className='wardrobe-choice';buttonElement.setAttribute('aria-pressed',String(listEntry.selected));const strongElement=document.createElement('strong');strongElement.textContent=listEntry.title;const smallElement=document.createElement('small');smallElement.textContent=listEntry.meta;buttonElement.append(strongElement,smallElement);buttonElement.onclick=listEntry.choose;return buttonElement;}));},
    setLocked(fieldValue){for(const valueItem of Object.values(slotControls))$(valueItem).disabled=fieldValue;for(const querySelectorAllItem of $('wardrobeOptions').querySelectorAll('button'))querySelectorAllItem.disabled=fieldValue;},
    picker:{show:()=>$('wardrobeDialog').showModal(),close:()=>$('wardrobeDialog').close(),get open(){return $('wardrobeDialog').open;}},
  },
};

rememberControlSettings(interfaceIdentifier=>document.getElementById(interfaceIdentifier));

