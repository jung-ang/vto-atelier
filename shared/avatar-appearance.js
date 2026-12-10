 
                                                                                      
                                                                        
                                                                                  
export const AVATAR_APPEARANCE_DEFAULTS=Object.freeze({color:'#b9937b',roughness:.85,specular:.2});
export const AVATAR_COLOR_PRESETS=Object.freeze([
 ['#b9937b','내추럴 피부색 · 기본'],['#c6a995','점토색'],['#dcd8cf','따뜻한 아이보리'],['#c4bab0','그레이지'],
 ['#a89b90','차분한 갈회색'],['#a5a5a5','중성 회색'],['#d6b19b','피부 베이지'],
]);
export function normalizeAvatarAppearance(fieldValue={}){
 fieldValue=fieldValue&&typeof fieldValue==='object'?fieldValue:{};
 const unit=(unitCoordX,unitFallback)=>typeof unitCoordX==='number'&&Number.isFinite(unitCoordX)?Math.max(0,Math.min(1,unitCoordX)):unitFallback;
 return {color:/^#[0-9a-f]{6}$/i.test(fieldValue.color)?fieldValue.color.toLowerCase():AVATAR_APPEARANCE_DEFAULTS.color,
  roughness:unit(fieldValue.roughness,AVATAR_APPEARANCE_DEFAULTS.roughness),specular:unit(fieldValue.specular,AVATAR_APPEARANCE_DEFAULTS.specular)};
}
