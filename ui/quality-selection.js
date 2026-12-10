import {settingsURL,settingsParams,saveSettingsURL} from '../shared/runtime-settings.js';
import {QUALITY_PRESETS,requestedQuality} from '../simulation/quality-policy.js';

export function setupQualitySelection(control){
 const tier=document.createElement('select');
 tier.id='qualityTier';
 for(const [value,text] of [['low','하 · 빠른 미리보기'],['medium','중 · 기본 착장'],['high','상 · 겹침 보정']]){
  tier.add(new Option(text,value));
 }
 tier.value=requestedQuality(settingsParams());
 const label=document.createElement('label');
 label.htmlFor=tier.id;
 label.textContent='착장 품질';
 const response=document.createElement('select');
 response.id='materialResponse';
 response.hidden=true;
 for(const value of ['linear','source'])response.add(new Option(value,value));
 const edges=control('clothEdgeCCD'),selfContact=control('selfContact');
 function applyPreset(){
  const preset=QUALITY_PRESETS[tier.value];
  edges.checked=preset.edgeCCD;
  selfContact.checked=preset.selfContact;
  response.value=preset.response;
 }
 applyPreset();
 tier.addEventListener('change',()=>{
  applyPreset();
  response.dispatchEvent(new Event('change',{bubbles:true}));
 });
 response.addEventListener('change',()=>{
  const url=settingsURL();
  url.searchParams.set('quality',tier.value);
  url.searchParams.set('clothEdgeCCD',String(+edges.checked));
  url.searchParams.set('selfContact',String(+selfContact.checked));
  saveSettingsURL(url);
 });
 control('substeps').before(label,tier,response);
}
