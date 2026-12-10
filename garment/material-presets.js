 
 
export const PANTS_PRESETS=Object.freeze({
 cotton:Object.freeze([2e-8,3e-8,4e-7]),
 silk:Object.freeze([1.5e-7,1e-7,8e-6])
});
export function simulationMaterial(deltaSeconds,simulationMaterialSlot,simulationMaterialPantsPreset='cotton'){
 if(!(deltaSeconds>0&&Number.isFinite(deltaSeconds)))throw Error('Invalid simulation time interval');
 const lookupKey=simulationMaterialSlot==='lower'?simulationMaterialPantsPreset:'cotton';
 if(!PANTS_PRESETS[lookupKey])throw Error('Unknown trousers material preset: '+lookupKey);
 return new Float32Array([deltaSeconds,...PANTS_PRESETS[lookupKey]]);
}
