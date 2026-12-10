 
 
export class CandidateWindow {
 constructor(constructorPadding=.004){this.padding=constructorPadding;this.entries=new Map();this.hits=0;this.misses=0;}
 clear(){this.entries.clear();}
 query(lookupKey,queryLow,queryHigh,queryFind){
  const queryOld=this.entries.get(lookupKey);
  if(queryOld&&queryLow.every((lowItem,lowIndex)=>lowItem>=queryOld.low[lowIndex]&&queryHigh[lowIndex]<=queryOld.high[lowIndex])){this.hits++;return queryOld.ids;}
  const queryLower=queryLow.map(lowItem=>lowItem-this.padding),queryHeight=queryHigh.map(highItem=>highItem+this.padding),queryIdentifiers=queryFind(queryLower,queryHeight);
  this.entries.set(lookupKey,{low:queryLower,high:queryHeight,ids:queryIdentifiers});this.misses++;return queryIdentifiers;
 }
}
