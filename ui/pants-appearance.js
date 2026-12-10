 
export function setupPantsAppearance(setupPantsAppearanceHost){
 let savedState={};try{savedState=JSON.parse(localStorage.getItem('vto.pantsAppearance.v1')||'{}')||{};}catch{}
 const sectionElement=document.createElement('section');sectionElement.className='setting-group';sectionElement.id='pantsAppearance';
 sectionElement.innerHTML='<h3>바지 원단</h3><label for="pantsStyle">재질 선택</label><select id="pantsStyle"><option value="0">기본 · 단색</option><option value="1">인디고 데님</option><option value="2">워시드 데님</option><option value="3">블랙 데님</option><option value="4">샌드 치노</option></select><label><input id="pantsCustomColor" type="checkbox"> 선택한 색상 적용</label><label for="pantsColor">색상 직접 선택</label><input id="pantsColor" type="color"><div aria-label="바지 기본 색상" style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0"></div><small>바지 색상·질감</small>';
 const setupPantsAppearanceStyle=sectionElement.querySelector('#pantsStyle');setupPantsAppearanceStyle.value=['0','1','2','3','4'].includes(savedState.style)?savedState.style:'0';
 const setupPantsAppearancePicker=sectionElement.querySelector('#pantsColor'),isEnabled=sectionElement.querySelector('#pantsCustomColor'),setupPantsAppearancePalette=sectionElement.querySelector('div');
 setupPantsAppearancePicker.value=/^#[0-9a-f]{6}$/i.test(savedState.color)?savedState.color:'#34465c';isEnabled.checked=savedState.enabled!==false;
 function sync(){setupPantsAppearancePicker.disabled=!isEnabled.checked;for(const childrenItem of setupPantsAppearancePalette.children)childrenItem.setAttribute('aria-pressed',String(isEnabled.checked&&setupPantsAppearancePicker.value===childrenItem.dataset.color));try{localStorage.setItem('vto.pantsAppearance.v1',JSON.stringify({color:setupPantsAppearancePicker.value,enabled:isEnabled.checked,style:setupPantsAppearanceStyle.value}));}catch{}}
 for(const [entryName,colorValue]of [['네이비','#34465c'],['차콜','#414449'],['블랙','#24262a'],['베이지','#b2a18a'],['올리브','#60664e']]){
  const buttonElement=document.createElement('button');buttonElement.type='button';buttonElement.textContent=entryName;buttonElement.dataset.color=colorValue;buttonElement.title=entryName;buttonElement.style.cssText='border-left:8px solid '+colorValue+';padding:6px 10px';buttonElement.onclick=()=>{setupPantsAppearancePicker.value=colorValue;isEnabled.checked=true;sync();setupPantsAppearancePicker.dispatchEvent(new Event('input',{bubbles:true}));};setupPantsAppearancePalette.append(buttonElement);
 }
 setupPantsAppearanceStyle.addEventListener('change',()=>{
  const pantsAppearanceColors=['#34465c','#283f60','#667f96','#303236','#a99475'];
  setupPantsAppearancePicker.value=pantsAppearanceColors[Number(setupPantsAppearanceStyle.value)];isEnabled.checked=true;sync();
  setupPantsAppearancePicker.dispatchEvent(new Event('input',{bubbles:true}));
 });
 setupPantsAppearancePicker.addEventListener('input',sync);isEnabled.addEventListener('change',sync);sync();setupPantsAppearanceHost.append(sectionElement);
}
