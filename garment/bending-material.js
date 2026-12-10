                                                                   
                                                                         
                                                                              
                                                                      
export function thinSheetRigidity(material,edgeX,edgeY,grainDegrees=0){
 const {stretchU:su,stretchV:sv,shear:g,thickness:t}=material||{};
 if(![su,sv,g,t].every(x=>Number.isFinite(x)&&x>0))return null;
 const angle=-grainDegrees*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
 const x=c*edgeX-s*edgeY,y=s*edgeX+c*edgeY,l=Math.hypot(x,y);
 if(!(l>0))return null;
 const cu=x/l,cv=y/l,u2=cu*cu,v2=cv*cv;
 const modulus=1/(u2*u2/su+v2*v2/sv+u2*v2/g);
 return modulus*t*t/12;
}

const gramMillimetreSquaredToKgMetreSquared = 1e-3 * 1e-3 ** 2;
const fabricDirectionsInAngleOrder = [0, 2, 1, 3, 0];

export function fabricBendingRigidity(material, edgeX, edgeY, grainDegrees, membraneImportScale) {
 const samples = material?.bending?.directional;
 if (samples?.length !== 4 || !Array.from(samples).every(v => Number.isFinite(v) && v >= 0)) {
  const estimate = thinSheetRigidity(material, edgeX, edgeY, grainDegrees);
  return estimate === null ? null : estimate * membraneImportScale;
 }
 if ((!edgeX && !edgeY) || !Number.isFinite(edgeX + edgeY + grainDegrees)) return null;
                                                                                
 const curvatureAngle = Math.atan2(edgeX, -edgeY) - grainDegrees * Math.PI / 180;
 const halfTurn = curvatureAngle / Math.PI;
 const sector = (halfTurn - Math.floor(halfTurn)) * 4;
 const lower = Math.min(3, Math.floor(sector));
 const fraction = sector - lower;
 const a = samples[fabricDirectionsInAngleOrder[lower]];
 const b = samples[fabricDirectionsInAngleOrder[lower + 1]];
 return (a + fraction * (b - a)) * gramMillimetreSquaredToKgMetreSquared;
}

                                                                                
export function isometricBendingCoefficient(first,second,area0,area1){
 if(first===null||second===null)return null;
 if(!(area0>0&&area1>0))throw Error('Invalid bending geometry');
 return 3*((first+second)/2)/(area0+area1);
}
