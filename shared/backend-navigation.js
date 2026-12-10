import {settingsURL,setSettings} from './runtime-settings.js';


import {QUALITY_PRESETS} from '../simulation/quality-policy.js';
export const DEFAULT_AVATAR_ASSET='maker-default.man';
export const BACKEND_CONTROLS=['materialResponse','substeps','sourceMaterial','constraintModel','initialPlacementGuard','dispatchPlacement','pantsHem','legHem','timeControl','clothContactRounds','contactRounds','clothContact','selfContact','clothEdgeCCD','aPose'];
const checks=new Set(['initialPlacementGuard','clothContact','selfContact','clothEdgeCCD','aPose']);
export function restoreBackendControls(restoreBackendControlsControl,linkAddress){const settingsURLSearchParams=settingsURL(linkAddress).searchParams;for(const bACKENDCONTROLSItem of BACKEND_CONTROLS){if(!settingsURLSearchParams.has(bACKENDCONTROLSItem))continue;const restoreBackendControlsComponent=restoreBackendControlsControl(bACKENDCONTROLSItem),fieldValue=settingsURLSearchParams.get(bACKENDCONTROLSItem);if(checks.has(bACKENDCONTROLSItem))restoreBackendControlsComponent.checked=fieldValue==='1';else restoreBackendControlsComponent.value=fieldValue;}const restoreBackendControlsTier=settingsURLSearchParams.get('quality'),restoreBackendControlsProfile=Object.hasOwn(QUALITY_PRESETS,restoreBackendControlsTier)?QUALITY_PRESETS[restoreBackendControlsTier]:null;if(restoreBackendControlsProfile){restoreBackendControlsControl('materialResponse').value=restoreBackendControlsProfile.response;if(!settingsURLSearchParams.has('clothEdgeCCD'))restoreBackendControlsControl('clothEdgeCCD').checked=restoreBackendControlsProfile.edgeCCD;if(!settingsURLSearchParams.has('selfContact'))restoreBackendControlsControl('selfContact').checked=restoreBackendControlsProfile.selfContact;}}
export function selectionFromURL(selectionFromURLDefaults,selectionFromURLCatalog,linkAddress){const settingsURLSearchParams=settingsURL(linkAddress).searchParams,computedResult={...selectionFromURLDefaults};for(const entryKey of Object.keys(selectionFromURLDefaults))if(settingsURLSearchParams.has(entryKey)){const value=settingsURLSearchParams.get(entryKey),selectionFromURLIdentifier=value;if(selectionFromURLIdentifier==='none')computedResult[entryKey]=null;else if(selectionFromURLCatalog.some(catalogItem=>catalogItem.id===selectionFromURLIdentifier))computedResult[entryKey]=selectionFromURLIdentifier;}return computedResult;}
export function avatarFromURL(linkAddress){const fieldValue=settingsURL(linkAddress).searchParams.get('avatar');return fieldValue&&/^[^/\\?#]+\.man$/i.test(fieldValue)?fieldValue:DEFAULT_AVATAR_ASSET;}


export function rememberControlSettings(rememberControlSettingsControl){
 if(!globalThis.document)return;
 document.addEventListener('change',inputEvent=>{const backendNavigationIdentifier=inputEvent.target?.id;if(!BACKEND_CONTROLS.includes(backendNavigationIdentifier))return;setSettings({[backendNavigationIdentifier]:checks.has(backendNavigationIdentifier)?String(+rememberControlSettingsControl(backendNavigationIdentifier).checked):rememberControlSettingsControl(backendNavigationIdentifier).value});});
}
