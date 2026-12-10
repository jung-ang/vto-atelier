import {fetchAsset} from '../../shared/io/asset-store.js';
 
export const meta = {cell:0.008,origin:[-0.6649,-0.05,-0.19667],dims:[168,247,45],range:[-0.03,0.098],arms:[{p:[0.2056,1.54,-0.0714],d:[0.4623,-0.8797,0.1115],len:0.68},{p:[-0.2059,1.54,-0.0718],d:[-0.4629,-0.8791,0.1135],len:0.68}],yBust:1.41,yWaist:1.275,yHip:0.965,yArmpit:1.395,height:1.876,source:"source/Female_A.fbx"};
export let ZC=-0.035; export const GAP=0.006, TAU=2*Math.PI, BONES=65, FRAMES=82;
let grid,coreGrid=null;
const defaultMeta=structuredClone(meta);
export async function loadAvatar(loadAvatarCustom=null){
  cache.clear();coreGrid=null;Object.keys(meta).forEach(entryKey=>delete meta[entryKey]);Object.assign(meta,structuredClone(defaultMeta));ZC=-.035;
  if(loadAvatarCustom){Object.assign(meta,loadAvatarCustom.meta);ZC=meta.zCenter||0;grid=loadAvatarCustom.grid;coreGrid=loadAvatarCustom.coreGrid;return loadAvatarCustom;}
  async function get(entryName){const assetResponse=await fetchAsset(new URL("../../assets/"+entryName,import.meta.url));if(!assetResponse.ok)throw Error("Missing assets/"+entryName+" ("+assetResponse.status+").");return assetResponse.arrayBuffer();}
  const [meshData,loadAvatarSdf,loadAvatarSkin,loadAvatarAnim]=await Promise.all(["female_a_mesh.bin","female_a_sdf.bin","female_a_skin.bin","walk_anim.bin"].map(get));
  const [loadAvatarElementCount,loadAvatarFraction]=new Uint32Array(meshData,0,2);
  if(meshData.byteLength!==16+loadAvatarElementCount*16+loadAvatarFraction*12||loadAvatarSdf.byteLength!==meta.dims.reduce((avatarFirst,avatarSecond)=>avatarFirst*avatarSecond,1)||loadAvatarSkin.byteLength!==loadAvatarElementCount*8||loadAvatarAnim.byteLength!==FRAMES*BONES*12*4)throw Error("Unexpected avatar binary layout");
  grid=new Uint8Array(loadAvatarSdf);
  const loadAvatarXyz=new Float32Array(meshData,16,loadAvatarElementCount*3), loadAvatarNr=new Int8Array(meshData,16+loadAvatarElementCount*12,loadAvatarElementCount*4), elementIndices=new Uint32Array(meshData,16+loadAvatarElementCount*16,loadAvatarFraction*3), loadAvatarVertices=new Float32Array(loadAvatarElementCount*6);
  for(let elementIndex=0;elementIndex<loadAvatarElementCount;elementIndex++){loadAvatarVertices.set(loadAvatarXyz.subarray(elementIndex*3,elementIndex*3+3),elementIndex*6);for(let loadAvatarComponentIndex=0;loadAvatarComponentIndex<3;loadAvatarComponentIndex++)loadAvatarVertices[elementIndex*6+3+loadAvatarComponentIndex]=loadAvatarNr[elementIndex*4+loadAvatarComponentIndex]/127;}
  const loadAvatarJoints=new Uint8Array(loadAvatarSkin,0,loadAvatarElementCount*4),blendWeights=new Uint8Array(loadAvatarSkin,loadAvatarElementCount*4,loadAvatarElementCount*4),loadAvatarPacked=new Uint32Array(loadAvatarElementCount*2);
  for(let elementIndex=0;elementIndex<loadAvatarElementCount;elementIndex++)for(let loadAvatarComponentIndex=0;loadAvatarComponentIndex<4;loadAvatarComponentIndex++){if(loadAvatarJoints[4*elementIndex+loadAvatarComponentIndex]>=BONES)throw Error("Invalid joint");loadAvatarPacked[elementIndex*2]|=loadAvatarJoints[4*elementIndex+loadAvatarComponentIndex]<<(8*loadAvatarComponentIndex);loadAvatarPacked[elementIndex*2+1]|=blendWeights[4*elementIndex+loadAvatarComponentIndex]<<(8*loadAvatarComponentIndex);}
  if(elementIndices.some(indexItem=>indexItem>=loadAvatarElementCount)||loadAvatarVertices.some(vertexItem=>!Number.isFinite(vertexItem)))throw Error("Invalid mesh");
  const loadAvatarWalk=new Float32Array(loadAvatarAnim), loadAvatarIdentity=new Float32Array(BONES*12);if(loadAvatarWalk.some(walkItem=>!Number.isFinite(walkItem)))throw Error("Invalid animation");
  for(let bONESIndex=0;bONESIndex<BONES;bONESIndex++)loadAvatarIdentity.set([1,0,0,0,0,1,0,0,0,0,1,0],bONESIndex*12);
  return {vertices:loadAvatarVertices,indices:elementIndices,packed:loadAvatarPacked,walk:loadAvatarWalk,identity:loadAvatarIdentity,grid,n:loadAvatarElementCount,t:loadAvatarFraction};
}
export function sdfRaw(sdfRawCoordX,sdfRawCoordY,sdfRawCoordZ){return sampleSDF(grid,sdfRawCoordX,sdfRawCoordY,sdfRawCoordZ);}
function sampleSDF(sampleSDFData,sampleSDFCoordX,sampleSDFCoordY,sampleSDFCoordZ){
  const [metaDims,metaDims2,metaDims3]=meta.dims,[metaOrigin,metaOrigin2,metaOrigin3]=meta.origin,metaCell=meta.cell;
  const sampleSDFFx=(sampleSDFCoordX-metaOrigin)/metaCell,sampleSDFFy=(sampleSDFCoordY-metaOrigin2)/metaCell,sampleSDFFz=(sampleSDFCoordZ-metaOrigin3)/metaCell;
  const deltaX=Math.max(-sampleSDFFx,sampleSDFFx-metaDims+1,0),deltaY=Math.max(-sampleSDFFy,sampleSDFFy-metaDims2+1,0),deltaZ=Math.max(-sampleSDFFz,sampleSDFFz-metaDims3+1,0);
  if(deltaX||deltaY||deltaZ)return Math.hypot(deltaX,deltaY,deltaZ)*metaCell+meta.range[1];
  const sampleSDFFirst=Math.min(Math.floor(sampleSDFFx),metaDims-2),sampleSDFSecond=Math.min(Math.floor(sampleSDFFy),metaDims2-2),sampleSDFDifference=Math.min(Math.floor(sampleSDFFz),metaDims3-2),sampleSDFComponentU=sampleSDFFx-sampleSDFFirst,sampleSDFVertex=sampleSDFFy-sampleSDFSecond,sampleSDFWeight=sampleSDFFz-sampleSDFDifference;
  const sampleSDFAt=(sampleSDFDifference*metaDims2+sampleSDFSecond)*metaDims+sampleSDFFirst,sampleSDFLayer=metaDims*metaDims2;
  const sampleSDFX00=sampleSDFData[sampleSDFAt]+(sampleSDFData[sampleSDFAt+1]-sampleSDFData[sampleSDFAt])*sampleSDFComponentU,sampleSDFX10=sampleSDFData[sampleSDFAt+metaDims]+(sampleSDFData[sampleSDFAt+metaDims+1]-sampleSDFData[sampleSDFAt+metaDims])*sampleSDFComponentU,sampleSDFX01=sampleSDFData[sampleSDFAt+sampleSDFLayer]+(sampleSDFData[sampleSDFAt+sampleSDFLayer+1]-sampleSDFData[sampleSDFAt+sampleSDFLayer])*sampleSDFComponentU,sampleSDFX11=sampleSDFData[sampleSDFAt+sampleSDFLayer+metaDims]+(sampleSDFData[sampleSDFAt+sampleSDFLayer+metaDims+1]-sampleSDFData[sampleSDFAt+sampleSDFLayer+metaDims])*sampleSDFComponentU;
  const sampleSDFLow=sampleSDFX00+(sampleSDFX10-sampleSDFX00)*sampleSDFVertex,sampleSDFHigh=sampleSDFX01+(sampleSDFX11-sampleSDFX01)*sampleSDFVertex,sampleSDFSample=sampleSDFLow+(sampleSDFHigh-sampleSDFLow)*sampleSDFWeight;
  return meta.range[0]+sampleSDFSample/255*(meta.range[1]-meta.range[0]);
}
export function coreSDF(coreSDFCoordX,coreSDFCoordY,coreSDFCoordZ){
  if(coreGrid)return sampleSDF(coreGrid,coreSDFCoordX,coreSDFCoordY,coreSDFCoordZ);
  let coreSDFDifference=sdfRaw(coreSDFCoordX,coreSDFCoordY,coreSDFCoordZ),coreSDFFirst=Infinity;
  for(const {p:armItem,d:armItem2,len:armItem3} of meta.arms){const coreSDFSample=[coreSDFCoordX-armItem[0],coreSDFCoordY-armItem[1],coreSDFCoordZ-armItem[2]],coreSDFFraction=Math.max(0,Math.min(armItem3,coreSDFSample.reduce((avatarSample,avatarVertex,avatarComponentIndex)=>avatarSample+avatarVertex*armItem2[avatarComponentIndex],0)));coreSDFFirst=Math.min(coreSDFFirst,Math.hypot(...coreSDFSample.map((sampleItem,sampleIndex)=>sampleItem-coreSDFFraction*armItem2[sampleIndex])));}
  return Math.abs(coreSDFCoordX)>(meta.coreHalfWidth??.2)||coreSDFFirst<.075?Math.max(coreSDFDifference,.004):coreSDFDifference;
}
const cache=new Map();
export function hullAt(hullAtCoordY){
  const lookupKey=Math.round(hullAtCoordY*500);if(cache.has(lookupKey))return cache.get(lookupKey);hullAtCoordY=lookupKey/500;
  let hullAtPts=[],hullAtRays=[];
  for(let hullAtComponentIndex=0;hullAtComponentIndex<96;hullAtComponentIndex++){const hullAtFirst=TAU*hullAtComponentIndex/96,deltaX=Math.cos(hullAtFirst),deltaZ=Math.sin(hullAtFirst);const startOffset=meta.custom?Math.hypot(Math.max(Math.abs(meta.origin[0]),Math.abs(meta.origin[0]+(meta.dims[0]-1)*meta.cell)),Math.max(Math.abs(meta.origin[2]-ZC),Math.abs(meta.origin[2]+(meta.dims[2]-1)*meta.cell-ZC)))+.03:.5;let hullAtResult=startOffset;while(hullAtResult>0){const hullAtDifference=coreSDF(deltaX*hullAtResult,hullAtCoordY,ZC+deltaZ*hullAtResult);if(hullAtDifference<.0005){hullAtPts.push([deltaX*hullAtResult,deltaZ*hullAtResult]);break;}hullAtResult-=Math.max(hullAtDifference*.9,.0008);}hullAtRays.push({start:[deltaX*startOffset,deltaZ*startOffset],end:[deltaX*Math.max(0,hullAtResult),deltaZ*Math.max(0,hullAtResult)],hit:hullAtResult>0});}
  hullAtPts.sort((avatarFirst,avatarSecond)=>avatarFirst[0]-avatarSecond[0]||avatarFirst[1]-avatarSecond[1]);const cross=(crossFirst,crossSecond,crossComponent)=>(crossSecond[0]-crossFirst[0])*(crossComponent[1]-crossFirst[1])-(crossSecond[1]-crossFirst[1])*(crossComponent[0]-crossFirst[0]);const chain=chainPs=>{let chainHeight=[];for(const pItem of chainPs){while(chainHeight.length>=2&&cross(chainHeight.at(-2),chainHeight.at(-1),pItem)<=0)chainHeight.pop();chainHeight.push(pItem);}return chainHeight;};
  const hullAtHeight=chain(hullAtPts).slice(0,-1).concat(chain(hullAtPts.slice().reverse()).slice(0,-1));let hullAtC=0;for(let heightIndex=0;heightIndex<hullAtHeight.length;heightIndex++){const heightEntry=hullAtHeight[heightIndex],heightEntry2=hullAtHeight[(heightIndex+1)%hullAtHeight.length];hullAtC+=Math.hypot(heightEntry[0]-heightEntry2[0],heightEntry[1]-heightEntry2[1]);}
  const outputBuffer={h:hullAtHeight,points:hullAtPts,rays:hullAtRays,y:hullAtCoordY,perimeter:hullAtC,C:hullAtC+TAU*GAP};cache.set(lookupKey,outputBuffer);return outputBuffer;
}
