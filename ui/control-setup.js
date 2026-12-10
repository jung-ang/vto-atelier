import {settingsParams} from '../shared/runtime-settings.js';
import {setupStrainMap} from './strain-map.js';
import {setupQualitySelection} from './quality-selection.js';
import {setupPantsAppearance} from './pants-appearance.js';

export function setupControls(setupControlsValue) {
 setupStrainMap(setupControlsValue('page-display'));
 setupPantsAppearance(setupControlsValue('page-garment'));
 setupQualitySelection(setupControlsValue);
 const labelElement=document.createElement('label');labelElement.textContent='시간 간격';const selectElement=document.createElement('select');selectElement.id='timeControl';selectElement.add(new Option('자동','adaptive'));selectElement.add(new Option('고정','fixed'));selectElement.value=settingsParams().get('timeControl')==='fixed'?'fixed':'adaptive';setupControlsValue('substeps').after(labelElement,selectElement);

const meshSpacing=document.createElement('input');meshSpacing.type='hidden';meshSpacing.id='simulationSpacing';meshSpacing.value='20';setupControlsValue('substeps').before(meshSpacing);
const labelElement2=document.createElement('label');labelElement2.htmlFor='clothContactRounds';labelElement2.textContent='의상 충돌 반복';
const selectElement2=document.createElement('select');selectElement2.id='clothContactRounds';
for(const setupControlsRounds of [1,2,3])selectElement2.add(new Option(String(setupControlsRounds),String(setupControlsRounds)));
setupControlsValue('contactRefresh').after(labelElement2,selectElement2);

}
