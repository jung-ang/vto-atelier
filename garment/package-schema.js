                                                                       
                                                                            
                                                                           
export const FORMAT='VTO-GARMENT';
export const VERSION=1;
export const RIG_REGIONS=['','Body_R','Body_L','Arm_R','Arm_L','Wrist_R','Wrist_L','Neck_R','Neck_L','Head_R','Head_L','Leg_R','Leg_L','Foot_R','Foot_L'];
export const CHANNELS={0:'color',4:'normal',11:'roughness',12:'metallic',99:'opacity'};
export const RECORDS={
 simulation:{frameTime:'stepSeconds',cgIterations:'iterationLimit',finishMode:'terminationMode',givenResidual:'residualLimit',solidProximity:'bodyProximity',solidTriangleToClothVertex:'bodyFaceContacts',solidVertexToClothTriangle:'bodyVertexContacts',selfIterations:'selfContactPasses',substeps:'substepCount',threads:'workerCount'},
 placement:{B:'transform',height:'relativeHeight',arc:'circumferencePosition',offset:'clearanceMM',mode:'wrapMode',angle:'rotationDegrees',rx:'mirrorHorizontal',ry:'mirrorVertical',ref:'referenceEdge'},
 physics:{friction:'surfaceFriction',stretchU:'warpStiffness',stretchV:'weftStiffness',shear:'shearStiffness',bendU:'warpBending',bendV:'weftBending',bendVExtended:'extendedWeftBending',shearLeft:'leftShearStiffness',shearRight:'rightShearStiffness',bendShearLeft:'leftBiasBending',bendShearRight:'rightBiasBending',bucklingU:'warpBuckling',bucklingV:'weftBuckling',compression:'compressionStiffness',thresholdU:'warpCompressionLimit',thresholdV:'weftCompressionLimit',damping:'velocityDamping',thickness:'thicknessMeters',density:'areaDensity'},
 response:{exponential:'useExponential',eband:'elasticBand',exponents:'powers'},
 surface:{opacity:'coverage',opacityMode:'coverageMode',alphaCutoff:'coverageCutoff',reflection:'reflectionStrength',specularColor:'highlightColor',normalStrength:'normalScale',color:'baseColor',surfaceRoughness:'finishRoughness',roughness:'diffuseRoughness',metalness:'metallicWeight',specular:'highlightStrength'},
 texture:{size:'physicalSizeMM',translation:'offsetMM',angle:'rotationDegrees',repeat:'tile',intensity:'strength',colorInverted:'invert',alphaMode:'coverageChannel'},
 ornament:{anchor:'attachmentUV',side:'orientation',edge:'tangentUV',local:'localPositions',indices:'triangles'},
};
export function readRecord(value,type,extra=[]){
 if(value==null)return value;
 if(typeof value!=='object'||Array.isArray(value)||ArrayBuffer.isView(value))throw Error('Invalid garment '+type);
 const fields=RECORDS[type],allowed=new Set([...Object.values(fields),...extra]);
 for(const key of Object.keys(value))if(!allowed.has(key))throw Error('Unknown garment '+type+' field: '+key);
 const result={};for(const [runtime,file]of Object.entries(fields))if(Object.hasOwn(value,file))result[runtime]=value[file];
 return result;
}
