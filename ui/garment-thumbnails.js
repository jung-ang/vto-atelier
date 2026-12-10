import {setAssetImage} from '../shared/io/asset-store.js';

const garments=[
 ['olive-contrast-polo.garment','올리브 배색 폴로'],
 ['red-colorblock-track-jacket.garment','레드 배색 트랙 재킷'],
 ['burgundy-trim-polo.garment','버건디 라인 폴로'],
 ['charcoal-highneck-jacket.garment','차콜 하이넥 집업'],
 ['plum-brown-hoodie.garment','플럼 브라운 후디'],
];
const thumbnails=new Map();
for(const [file,title] of garments)for(const key of [file,title])thumbnails.set(key,{title,image:file.slice(0,-'.garment'.length)});

export function garmentThumbnail(entry,{small=false}={}){
 const keys=typeof entry==='string'?[entry]:[entry?.path,entry?.title,entry?.productTitle];
 for(const key of keys){
  const item=thumbnails.get(key);
  if(item)return {title:item.title,url:new URL('./assets/hybrid/garments/'+item.image+(small?'-small':'')+'.webp',import.meta.url)};
  if(/^UNICLO_Shirts_(?:M|L|XL|XXL)\.garment$/.test(key||''))return {title:'슈퍼논아이론셔츠',url:new URL('./assets/hybrid/shirt-preview.webp',import.meta.url)};
 }
 return null;
}

export function setGarmentThumbnail(container,entry,options){
 const thumbnail=garmentThumbnail(entry,options);
 container.classList.toggle('has-garment-photo',!!thumbnail);
 if(!thumbnail)return false;
 const image=document.createElement('img');image.className='garment-photo';image.alt=thumbnail.title+' 착용 사진';image.loading='lazy';image.decoding='async';
 setAssetImage(image,thumbnail.url);container.replaceChildren(image);return true;
}
