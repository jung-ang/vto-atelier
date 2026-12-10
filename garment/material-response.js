                                                               
                                                                           
export const CONSTITUTIVE_MODEL_ID='green-strain-fabric-bending-si-v2';
export function greenStrainSecant(stiffness,stretch){
 if(!(Number.isFinite(stiffness)&&stiffness>=0&&Number.isFinite(stretch)&&stretch>=0))throw Error('Invalid directional material response');
 return stretch<=1?stiffness:stiffness*stretch*(stretch+1)/2;
}
export function greenStrainTangentRatio(stretch){
 return stretch<=1?1:(3*stretch*stretch-1)/(stretch*(stretch+1));
}
