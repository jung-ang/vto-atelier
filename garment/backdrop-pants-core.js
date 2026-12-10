import {buildPants} from './garment.js';
import {preparePart} from './prepared-part.js';
import {loadAvatar,meta,hullAt,sdfRaw,coreSDF,ZC,GAP} from '../avatar/loadAvatar/avatar.js';
import {crc32} from '../shared/io/zip.js';
import {fitBackdropSurface} from './backdrop-surface-fit.js';

export const BACKDROP_PANTS_VERSION=6;
export function backdropPantsKey(targetAvatar,{hem:backdropPantsKeyHem=.3,legHem:backdropPantsKeyLegHem=.42,triangleMode:backdropPantsKeyTriangleMode=true,density:backdropPantsKeyDensity=true}={}){
 const bytes=bytesFirst=>new Uint8Array(bytesFirst.buffer,bytesFirst.byteOffset,bytesFirst.byteLength);
 return JSON.stringify([BACKDROP_PANTS_VERSION,crc32(bytes(targetAvatar.vertices)),crc32(bytes(targetAvatar.indices)),backdropPantsKeyHem,backdropPantsKeyLegHem,backdropPantsKeyTriangleMode,backdropPantsKeyDensity,32,6,.045,'slim']);
}
export function copyBackdropPants(copyBackdropPantsPart){return {...copyBackdropPantsPart,p:copyBackdropPantsPart.p.slice(),r:copyBackdropPantsPart.r.slice()};}

 
 
 
export async function bakeBackdropPants(targetAvatar,configOptions={},progress=()=>{}){
 const startTime=performance.now();await loadAvatar(targetAvatar);const {hem:bakeBackdropPantsHem=.3,legHem:bakeBackdropPantsLegHem=.42,triangleMode:bakeBackdropPantsTriangleMode=true,density:bakeBackdropPantsDensity=true}=configOptions;
 const bakeBackdropPantsPart=Object.assign(buildPants({meta,hullAt,sdfRaw:meta.custom?coreSDF:sdfRaw,ZC,GAP,hem:bakeBackdropPantsHem,legHem:bakeBackdropPantsLegHem,nu:32,kg:6,spacing:.045,slim:true}),{name:'pants',slot:'lower',title:'샘플 바지',asset:'pants'});
 const bakeBackdropPantsSurfaceFit=fitBackdropSurface(bakeBackdropPantsPart,targetAvatar);
 preparePart(bakeBackdropPantsPart,bakeBackdropPantsTriangleMode,bakeBackdropPantsDensity);
 const bakeBackdropPantsMobility=new Float32Array(bakeBackdropPantsPart.p.length/4);
 for(let mobilityIndex=0;mobilityIndex<bakeBackdropPantsMobility.length;mobilityIndex++){bakeBackdropPantsMobility[mobilityIndex]=bakeBackdropPantsPart.p[4*mobilityIndex+3];bakeBackdropPantsPart.p[4*mobilityIndex+3]=bakeBackdropPantsPart.r[4*mobilityIndex+3]=0;}
 bakeBackdropPantsPart.frozen=true;bakeBackdropPantsPart.background=true;bakeBackdropPantsPart.affectsFit=true;bakeBackdropPantsPart.mobility=bakeBackdropPantsMobility;
 bakeBackdropPantsPart.backdrop={version:BACKDROP_PANTS_VERSION,key:backdropPantsKey(targetAvatar,configOptions),solver:'body-outline',surfaceFit:bakeBackdropPantsSurfaceFit,ticks:0,maxSpeed:0,quiet:true,ms:performance.now()-startTime,vertices:bakeBackdropPantsPart.p.length/4};
 progress({stage:'ready',tick:0,maxSpeed:0,moved:0});return bakeBackdropPantsPart;
}
