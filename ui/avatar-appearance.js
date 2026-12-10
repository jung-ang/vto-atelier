import {AVATAR_APPEARANCE_DEFAULTS,AVATAR_COLOR_PRESETS,normalizeAvatarAppearance} from '../shared/avatar-appearance.js';

export function setupAvatarAppearance(setupAvatarAppearanceParent,setupAvatarAppearanceInitial,setupAvatarAppearanceOnChange){
 let fieldValue=normalizeAvatarAppearance(setupAvatarAppearanceInitial);
 const sectionElement=document.createElement('section');sectionElement.className='setting-group';sectionElement.id='avatarAppearance';
 sectionElement.innerHTML='<h3>색상 · 질감</h3><label for="avatarColorPreset">색상</label><select id="avatarColorPreset"></select><div class="avatar-palette" role="group" aria-label="마네킹 색상"></div><label for="avatarColor">직접 선택</label><div class="avatar-custom-color"><input id="avatarColor" type="color"><output id="avatarColorValue" for="avatarColor"></output></div><label for="avatarRoughness">무광 <output id="avatarRoughnessValue" for="avatarRoughness"></output></label><input id="avatarRoughness" type="range" min="0" max="100" step="1"><label for="avatarSpecular">광택 <output id="avatarSpecularValue" for="avatarSpecular"></output></label><input id="avatarSpecular" type="range" min="0" max="100" step="1"><div class="buttons"><button id="avatarAppearanceReset" type="button">색상·질감 초기화</button></div>';
 setupAvatarAppearanceParent.prepend(sectionElement);
 const $=valueIdentifier=>sectionElement.querySelector('#'+valueIdentifier),setupAvatarAppearancePreset=$('avatarColorPreset');
 for(const [aVATARCOLORPRESETSItem,aVATARCOLORPRESETSItem2]of AVATAR_COLOR_PRESETS)setupAvatarAppearancePreset.add(new Option(aVATARCOLORPRESETSItem2,aVATARCOLORPRESETSItem));
 setupAvatarAppearancePreset.add(new Option('직접 선택','custom'));
 const swatches=[];
 for(const [color,name]of AVATAR_COLOR_PRESETS){
  const button=document.createElement('button');button.type='button';button.className='avatar-swatch';button.style.setProperty('--swatch-color',color);button.setAttribute('aria-label',name);button.title=name;button.onclick=()=>commit({color});
  sectionElement.querySelector('.avatar-palette').append(button);swatches.push({button,color});
 }
 function sync(){
  $('avatarColor').value=fieldValue.color;$('avatarColorValue').value=fieldValue.color.toUpperCase();
  setupAvatarAppearancePreset.value=AVATAR_COLOR_PRESETS.some(([aVATARCOLORPRESETSItem])=>aVATARCOLORPRESETSItem===fieldValue.color)?fieldValue.color:'custom';
  for(const {button,color}of swatches)button.setAttribute('aria-pressed',String(color===fieldValue.color));
  for(const [syncIdentifier,lookupKey]of [['avatarRoughness','roughness'],['avatarSpecular','specular']]){
   const syncPercent=Math.round(fieldValue[lookupKey]*100);$(syncIdentifier).value=syncPercent;$(syncIdentifier).setAttribute('aria-valuetext',syncPercent+'%');$(syncIdentifier+'Value').value=syncPercent+'%';
  }
 }
 function commit(commitNext){fieldValue=normalizeAvatarAppearance({...fieldValue,...commitNext});sync();setupAvatarAppearanceOnChange({...fieldValue});}
 setupAvatarAppearancePreset.onchange=()=>{if(setupAvatarAppearancePreset.value!=='custom')commit({color:setupAvatarAppearancePreset.value});};
 $('avatarColor').oninput=()=>commit({color:$('avatarColor').value});
 $('avatarRoughness').oninput=()=>commit({roughness:Number($('avatarRoughness').value)/100});
 $('avatarSpecular').oninput=()=>commit({specular:Number($('avatarSpecular').value)/100});
 $('avatarAppearanceReset').onclick=()=>commit(AVATAR_APPEARANCE_DEFAULTS);
 sync();return {get value(){return fieldValue;}};
}
