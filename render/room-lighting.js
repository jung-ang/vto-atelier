 
const unit=unitVertex=>{const spanLength=Math.hypot(...unitVertex);return unitVertex.map(vertexItem=>vertexItem/spanLength);};
                                                                                       
const windowDirection=unit([-.35,.55,1]);
const bounceDirection=unit([.65,.10,1]);
const windowTint=[1,1,1];
const bounceTint=[1,1,1];
const ambientFloor=.48,ambientSky=.48;
const windowStrength=.38,bounceStrength=.14;
const windowWrap=.30,bounceWrap=.45;
const defaultDiffuse=[ambientFloor,ambientSky,windowWrap,bounceWrap];
const fullFill=[0,0,0,0],fillSpill=.24;

export function createRoomLighting({yaw=0,pitch=0}={}){
 const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);
                                                                         
 const toView=([x,y,z])=>[cy*x-sy*sp*y+sy*cp*z,cp*y+sp*z,-sy*x-cy*sp*y+cy*cp*z];
 return {key:toView(windowDirection),fill:toView(bounceDirection)};
}

const clamp01=clamp01CoordX=>Math.max(0,Math.min(1,clamp01CoordX));
function smoothstep(min,max,value){const t=clamp01((value-min)/(max-min));return t*t*(3-2*t);}
export const srgbToLinear=srgbToLinearCoordX=>srgbToLinearCoordX<=.04045?srgbToLinearCoordX/12.92:((srgbToLinearCoordX+.055)/1.055)**2.4;
export const linearToSrgb=linearToSrgbCoordX=>clamp01(linearToSrgbCoordX<=.0031308?linearToSrgbCoordX*12.92:1.055*linearToSrgbCoordX**(1/2.4)-.055);

export function roomLightingFactor(normalX,normalY,normalZ,{key:lookupKey,fill:roomLightingFactorFill,keyTint=windowTint,fillTint=bounceTint,keyStrength=1,fillStrength=1,diffuse=defaultDiffuse,fillZone},height){
 const [floor,sky,keyWrap,fillWrap]=diffuse;
 const roomLightingFactorSky=clamp01(normalY*.5+.5);
 const roomLightingFactorAmbient=floor+(sky-floor)*roomLightingFactorSky;
 const wrapped=([wrappedCoordX,wrappedCoordY,wrappedCoordZ],wrappedWrap)=>clamp01((normalX*wrappedCoordX+normalY*wrappedCoordY+normalZ*wrappedCoordZ+wrappedWrap)/(1+wrappedWrap));
 const roomLightingFactorDirect=windowStrength*keyStrength*wrapped(lookupKey,keyWrap);
 let fillWeight=1;
 if(fillZone&&Number.isFinite(height)){
  const [lower,start,end,upper]=fillZone;
  fillWeight=fillSpill+(1-fillSpill)*smoothstep(lower,start,height)*(1-smoothstep(end,upper,height));
 }
 const roomLightingFactorBounce=bounceStrength*fillStrength*fillWeight*wrapped(roomLightingFactorFill,fillWrap);
 return keyTint.map((keyTintItem,keyTintIndex)=>roomLightingFactorAmbient+keyTintItem*roomLightingFactorDirect+fillTint[keyTintIndex]*roomLightingFactorBounce);
}

export function roomLightUniforms(gl,program){
 const location=name=>gl.getUniformLocation(program,name);
 const enabled=location('useRoomLighting'),key=location('roomKey'),fill=location('roomFill');
 const keyTint=location('roomKeyTintDelta'),fillTint=location('roomFillTintDelta'),diffuse=location('roomDiffuseDelta'),fillZone=location('roomFillZone');
 return lighting=>{
  gl.uniform1i(enabled,Boolean(lighting));
  if(!lighting)return;
  gl.uniform3fv(key,lighting.key);
  gl.uniform3fv(fill,lighting.fill);
  gl.uniform3fv(keyTint,(lighting.keyTint??windowTint).map(value=>value*(lighting.keyStrength??1)-1));
  gl.uniform3fv(fillTint,(lighting.fillTint??bounceTint).map(value=>value*(lighting.fillStrength??1)-1));
  gl.uniform4fv(diffuse,(lighting.diffuse??defaultDiffuse).map((value,index)=>value-defaultDiffuse[index]));
  gl.uniform4fv(fillZone,lighting.fillZone??fullFill);
 };
}

 
const glslFloat=glslFloatCoordX=>glslFloatCoordX.toFixed(4);
const glslColor=glslColorValues=>'vec3('+glslColorValues.map(glslFloat).join(',')+')';
export const roomLightingGLSL=`
uniform bool useRoomLighting;
uniform vec3 roomKey,roomFill;
uniform vec3 roomKeyTintDelta,roomFillTintDelta;
uniform vec4 roomDiffuseDelta;
uniform vec4 roomFillZone;

vec3 decodeSrgb(vec3 color){
 return mix(color/12.92,pow((color+.055)/1.055,vec3(2.4)),greaterThan(color,vec3(.04045)));
}
vec3 encodeSrgb(vec3 color){
 return clamp(mix(color*12.92,1.055*pow(color,vec3(1./2.4))-.055,
  greaterThan(color,vec3(.0031308))),0.,1.);
}
float wrappedDiffuse(vec3 normal,vec3 direction,float wrap){
 return clamp((dot(normal,direction)+wrap)/(1.+wrap),0.,1.);
}
float roomFillWeight(float height){
 if(roomFillZone.w<=0.)return 1.;
 float band=smoothstep(roomFillZone.x,roomFillZone.y,height)*(1.-smoothstep(roomFillZone.z,roomFillZone.w,height));
 return mix(${glslFloat(fillSpill)},1.,band);
}
vec3 shadeRoomLinear(vec3 color,vec3 normal,float fillWeight){
 vec4 diffuse=vec4(${defaultDiffuse.map(glslFloat).join(',')})+roomDiffuseDelta;
 float sky=clamp(normal.y*.5+.5,0.,1.);
 float ambient=mix(diffuse.x,diffuse.y,sky);
 float direct=${glslFloat(windowStrength)}*wrappedDiffuse(normal,roomKey,diffuse.z);
 float bounce=${glslFloat(bounceStrength)}*wrappedDiffuse(normal,roomFill,diffuse.w)*fillWeight;
 vec3 light=vec3(ambient)+direct*(${glslColor(windowTint)}+roomKeyTintDelta)+bounce*(${glslColor(bounceTint)}+roomFillTintDelta);
 return decodeSrgb(color)*light;
}
vec3 shadeRoom(vec3 color,vec3 normal){return encodeSrgb(shadeRoomLinear(color,normal,1.));}
`;
