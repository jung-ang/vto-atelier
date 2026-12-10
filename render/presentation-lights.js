                                                                                
import {srgbToLinear} from './room-lighting.js';
const normalize=v=>{const length=Math.hypot(...v);return v.map(value=>value/length);};
const pitch=.09;
const initial=v=>normalize([v[0],Math.cos(pitch)*v[1]+Math.sin(pitch)*v[2],-Math.sin(pitch)*v[1]+Math.cos(pitch)*v[2]]);
const bases={key:initial([-.35,.55,1]),fill:initial([.65,.10,1])};
                                                                           
                                                                               
const presets={room:{key:-159,fill:-33},inspection:{key:-37,fill:18},city:{key:-35,fill:112},park:{key:-50,fill:127},resort:{key:70,fill:-173}};
const palettes={room:{key:'#FFFFFF',fill:'#FFFFFF'},inspection:{key:'#FFFFFF',fill:'#FFFFFF'},city:{key:'#FFD09A',fill:'#91BCFF'},park:{key:'#FFE3AC',fill:'#90C5F4'},resort:{key:'#FFC994',fill:'#A6BFFF'}};
const strengthPresets={room:{key:1.5,fill:.7},inspection:{key:.99,fill:.32},city:{key:.72,fill:.46},park:{key:.66,fill:.50},resort:{key:.78,fill:.48}};
const diffusePresets={room:[.35,.42,.18,.40],inspection:[.38,.43,.12,.42]};
const fillHeightFractions=[.41,.56,.86,.94];
const tint=hex=>[1,3,5].map(offset=>srgbToLinear(parseInt(hex.slice(offset,offset+2),16)/255));
const linearPalettes=Object.fromEntries(Object.entries(palettes).map(([name,colors])=>[name,{keyTint:tint(colors.key),fillTint:tint(colors.fill)}]));
const baseElevations=Object.fromEntries(Object.entries(bases).map(([name,direction])=>[name,Math.atan2(direction[1],Math.hypot(direction[0],direction[2]))*180/Math.PI]));
const elevationPresets={room:{key:75,fill:31},inspection:{key:26,fill:18}};
const defaultElevations=name=>elevationPresets[name]??baseElevations;
let environment='room';
const rotate=([x,y,z],angle)=>[Math.cos(angle)*x+Math.sin(angle)*z,y,-Math.sin(angle)*x+Math.cos(angle)*z];
export function selectLightEnvironment(name){if(!(name in presets)||name===environment)return false;environment=name;return true;}
function presentationLightDirections(){return Object.fromEntries(Object.entries(bases).map(([name,base])=>{const direction=rotate(base,presets[environment][name]*Math.PI/180),elevation=defaultElevations(environment)[name];if(elevation===baseElevations[name])return [name,direction];const radians=elevation*Math.PI/180,horizontal=Math.hypot(direction[0],direction[2]),scale=Math.cos(radians)/horizontal;return [name,[direction[0]*scale,Math.sin(radians),direction[2]*scale]];}));}
export function createPresentationLighting({actorYaw=0}={},avatarHeight=1.75){
                                                                        
                                                                        
                                                                          
 const diffuse=diffusePresets[environment];
 const fillZone=diffuse?fillHeightFractions.map(fraction=>fraction*avatarHeight):undefined;
 return {...Object.fromEntries(Object.entries(presentationLightDirections()).map(([name,direction])=>[name,rotate(direction,-actorYaw)])),...linearPalettes[environment],keyStrength:strengthPresets[environment].key/.38,fillStrength:strengthPresets[environment].fill/.14,diffuse,fillZone};
}
