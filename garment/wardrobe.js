import {fetchAsset} from '../shared/io/asset-store.js';
 
export const SLOT_NAMES={inner:'상의',lower:'바지'};
export const SLOTS=Object.keys(SLOT_NAMES);
export const BUILTINS=[
 {id:'pants',title:'샘플 바지',slot:'lower',kind:'pants'}
];
export const DEFAULTS={inner:'asset:UNICLO_Shirts_L.garment',lower:'pants'};
const validPath=validPathPoint=>typeof validPathPoint==='string'&&/^(?:(?:inner|lower)\/)?[^/\\?#]+\.garment$/i.test(validPathPoint)&&!validPathPoint.split('/').some(splitItem=>splitItem==='.'||splitItem==='..');
export function assetURL(assetURLPath){if(!validPath(assetURLPath))throw Error('Invalid garment path');return './assets/garment/'+assetURLPath.split('/').map(encodeURIComponent).join('/');}
function fromPath(fromPathPath,fromPathSlot=null,fromPathTitle=null){return {id:'asset:'+fromPathPath,title:fromPathTitle||fromPathPath.split('/').at(-1),kind:'asset',path:fromPathPath,slot:fromPathSlot};}
export async function discoverGarments(discoverGarmentsFetcher=fetchAsset){
 const itemList=new Map([...BUILTINS].map(wardrobeCoordX=>[wardrobeCoordX.id,wardrobeCoordX]));
                                                                                
                                                                              
 try{
  const response=await discoverGarmentsFetcher('./assets/wardrobe.json',{cache:'no-store'});
  if(response.ok){
   const manifest=await response.json(),items=Array.isArray(manifest)?manifest:manifest.items;
   if(!Array.isArray(items))throw Error('Invalid wardrobe manifest');
   for(const item of items){
    if(item.slot==='outer'||!validPath(item.path))continue;
    const entry=fromPath(item.path,SLOTS.includes(item.slot)?item.slot:null,typeof item.title==='string'?item.title:null);
    if(item.commerce && typeof item.commerce==='object')entry.commerce=item.commerce;
    if(typeof item.productId==='string'&&item.productId&&typeof item.productTitle==='string'&&typeof item.size==='string')Object.assign(entry,{productId:item.productId,productTitle:item.productTitle,size:item.size});
    itemList.set(entry.id,entry);
   }
   return [...itemList.values()];
  }
 }catch{}
  
 async function listing(listingFolder=''){
  try{
   const assetResponse=await discoverGarmentsFetcher('./assets/garment/'+(listingFolder?listingFolder+'/':''),{cache:'no-store'});
   if(!assetResponse.ok)return null;
   const fromString=new DOMParser().parseFromString(await assetResponse.text(),'text/html');
   return [...fromString.querySelectorAll('a[href]')].flatMap(wardrobeFirst=>{
    try{return [decodeURIComponent(wardrobeFirst.getAttribute('href')).replace(/^\.\//,'')];}catch{return [];}
   });
  }catch{return null;}
 }
 function addFiles(addFilesNames,addFilesFolder=''){
  for(const entryName of addFilesNames||[]){
   const addFilesPath=(addFilesFolder?addFilesFolder+'/':'')+entryName;if(!validPath(addFilesPath))continue;
   const addFilesItem=fromPath(addFilesPath,addFilesFolder||null);if(!itemList.has(addFilesItem.id))itemList.set(addFilesItem.id,addFilesItem);
  }
 }
 const rootNode=await listing();addFiles(rootNode);
 await Promise.all(SLOTS.filter(sLOTSItem=>rootNode?.includes(sLOTSItem+'/')).map(async candidateItem=>addFiles(await listing(candidateItem),candidateItem)));
  
  
 return [...itemList.values()];
}
export function optionsFor(optionsForCatalog,optionsForSlot){return optionsForCatalog.filter(catalogItem=>optionsForSlot==='lower'?catalogItem.slot==='lower':!catalogItem.slot||catalogItem.slot===optionsForSlot);}
