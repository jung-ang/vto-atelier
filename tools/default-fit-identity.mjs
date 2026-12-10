import {physicsSettings} from '../simulation/runtime-settings.js';
import {fittedIdentity} from '../shared/io/fitted-state.js';
import {DEFAULTS} from '../garment/wardrobe.js';
export const defaultControls={substeps:{value:'10'},materialResponse:{value:'linear'},contactRounds:{value:'1'},clothContactRounds:{value:'1'},clothContact:{checked:true},selfContact:{checked:true},clothEdgeCCD:{checked:false},timeControl:{value:'adaptive'}};
export const defaultPlacement={simulationSpacing:'20',sourceMaterial:'garment',constraintModel:'triangle',dispatchPlacement:'auto',initialPlacementGuard:true,pantsHem:'.3',legHem:'.42',aPose:true};
export function defaultFitIdentity(avatar,mesh){
 return fittedIdentity(avatar,mesh,DEFAULTS,physicsSettings(id=>defaultControls[id],new URL('http://localhost/')),defaultPlacement);
}
