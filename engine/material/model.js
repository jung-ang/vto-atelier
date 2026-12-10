 
 
const positive=positiveCoordX=>Number.isFinite(positiveCoordX)&&positiveCoordX>0;
const clamp=(clampVertex,clampFirst,clampSecond)=>Math.max(clampFirst,Math.min(clampSecond,clampVertex));
export const DEFAULT_DENSITY=0.3;
export function directionalProperties(materialData={}){
 const {stretchU:directionalPropertiesStretchU,stretchV:directionalPropertiesStretchV,shear:directionalPropertiesShear,shearRight:directionalPropertiesShearRight,shearLeft:directionalPropertiesShearLeft,compression:directionalPropertiesCompression,thresholdU:directionalPropertiesThresholdU,thresholdV:directionalPropertiesThresholdV,damping:directionalPropertiesDamping}=materialData;
 if((![directionalPropertiesStretchU,directionalPropertiesStretchV,directionalPropertiesShear].every(positive)||![directionalPropertiesThresholdU,directionalPropertiesThresholdV].every(modelVertex=>Number.isFinite(modelVertex)&&modelVertex>=0&&modelVertex<1))||!Number.isFinite(directionalPropertiesCompression)||directionalPropertiesCompression<0||!Number.isFinite(directionalPropertiesDamping)||directionalPropertiesDamping<0)return null;
 const directionalPropertiesRight=directionalPropertiesShearRight??2*directionalPropertiesShear,directionalPropertiesLeft=directionalPropertiesShearLeft??2*directionalPropertiesShear;
 if(!positive(directionalPropertiesRight)||!positive(directionalPropertiesLeft))return null;
 const directionalPropertiesMean=(directionalPropertiesThresholdU+directionalPropertiesThresholdV)*.5;
 return {k:[directionalPropertiesStretchU,directionalPropertiesStretchV,directionalPropertiesRight,directionalPropertiesLeft],compression:directionalPropertiesCompression,threshold:[directionalPropertiesThresholdU,directionalPropertiesThresholdV,directionalPropertiesMean,directionalPropertiesMean],damping:directionalPropertiesDamping};
}
export function panelPhysical(materialData={}){
 const panelPhysicalValidDensity=positive(materialData.density)&&materialData.density>=1e-6&&materialData.density<=100;
 return {density:panelPhysicalValidDensity?materialData.density:DEFAULT_DENSITY,densitySource:panelPhysicalValidDensity?'garment':'default',thickness:Number.isFinite(materialData.thickness)?clamp(materialData.thickness,.0001,.005):.0005,friction:Number.isFinite(materialData.friction)?clamp(materialData.friction,0,.95):.03,directional:directionalProperties(materialData)};
}
export function edgeMaterialScale(materialData={},edgeMaterialScaleKind=0){
 const ratio=(fieldValue,ratioBase)=>positive(fieldValue)?clamp(fieldValue/ratioBase,.15,6):1;
 if(edgeMaterialScaleKind===4)return 1;
 if(edgeMaterialScaleKind===2)return ratio(materialData.shear,5000)*ratio(materialData.bendU,100);
 if(edgeMaterialScaleKind===1)return ratio(materialData.shear,5000);
 return Math.sqrt(ratio(materialData.stretchU,100000)*ratio(materialData.stretchV,100000));
}
