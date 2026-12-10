import {TORSO_MODE,TORSO_RANGE,torsoGradient} from '../render/strain-map/torso.js';

export function setupStrainMap(container){
 const section=document.createElement('section');
 section.className='setting-group';
 section.innerHTML=`<h3>변형률</h3>
 <label><input id="strainEnabled" type="checkbox"> 색상 표시</label>
 <div role="img" aria-label="몸통 둘레 방향 신장률 0에서 ${TORSO_RANGE}%">
 <div data-strip style="height:10px;border-radius:4px"></div>
 <div style="display:flex;justify-content:space-between"><span>0%</span><span>${TORSO_RANGE/2}%</span><span>+${TORSO_RANGE}%</span></div></div>`;
 section.querySelector('[data-strip]').style.background=torsoGradient;
 container.append(section);
}

export function strainSettings(get){
 return {enabled:get('strainEnabled').checked,mode:TORSO_MODE,range:TORSO_RANGE};
}
