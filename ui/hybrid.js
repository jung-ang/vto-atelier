import {setAssetImage} from '../shared/io/asset-store.js';
import {uiBridge} from './interface.js';
import {discoverGarments} from '../garment/wardrobe.js';
import {mountHall} from './hall.js';
import {presentation,garmentFlat} from './studio.js';
import {groupGarments} from './garment-products.js';
import {setGarmentThumbnail} from './garment-thumbnails.js';
import {mountWornProduct} from './worn-product.js';

const storageKey='vto.hybrid.wardrobe.v1';
let saved=[];
try{saved=JSON.parse(localStorage.getItem(storageKey)||'[]');}catch{}
const owned=new Set(['UNICLO_Shirts_L.garment',...(Array.isArray(saved)?saved.filter(savedItem=>typeof savedItem==='string'):[])]);
const isOwned=product=>product.variants.some(variant=>owned.has(variant.title));
const options=uiBridge.wardrobe.options.bind(uiBridge.wardrobe);
const catalogReady=discoverGarments();
let pickerRequest=0;
let wornProduct;
function wardrobeButton(className,label,choose){
 const button=document.createElement('button');button.type='button';button.className=className;
 button.textContent=label;button.onclick=choose;button.disabled=document.getElementById('run').disabled;
 return button;
}
function renderWardrobe(container,rows,catalog,lower){
 const byTitle=new Map(catalog.map(entry=>[entry.title,entry]));
 const empty=rows.find(row=>row.title==='선택 없음');
 const items=rows.filter(row=>row!==empty).map(row=>({...byTitle.get(row.title),...row}));
 const products=groupGarments(items).filter(product=>lower||isOwned(product)||product.variants.some(variant=>variant.selected));
 const selected=products.find(product=>product.variants.some(variant=>variant.selected));
 const worn=selected?.variants.find(variant=>variant.selected);
 if(!lower)wornProduct?.start(worn || products[0]?.variants.find(item=>item.size==='L') || products[0]?.variants[0]);
 const name=(product,variant)=>variant.productTitle||(variant.kind==='pants'||variant.title==='샘플 바지'?'기본 바지':presentation(product.title).name);
 const current=document.createElement('div');current.className='wardrobe-current';
 const status=document.createElement('div');status.className='wardrobe-current-label';
 const label=document.createElement('span');label.textContent='착용 중';
 const value=document.createElement('strong');value.textContent=worn?[name(selected,worn),worn.size].filter(Boolean).join(' · '):'없음';
 status.append(label,value);current.append(status);
 const actions=document.createElement('div');actions.className='wardrobe-current-actions';current.append(actions);
 if(worn&&empty){
  const remove=lower?empty.choose:()=>wornProduct.equip(null,empty.choose);
  actions.append(wardrobeButton('wardrobe-remove',lower?'바지 벗기':'상의 벗기',remove));
 }
 const rack=document.createElement('div');rack.className='wardrobe-rack';
 for(const product of products){
  const variant=product.variants.find(item=>item.selected)||product.variants.find(item=>item.size==='L')||product.variants[0];
  const title=name(product,variant),cut=variant.kind==='pants'||variant.title==='샘플 바지'?'pants':presentation(variant.title).cut;
  const article=document.createElement('article');article.className='wardrobe-product';
  const choose=wardrobeButton('wardrobe-choice','',variant.choose);choose.setAttribute('aria-pressed',String(variant.selected));
  choose.setAttribute('aria-label',title);
  if(!lower)wornProduct?.bindChoice(choose,variant);
  const art=document.createElement('span');art.className='choice-visual';if(!setGarmentThumbnail(art,variant,{small:true}))art.innerHTML=garmentFlat(cut);
  const text=document.createElement('span');text.className='choice-name';text.textContent=title;
  choose.append(art,text);article.append(choose);
  const variants=product.variants.filter(item=>item.size);
  if(variants.length){
   const sizes=document.createElement('div');sizes.className='garment-sizes';sizes.setAttribute('role','group');sizes.setAttribute('aria-label',title+' 사이즈');
   for(const item of variants){
    const size=wardrobeButton('garment-size',item.size,item.choose);size.setAttribute('aria-label',title+' '+item.size);size.setAttribute('aria-pressed',String(item.selected));sizes.append(size);
    if(!lower)wornProduct?.bindChoice(size,item);
   }
   article.append(sizes);
  }
  rack.append(article);
 }
 if(products.length)container.replaceChildren(current,rack);
 else{const blank=document.createElement('p');blank.className='wardrobe-empty';blank.textContent=lower?'옷장에 바지가 없습니다.':'옷장에 상의가 없습니다.';container.replaceChildren(current,blank);}
}
uiBridge.wardrobe.options=async rows=>{
 const request=++pickerRequest;
 if(document.body.dataset.ui!=='studio'){options(rows);return;}
 const container=document.getElementById('wardrobeOptions'),lower=document.getElementById('wardrobeDialogTitle').textContent==='바지';
 if(lower){container.removeAttribute('aria-busy');renderWardrobe(container,rows,[],true);return;}
 container.setAttribute('aria-busy','true');container.replaceChildren();
 const catalog=await catalogReady;
 if(request!==pickerRequest||document.body.dataset.ui!=='studio')return;
 renderWardrobe(container,rows,catalog,false);container.removeAttribute('aria-busy');
};

function mount(){
 const studioShellControl=document.getElementById('studioShell');
 if(!studioShellControl||document.getElementById('collectionOpen'))return;
 const productInfo=mountWornProduct(catalogReady);wornProduct=productInfo;
 const navElement=document.createElement('nav');navElement.className='hybrid-nav';navElement.setAttribute('aria-label','피팅룸 메뉴');
 navElement.innerHTML='<a id="collectionOpen" href="#shop">SHOP</a><a id="roomOpen" href="#room">MY ROOM</a>';
 document.getElementById('studioMenubar').insertBefore(navElement,document.querySelector('.studio-utilities'));
 document.getElementById('collectionDialog')?.remove();
 const sectionElement=document.createElement('section');sectionElement.id='collectionDialog';sectionElement.setAttribute('aria-labelledby','collectionTitle');sectionElement.tabIndex=-1;
 sectionElement.innerHTML=`<div class="collection-header"><div><p class="collection-eyebrow">THE ATELIER COLLECTION</p><h2 id="collectionTitle">옷 둘러보기</h2></div><button class="collection-close" type="button" aria-label="옷 찾아보기 닫기">✕</button></div>
 <div class="collection-body"><aside class="collection-aside"><img data-asset-src="${new URL('./assets/hybrid/shop-hero.webp',import.meta.url)}" alt="밝은 공간에 걸린 블루 셔츠"><h3>내 옷장에 추가</h3><label for="collectionSearch">옷 검색</label><input id="collectionSearch" type="search" placeholder="옷 이름으로 찾기" autocomplete="off"><p class="collection-saved">내 옷장 <strong id="collectionOwned"></strong></p></aside>
 <section class="collection-results" aria-label="추가할 수 있는 옷"><div class="collection-results-heading"><h3>상의</h3><span id="collectionCount"></span></div><div id="collectionItems" class="collection-grid"></div><p id="collectionEmpty" hidden>검색 결과가 없습니다.</p></section></div>
 <footer class="collection-footer"><p id="collectionStatus" role="status"></p><button type="button" id="collectionDone">내 옷장 보기 <span aria-hidden="true">→</span></button></footer>`;
 studioShellControl.append(sectionElement);
 for(const image of sectionElement.querySelectorAll('[data-asset-src]'))setAssetImage(image,image.dataset.assetSrc);
 const collectionModal=document.createElement('dialog');collectionModal.id='collectionModal';collectionModal.setAttribute('aria-labelledby','collectionTitle');studioShellControl.append(collectionModal);
 let returnToPicker=false;
 let pickerReadiness=null;
 function reopenUpperPicker(){
  pickerReadiness?.disconnect();
  const upper=document.getElementById('wardrobeUpper');
  if(!upper.disabled){upper.click();return;}
  pickerReadiness=new MutationObserver(()=>{if(upper.disabled)return;pickerReadiness.disconnect();pickerReadiness=null;if(document.body.dataset.atelierScreen==='room'&&!document.querySelector('dialog:modal'))upper.click();});
  pickerReadiness.observe(upper,{attributes:true,attributeFilter:['disabled']});
 }
 function closeCollection(){collectionModal.close();}
 collectionModal.addEventListener('cancel',event=>{event.preventDefault();closeCollection();});
 collectionModal.addEventListener('close',()=>{
  sectionElement.hidden=document.body.dataset.atelierScreen!=='shop';studioShellControl.append(sectionElement);
  if(returnToPicker){returnToPicker=false;reopenUpperPicker();}
 });
 sectionElement.querySelector('.collection-close').onclick=closeCollection;
 const mountGrid=sectionElement.querySelector('#collectionItems'),mountStatus=sectionElement.querySelector('#collectionStatus');
 let mountCatalog=[];
 function name(nameItem){return presentation(nameItem.title).name;}
 function render(){
  const renderQuery=sectionElement.querySelector('#collectionSearch').value.trim().toLowerCase();
  const products=groupGarments(mountCatalog);
  const renderShown=products.filter(product=>product.variants.some(entry=>(name(entry)+' '+entry.title+' '+product.title+' '+(entry.size||'')+(/UNICLO/i.test(entry.title)?' 유니클로':'')).toLowerCase().includes(renderQuery)));
  mountGrid.replaceChildren();
  for(const product of renderShown){
   const variantEntry=product.variants[0];
   const articleElement=document.createElement('article');articleElement.className='collection-item';
   const divElement=document.createElement('div');divElement.className='collection-art';
   const hasPhoto=setGarmentThumbnail(divElement,variantEntry);
   if(!hasPhoto&&/셔츠|shirts|base\.garment/i.test(variantEntry.title)){
    const imgElement=document.createElement('img');setAssetImage(imgElement,new URL('./assets/hybrid/shirt-preview.webp',import.meta.url));imgElement.alt='셔츠 스타일 참고 이미지';imgElement.loading='lazy';divElement.append(imgElement);
    const spanElement=document.createElement('span');spanElement.textContent='스타일 참고 이미지';divElement.append(spanElement);
   }else if(!hasPhoto){
    divElement.innerHTML=garmentFlat(presentation(variantEntry.title).cut);
    const spanElement=document.createElement('span');spanElement.textContent='의류 종류 안내';divElement.append(spanElement);
   }
   const pElement=document.createElement('p');pElement.className='collection-category';pElement.textContent=/유니클로|UNICLO|UNIQLO/i.test(variantEntry.title)?'UNIQLO':'ATELIER WARDROBE';
   const h4Element=document.createElement('h4');h4Element.textContent=variantEntry.productTitle||name(variantEntry);
   const sizes=document.createElement('p');sizes.className='collection-sizes';sizes.textContent=product.variants.map(entry=>entry.size).filter(Boolean).join(' · ');
   articleElement.dataset.productId=product.id;
   const buttonElement=document.createElement('button');buttonElement.type='button';buttonElement.className='collection-add';
   const renderIncluded=isOwned(product);buttonElement.textContent=renderIncluded?'✓ 추가됨':'옷장에 추가';buttonElement.disabled=renderIncluded;
   buttonElement.onclick=()=>{
    for(const variant of product.variants)owned.add(variant.title);let hybridPersisted=true;
    try{localStorage.setItem(storageKey,JSON.stringify([...owned]));}catch{hybridPersisted=false;}
    render();mountStatus.textContent=h4Element.textContent+' 추가 완료'+(hybridPersisted?'':' · 임시 저장');
    const hybridNext=[...mountGrid.querySelectorAll('button')].find(controlButton=>!controlButton.disabled);(hybridNext||sectionElement.querySelector('#collectionDone')).focus();
   };
   articleElement.append(divElement,pElement,h4Element);if(sizes.textContent)articleElement.append(sizes);articleElement.append(buttonElement);mountGrid.append(articleElement);
  }
  sectionElement.querySelector('#collectionCount').textContent=renderShown.length+'개';
  sectionElement.querySelector('#collectionOwned').textContent=groupGarments(mountCatalog.filter(item=>owned.has(item.title))).length+'벌';
  sectionElement.querySelector('#collectionEmpty').hidden=renderShown.length!==0;
 }
 async function open({modal=false}={}){
  if(modal){
   returnToPicker=true;uiBridge.wardrobe.picker.close();
   collectionModal.append(sectionElement);sectionElement.hidden=false;collectionModal.showModal();
   sectionElement.querySelector('#collectionDone').textContent='상의 고르기로';
  }else{setScreen('shop');sectionElement.querySelector('#collectionDone').textContent='내 옷장 보기 →';}
  mountStatus.textContent='옷 불러오는 중…';sectionElement.setAttribute('aria-busy','true');
  try{
   if(!mountCatalog.length)mountCatalog=(await discoverGarments()).filter(hybridItem=>hybridItem.kind==='asset'&&hybridItem.slot!=='lower');
   render();mountStatus.textContent='';
  }catch{mountStatus.textContent='불러오기 실패 · SHOP에서 재시도';}
  finally{sectionElement.setAttribute('aria-busy','false');}
 }
 function setScreen(screen,{historyMode='push',focus=true}={}){
  returnToPicker=false;
  pickerReadiness?.disconnect();pickerReadiness=null;
  const shop=screen==='shop',workspace=document.getElementById('studioWorkspace');
                                                                         
  const run=document.getElementById('studioRun');
  if(shop&&run?.getAttribute('aria-pressed')==='true'&&!run.disabled)run.click();
  document.querySelectorAll('dialog[open]').forEach(dialog=>dialog.close());
  document.body.dataset.atelierScreen=screen;
  sectionElement.hidden=!shop;workspace.inert=shop;
  for(const [id,current] of [['collectionOpen',shop],['roomOpen',!shop]]){
   const link=document.getElementById(id);if(current)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
  }
  const url=new URL(location.href);url.hash=screen;
  if(historyMode==='replace')history.replaceState(null,'',url);
  else if(historyMode==='push'&&url.href!==location.href)history.pushState(null,'',url);
  if(focus){const target=shop?sectionElement:document.getElementById('view');target.focus({preventScroll:true});}
 }
 function navigate(event,screen){
  if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  event.preventDefault();if(screen==='shop')open({modal:document.body.dataset.atelierScreen==='room'});else setScreen('room');
 }
 document.getElementById('collectionOpen').onclick=event=>navigate(event,'shop');
 document.getElementById('roomOpen').onclick=event=>navigate(event,'room');
 document.getElementById('studioAddGarments').onclick=()=>open({modal:true});
 sectionElement.querySelector('#collectionDone').onclick=()=>{if(collectionModal.open){closeCollection();return;}setScreen('room');document.querySelector('[data-hall-object="wardrobe"]')?.click();};
 sectionElement.querySelector('#collectionSearch').oninput=render;
 mountHall(studioShellControl,{openAvatar:()=>document.getElementById('studioFittingTab-avatar').click()});
 const restoreScreen=()=>{
  const screen=location.hash==='#room'?'room':'shop';
  setScreen('room',{historyMode:'replace',focus:false});if(screen==='shop')open({modal:true});
 };
 studioShellControl.hidden=false;
 window.addEventListener('popstate',restoreScreen);restoreScreen();
 const unmount=new MutationObserver(()=>{
  if(studioShellControl.isConnected)return;
  productInfo.destroy();if(wornProduct===productInfo)wornProduct=undefined;
  unmount.disconnect();pickerReadiness?.disconnect();window.removeEventListener('popstate',restoreScreen);
 });
 unmount.observe(document.body,{childList:true});
}
const observer=new MutationObserver(mount);observer.observe(document.body,{childList:true,subtree:true});mount();
