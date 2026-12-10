
const storageKey='vto.cpu.runtime.v1';
const current=()=>globalThis.location?.href||'http://localhost/';
let values=new URLSearchParams();
try{const savedState=JSON.parse(globalThis.sessionStorage?.getItem(storageKey)||'{}');for(const [lookupKey,fieldValue]of Object.entries(savedState))if(typeof fieldValue==='string')values.set(lookupKey,fieldValue);}catch{}
if(globalThis.location){
 const uRLSearchParams=new URL(current()).searchParams;

 for(const [key,value] of uRLSearchParams)values.set(key,value);
}
for(const key of ['ui','uiMode','debug','panPlacement'])values.delete(key);
export function settingsParams(){return new URLSearchParams(values);}
export function settingsURL(linkAddress){const resourceUrl=new URL(linkAddress??current());if(linkAddress===undefined||(globalThis.location&&String(linkAddress)===current()))resourceUrl.search=values.toString();return resourceUrl;}
export function publicURL(linkAddress=current()){const resourceUrl=new URL(linkAddress);resourceUrl.search='';return resourceUrl;}
function persist(){try{globalThis.sessionStorage?.setItem(storageKey,JSON.stringify(Object.fromEntries(values)));}catch{}}
export function saveSettingsURL(linkAddress,{replace:replaceExisting=true}={}){
 const resourceUrl=new URL(linkAddress);values=new URLSearchParams(resourceUrl.search);values.delete('debug');persist();
 const isVisible=publicURL(resourceUrl,values);if(replaceExisting&&globalThis.history&&globalThis.location&&isVisible.href!==current())history.replaceState(null,'',isVisible);return isVisible;
}
export function setSettings(settingsChanges){const resourceUrl=settingsURL();for(const [lookupKey,fieldValue]of Object.entries(settingsChanges))if(fieldValue===null||fieldValue===undefined)resourceUrl.searchParams.delete(lookupKey);else resourceUrl.searchParams.set(lookupKey,String(fieldValue));return saveSettingsURL(resourceUrl);}
export function navigationURL(resourceUrl){return saveSettingsURL(resourceUrl,{replace:false});}
persist();if(globalThis.history&&globalThis.location){const isVisible=publicURL();if(isVisible.href!==current())history.replaceState(null,'',isVisible);}
