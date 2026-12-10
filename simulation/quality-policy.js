 
 
export const QUALITY_PRESETS=Object.freeze({
 low:Object.freeze({response:'linear',spacing:20,edgeCCD:false,selfContact:false}),
 medium:Object.freeze({response:'linear',spacing:20,edgeCCD:false,selfContact:true}),
 high:Object.freeze({response:'linear',spacing:20,edgeCCD:false,selfContact:true})
});
export function requestedQuality(parameters){const requestedQualityTier=parameters.get('quality');return Object.hasOwn(QUALITY_PRESETS,requestedQualityTier)?requestedQualityTier:parameters.get('materialResponse')==='source'?'high':'medium';}
