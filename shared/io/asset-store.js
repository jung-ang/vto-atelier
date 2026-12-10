                                                                                   
export function createAssetStore(fetcher=(...args)=>globalThis.fetch(...args),{
 manifestURL=new URL('../../assets/versions.json',import.meta.url),
 cacheStorage=globalThis.caches,digest=globalThis.crypto?.subtle
}={}){
 const entries=new Map(),events=[];
 const manifestAddress=new URL(manifestURL),base=new URL('../',manifestAddress);
 const cacheName='vto.assets.v1:'+base.pathname;
 let manifestPromise,cachePromise,downloads=0,hits=0,persistentHits=0,networkBytes=0,cachedBytes=0;
 function record(url,event,extra={}){
  if(globalThis.document){document.documentElement.dataset.assetDownloads=String(downloads);document.documentElement.dataset.assetReuses=String(hits);}
  events.push({at:new Date().toISOString(),url,event,...extra});if(events.length>300)events.shift();
 }
 const hash=async body=>Array.from(new Uint8Array(await digest.digest('SHA-256',await body.arrayBuffer())),x=>x.toString(16).padStart(2,'0')).join('');
 function manifest(){
  return manifestPromise??=(async()=>{
   if(!cacheStorage||!digest)return null;
   try{
    const response=await fetcher(manifestAddress.href,{cache:'no-store'});
    if(!response.ok)return null;
    const data=await response.json();
    if(data.version!==1||!data.files||typeof data.files!=='object'||Array.isArray(data.files))return null;
    record(manifestAddress.href,'manifest');return data.files;
   }catch{return null;}
  })();
 }
 function cache(){return cachePromise??=Promise.resolve().then(()=>cacheStorage.open(cacheName)).catch(()=>null);}
 async function load(url,options){
  const original=url.href,files=await manifest();
  const relative=url.origin===base.origin&&url.pathname.startsWith(base.pathname)?decodeURIComponent(url.pathname.slice(base.pathname.length)):null;
  const version=relative&&files?.[relative],versioned=/^[a-f0-9]{64}$/.test(version||'');
  const address=new URL(original);if(versioned)address.searchParams.set('__vto_asset',version);
  const persistent=versioned?await cache():null;
  if(persistent){
   try{
    const response=await persistent.match(address.href);
    if(response){const body=await response.blob();hits++;persistentHits++;cachedBytes+=body.size;record(original,'persistent-reuse',{bytes:body.size});return {body,status:response.status,statusText:response.statusText,headers:[...response.headers]};}
   }catch{record(original,'cache-read-unavailable');}
  }
  downloads++;record(original,'request');
  const response=await fetcher(address.href,{...options,...(versioned?{cache:'no-cache'}:{})});
  const body=await response.blob();networkBytes+=body.size;
  if(response.ok&&versioned&&await hash(body)!==version)throw Error('Asset version mismatch: '+relative);
  const headers=new Headers(response.headers);headers.delete('content-encoding');headers.delete('content-length');
  const item={body,status:response.status,statusText:response.statusText,headers:[...headers]};
  record(original,response.ok?'received':'http-error',{status:response.status,bytes:body.size});
  if(response.ok&&persistent){
   try{
    await persistent.put(address.href,new Response(body,{status:item.status,statusText:item.statusText,headers:item.headers}));
                                                                                    
    for(const request of await persistent.keys()){
     const old=new URL(request.url),plain=new URL(request.url);plain.searchParams.delete('__vto_asset');
     if(plain.href===original&&old.href!==address.href)await persistent.delete(request);
    }
   }catch{record(original,'cache-write-unavailable');}
  }
  return item;
 }
 async function get(input,options={}){
  const url=new URL(String(input),globalThis.location?.href||import.meta.url);url.hash='';
  if(options.method&&options.method!=='GET')throw Error('Asset store only supports GET');
  const key=url.href;let pending=entries.get(key);
  if(pending){hits++;record(key,'memory-reuse');}else{
   const {signal,...networkOptions}=options;
   pending=load(url,networkOptions).then(item=>{if(item.status<200||item.status>=300)entries.delete(key);return item;}).catch(error=>{entries.delete(key);record(key,'network-error',{message:error.message});throw error;});
   entries.set(key,pending);
  }
  const item=await pending;options.signal?.throwIfAborted();
  return new Response(item.body,{status:item.status,statusText:item.statusText,headers:item.headers});
 }
 return {get,stats:()=>({files:entries.size,downloads,hits,persistentHits,networkBytes,cachedBytes,events:events.map(e=>({...e}))})};
}

const key=Symbol.for('vto.runtime.asset-store.v1');
function owner(){try{if(globalThis.window&&window.parent!==window&&window.parent.location.origin===location.origin)return window.parent;}catch{}return globalThis;}
const host=owner();const store=host[key]??=createAssetStore();
let client=null,waitingForPort=null,resolvePort,id=0;
const requests=new Map();
export function connectWorkerAssetClient(){
 waitingForPort=new Promise(resolve=>{resolvePort=resolve;});
 globalThis.addEventListener('message',event=>{
  if(event.data?.type!=='vto-asset-port')return;
  event.stopImmediatePropagation();client=event.data.port;
  client.onmessage=({data})=>{const job=requests.get(data.id);if(!job)return;requests.delete(data.id);data.error?job.reject(Error(data.error)):job.resolve(data);};
  resolvePort();
 });
}
export async function fetchAsset(input,options={}){
 if(!waitingForPort)return store.get(input,options);
 await waitingForPort;const requestId=++id;
 const data=await new Promise((resolve,reject)=>{requests.set(requestId,{resolve,reject});client.postMessage({id:requestId,url:String(input)});});
 return new Response(data.body,{status:data.status,statusText:data.statusText,headers:data.headers});
}
export function createAssetWorker(url,options){
 const worker=new Worker(url,options),channel=new MessageChannel();
 channel.port1.onmessage=async({data})=>{try{
  const response=await store.get(data.url);
  channel.port1.postMessage({id:data.id,body:await response.blob(),status:response.status,statusText:response.statusText,headers:[...response.headers]});
 }catch(error){channel.port1.postMessage({id:data.id,error:error.message});}};
 worker.postMessage({type:'vto-asset-port',port:channel.port2},[channel.port2]);
 const terminate=worker.terminate.bind(worker);worker.terminate=()=>{channel.port1.close();terminate();};return worker;
}
export const assetStoreStats=()=>store.stats();

                                                                 
const imageURLs=new Map(),imageSources=new WeakMap();
export function setAssetImage(image,input){
 const source=new URL(String(input),globalThis.location?.href||import.meta.url).href;
 if(imageSources.get(image)===source)return;
 imageSources.set(image,source);
 let pending=imageURLs.get(source);
 if(!pending){
  pending=fetchAsset(source).then(async response=>{
   if(!response.ok)throw Error('Image HTTP '+response.status);
   return URL.createObjectURL(await response.blob());
  }).catch(error=>{imageURLs.delete(source);throw error;});
  imageURLs.set(source,pending);
 }
 pending.then(url=>{if(imageSources.get(image)===source)image.src=url;}).catch(()=>{
  if(imageSources.get(image)===source)image.src=source;
 });
}
