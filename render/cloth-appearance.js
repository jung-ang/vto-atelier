import {applyNormalStrength} from './normal-strength.js';


export function clothAppearanceData(meshGroups,clothAppearanceDataCount){
 const clothAppearanceDataData=new Float32Array(Math.max(1,clothAppearanceDataCount)*12),clothAppearanceDataPanels=[];
 for(const currentGroup of meshGroups){
  let groupStart=currentGroup.start;
  for(const garmentPanel of currentGroup.appearance?.panels||[]){
   const clothAppearanceDataRecord=currentGroup.appearance.records?.get(garmentPanel.slot);
   clothAppearanceDataPanels.push({start:groupStart,count:garmentPanel.n,record:clothAppearanceDataRecord,images:currentGroup.appearance.images});groupStart+=garmentPanel.n;
  }
  if(!currentGroup.appearance?.panels?.length)clothAppearanceDataPanels.push({start:currentGroup.start,count:currentGroup.count,record:null,images:null});
 }
 const clothAppearanceDataColumns=Math.max(1,Math.ceil(Math.sqrt(clothAppearanceDataPanels.length))),clothAppearanceDataTile=256,elementSize=clothAppearanceDataColumns*clothAppearanceDataTile;
 for(const [clothAppearanceDataIndex,garmentPanel]of clothAppearanceDataPanels.entries()){
  const panelRecord=garmentPanel.record,clothAppearanceDataLowerBound=[Infinity,Infinity],clothAppearanceDataUpperBound=[-Infinity,-Infinity];
  if(panelRecord)for(let restIndex=0;restIndex<panelRecord.rest.length;restIndex++){clothAppearanceDataLowerBound[restIndex%2]=Math.min(clothAppearanceDataLowerBound[restIndex%2],panelRecord.rest[restIndex]);clothAppearanceDataUpperBound[restIndex%2]=Math.max(clothAppearanceDataUpperBound[restIndex%2],panelRecord.rest[restIndex]);}
  else{clothAppearanceDataLowerBound.fill(0);clothAppearanceDataUpperBound.fill(1);}
  garmentPanel.lo=clothAppearanceDataLowerBound;garmentPanel.hi=clothAppearanceDataUpperBound;garmentPanel.tile=[clothAppearanceDataIndex%clothAppearanceDataColumns*clothAppearanceDataTile,Math.floor(clothAppearanceDataIndex/clothAppearanceDataColumns)*clothAppearanceDataTile];
  const materialData=panelRecord?.material||{color:[.72,.72,.72,1],roughness:.65,metalness:0,specular:.075};
  for(let elementIndex=0;elementIndex<garmentPanel.count;elementIndex++){
   const clothAppearanceDataAt=12*(garmentPanel.start+elementIndex),clothAppearanceDataCoordX=panelRecord?panelRecord.rest[2*elementIndex]:0,clothAppearanceDataCoordY=panelRecord?panelRecord.rest[2*elementIndex+1]:0;
   const clothAppearanceDataComponentU=(clothAppearanceDataCoordX-clothAppearanceDataLowerBound[0])/Math.max(clothAppearanceDataUpperBound[0]-clothAppearanceDataLowerBound[0],1e-6),clothAppearanceDataVertex=(clothAppearanceDataUpperBound[1]-clothAppearanceDataCoordY)/Math.max(clothAppearanceDataUpperBound[1]-clothAppearanceDataLowerBound[1],1e-6);
   clothAppearanceDataData.set([(garmentPanel.tile[0]+2+clothAppearanceDataComponentU*(clothAppearanceDataTile-4))/elementSize,(garmentPanel.tile[1]+2+clothAppearanceDataVertex*(clothAppearanceDataTile-4))/elementSize,panelRecord?.texUV?.[2*elementIndex]??clothAppearanceDataCoordX,panelRecord?.texUV?.[2*elementIndex+1]??clothAppearanceDataCoordY,...materialData.color,materialData.roughness,materialData.metalness,materialData.specular,.65],clothAppearanceDataAt);
  }
 }
 return {data:clothAppearanceDataData,panels:clothAppearanceDataPanels,size:elementSize,tile:clothAppearanceDataTile};
}
export function buildClothAtlas(meshGroups,clothAtlasCount,clothAtlasMaxSize=8192,mapType=0){
 const clothAtlasPacked=clothAppearanceData(meshGroups,clothAtlasCount);
 const elementSize=Math.min(clothAtlasPacked.size,clothAtlasMaxSize);
 if(elementSize!==clothAtlasPacked.size)throw Error('Too many garment appearance panels');
 const clothAtlasCanvas=new OffscreenCanvas(elementSize,elementSize),context=clothAtlasCanvas.getContext('2d');context.fillStyle=mapType===4?'#8080ff':mapType===11?'#404040':'white';context.fillRect(0,0,elementSize,elementSize);
 let clothAtlasSourceColors=0,clothAtlasImages=0,clothAtlasDecals=0;
 for(const panelItem of clothAtlasPacked.panels){
  const panelRecord=panelItem.record;if(!panelRecord)continue;clothAtlasSourceColors++;
  const [panelTile,panelTile2]=panelItem.tile,clothAtlasSpan=clothAtlasPacked.tile-4,clothAtlasWeight=Math.max(panelItem.hi[0]-panelItem.lo[0],1e-6),clothAtlasHeight=Math.max(panelItem.hi[1]-panelItem.lo[1],1e-6);
  context.save();context.beginPath();context.rect(panelTile,panelTile2,clothAtlasPacked.tile,clothAtlasPacked.tile);context.clip();
  const textureData=panelRecord.material.textures.find(textureItem=>textureItem.type===mapType),clothAtlasImage=textureData&&panelItem.images?.get(textureData.name);
  if(clothAtlasImage?.width){


   const resultTexUV=panelRecord.texUV,resultRest=panelRecord.rest;let clothAtlasAffine=null;
   for(let clothAtlasIndex=1;clothAtlasIndex<panelItem.count-1&&!clothAtlasAffine;clothAtlasIndex++){
    const clothAtlasU0=resultTexUV[0],clothAtlasV0=resultTexUV[1],deltaU=resultTexUV[2*clothAtlasIndex]-clothAtlasU0,deltaV=resultTexUV[2*clothAtlasIndex+1]-clothAtlasV0,clothAtlasEu=resultTexUV[2*clothAtlasIndex+2]-clothAtlasU0,clothAtlasEv=resultTexUV[2*clothAtlasIndex+3]-clothAtlasV0,determinant=deltaU*clothAtlasEv-clothAtlasEu*deltaV;
    if(Math.abs(determinant)<1e-6)continue;
    const deltaX=resultRest[2*clothAtlasIndex]-resultRest[0],deltaY=resultRest[2*clothAtlasIndex+1]-resultRest[1],clothAtlasEx=resultRest[2*clothAtlasIndex+2]-resultRest[0],clothAtlasEy=resultRest[2*clothAtlasIndex+3]-resultRest[1];
    const clothAtlasFirst=(deltaX*clothAtlasEv-clothAtlasEx*deltaV)/determinant,clothAtlasSecond=(deltaY*clothAtlasEv-clothAtlasEy*deltaV)/determinant,clothAtlasComponent=(clothAtlasEx*deltaU-deltaX*clothAtlasEu)/determinant,clothAtlasDifference=(clothAtlasEy*deltaU-deltaY*clothAtlasEu)/determinant;
    clothAtlasAffine=[clothAtlasFirst,clothAtlasSecond,clothAtlasComponent,clothAtlasDifference,resultRest[0]-clothAtlasFirst*clothAtlasU0-clothAtlasComponent*clothAtlasV0,resultRest[1]-clothAtlasSecond*clothAtlasU0-clothAtlasDifference*clothAtlasV0];
   }
   if(clothAtlasAffine){
    const currentPattern=context.createPattern(clothAtlasImage,textureData.repeat?'repeat':'no-repeat'),[clothAtlasFirst,clothAtlasSecond,clothAtlasComponent,clothAtlasDifference,clothAtlasEntry,clothAtlasFace]=clothAtlasAffine,angleRadians=textureData.angle*Math.PI/180,clothAtlasCs=Math.cos(angleRadians),clothAtlasSn=Math.sin(angleRadians);
    const scaleX=Math.max(.001,Math.abs(textureData.size[0]))/clothAtlasImage.width,scaleY=Math.max(.001,Math.abs(textureData.size[1]))/clothAtlasImage.height;
    const clothAtlasA=(clothAtlasFirst*clothAtlasCs+clothAtlasComponent*clothAtlasSn)*scaleX,clothAtlasB=(clothAtlasSecond*clothAtlasCs+clothAtlasDifference*clothAtlasSn)*scaleX,clothAtlasC=(-clothAtlasFirst*clothAtlasSn+clothAtlasComponent*clothAtlasCs)*scaleY,clothAtlasD=(-clothAtlasSecond*clothAtlasSn+clothAtlasDifference*clothAtlasCs)*scaleY;
    currentPattern.setTransform(new DOMMatrix([clothAtlasSpan/clothAtlasWeight*clothAtlasA,-clothAtlasSpan/clothAtlasHeight*clothAtlasB,clothAtlasSpan/clothAtlasWeight*clothAtlasC,-clothAtlasSpan/clothAtlasHeight*clothAtlasD,panelTile+2+clothAtlasSpan/clothAtlasWeight*(clothAtlasEntry+textureData.translation[0]-panelItem.lo[0]),panelTile2+2+clothAtlasSpan/clothAtlasHeight*(panelItem.hi[1]-clothAtlasFace-textureData.translation[1])]));
    context.fillStyle=currentPattern;context.fillRect(panelTile,panelTile2,clothAtlasPacked.tile,clothAtlasPacked.tile);clothAtlasImages++;
   }
  }
  for(const clothAtlasDecal of (mapType===0?panelRecord.decals:[])){const clothAtlasBitmap=panelItem.images?.get(clothAtlasDecal.texture.name);if(!clothAtlasBitmap?.width)continue;
   context.drawImage(clothAtlasBitmap,panelTile+2+(clothAtlasDecal.lo[0]-panelItem.lo[0])/clothAtlasWeight*clothAtlasSpan,panelTile2+2+(panelItem.hi[1]-clothAtlasDecal.hi[1])/clothAtlasHeight*clothAtlasSpan,(clothAtlasDecal.hi[0]-clothAtlasDecal.lo[0])/clothAtlasWeight*clothAtlasSpan,(clothAtlasDecal.hi[1]-clothAtlasDecal.lo[1])/clothAtlasHeight*clothAtlasSpan);clothAtlasDecals++;
  }
  context.restore();
  if(mapType===4){
   const pixels=context.getImageData(panelTile,panelTile2,clothAtlasPacked.tile,clothAtlasPacked.tile);
   applyNormalStrength(pixels.data,panelRecord.material.normalStrength??1);
   context.putImageData(pixels,panelTile,panelTile2);
  }
 }
 return {packed:clothAtlasPacked,size:elementSize,canvas:clothAtlasCanvas,stats:{sourceColors:clothAtlasSourceColors,fabricImages:clothAtlasImages,decals:clothAtlasDecals,panels:clothAtlasPacked.panels.length,atlas:elementSize}};
}
