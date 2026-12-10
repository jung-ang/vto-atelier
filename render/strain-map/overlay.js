                                                                         
export const HEATMAP_THRESHOLD=10;
export const HEATMAP_OPAQUE=14;
export const HEATMAP_THRESHOLD_EPSILON=.0001;
export const heatmapVisible=value=>Number.isFinite(value)&&Math.abs(value)>HEATMAP_THRESHOLD+HEATMAP_THRESHOLD_EPSILON;
export function heatmapOpacity(value){
 if(!Number.isFinite(value))return 0;
 const t=Math.max(0,Math.min(1,(Math.abs(value)-HEATMAP_THRESHOLD)/(HEATMAP_OPAQUE-HEATMAP_THRESHOLD)));
 return t*t*(3-2*t);
}
