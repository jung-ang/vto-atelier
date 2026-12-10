                                                                                       
                                                                                         
export function encodeStartupGraph(root){
 const seen=new WeakMap(),nodes=[];
 function pack(value){
  if(!value||typeof value!=='object')return value;
  if(seen.has(value))return {$ref:seen.get(value)};
  const id=nodes.length;seen.set(value,id);nodes.push(null);
  if(value instanceof ArrayBuffer||ArrayBuffer.isView(value))nodes[id]={kind:'value',value};
  else if(value instanceof Map)nodes[id]={kind:'map',items:[...value].map(([k,v])=>[pack(k),pack(v)])};
  else if(Array.isArray(value))nodes[id]={kind:'array',items:value.map(pack)};
  else nodes[id]={kind:'object',items:Object.entries(value).filter(([,v])=>typeof v!=='function'&&v!==undefined).map(([k,v])=>[k,pack(v)])};
  return {$ref:id};
 }
 const reference=pack(root);return {format:'VTOSTART1',reference,nodes};
}
export function decodeStartupGraph(data){
 if(data.format!=='VTOSTART1')return data;
 if(!Array.isArray(data.nodes)||data.nodes.length>1000000)throw Error('Invalid startup graph');
 const objects=data.nodes.map(n=>n.kind==='value'?n.value:n.kind==='map'?new Map():n.kind==='array'?[]:{});
 const read=v=>{if(v&&typeof v==='object'&&Object.hasOwn(v,'$ref')){if(!Number.isInteger(v.$ref)||v.$ref<0||v.$ref>=objects.length)throw Error('Invalid startup reference');return objects[v.$ref];}return v;};
 data.nodes.forEach((node,i)=>{
  const out=objects[i];
  if(node.kind==='array')for(const value of node.items)out.push(read(value));
  if(node.kind==='map')for(const [k,v]of node.items)out.set(read(k),read(v));
  if(node.kind==='object')for(const [k,v]of node.items)Object.defineProperty(out,k,{value:read(v),enumerable:true,writable:true,configurable:true});
 });
 return read(data.reference);
}
