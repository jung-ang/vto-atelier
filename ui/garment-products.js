export function groupGarments(entries){
 const products=new Map();
 for(const entry of entries){
  const key=entry.productId||entry.path||entry.title;
  if(!products.has(key))products.set(key,{id:key,title:entry.productTitle||entry.title,variants:[]});
  products.get(key).variants.push(entry);
 }
 return [...products.values()];
}
