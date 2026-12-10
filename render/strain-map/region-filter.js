import {heatmapVisible} from './overlay.js';

                                                                     
                                                                  
                                                                     
                                                                              
                                                                              
                                                                               
                                                                               
export const HEATMAP_REGION_OPTIONS={enabled:false,radius:.02,minArea:.003};                

export function createHeatmapRegionFilter(mesh,options=HEATMAP_REGION_OPTIONS){
 if(options.enabled===false)return {apply:values=>({values,kept:0,removed:0})};
 const {radius,minArea}=options,n=mesh.r.length/4,r=mesh.r;
 const neighbors=Array.from({length:n},()=>new Map()),area=new Float64Array(n);
 const eligible=i=>!mesh.owner||mesh.owner[i]!==0;
 const edge=(a,b,length)=>{if(!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<0||a>=n||b>=n||a===b||!eligible(a)||!eligible(b))return;const old=neighbors[a].get(b);if(old===undefined||length<old){neighbors[a].set(b,length);neighbors[b].set(a,length);}};
 const length=(a,b)=>Math.hypot(r[4*a]-r[4*b],r[4*a+1]-r[4*b+1],r[4*a+2]-r[4*b+2]);
 for(let t=0;t<mesh.idx.length;t+=3){
  const [a,b,c]=mesh.idx.subarray(t,t+3);if(!eligible(a)||!eligible(b)||!eligible(c))continue;
  const ux=r[4*b]-r[4*a],uy=r[4*b+1]-r[4*a+1],uz=r[4*b+2]-r[4*a+2],vx=r[4*c]-r[4*a],vy=r[4*c+1]-r[4*a+1],vz=r[4*c+2]-r[4*a+2];
  const share=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)/6;
  if(!Number.isFinite(share))continue;area[a]+=share;area[b]+=share;area[c]+=share;
  edge(a,b,length(a,b));edge(b,c,length(b,c));edge(c,a,length(c,a));
 }
 for(const group of mesh.groups||[]){
  const pairs=group.weldPairs||[],offset=group.start||0;
  if(pairs.length&&typeof pairs[0]==='number'){for(let i=0;i+1<pairs.length;i+=2)edge(offset+pairs[i],offset+pairs[i+1],0);}
  else for(const pair of pairs)if(pair?.length>=2)edge(offset+pair[0],offset+pair[1],0);
 }
 const graph=neighbors.map(row=>[...row]),distance=new Float64Array(n),parent=new Int32Array(n),componentArea=new Float64Array(n),keep=new Uint8Array(n),seeds=new Uint8Array(n);
 const heap=[],heapDistance=[];let filtered=null;
 function push(id,d){let i=heap.length;heap.push(id);heapDistance.push(d);while(i){const p=(i-1)>>1;if(heapDistance[p]<=d)break;heap[i]=heap[p];heapDistance[i]=heapDistance[p];i=p;}heap[i]=id;heapDistance[i]=d;}
 function pop(){const id=heap[0],d=heapDistance[0],last=heap.pop(),lastD=heapDistance.pop();if(heap.length){let i=0;while(2*i+1<heap.length){let child=2*i+1;if(child+1<heap.length&&heapDistance[child+1]<heapDistance[child])child++;if(heapDistance[child]>=lastD)break;heap[i]=heap[child];heapDistance[i]=heapDistance[child];i=child;}heap[i]=last;heapDistance[i]=lastD;}return [id,d];}
 function find(i){while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;}
 function union(a,b){a=find(a);b=find(b);if(a!==b)parent[b]=a;}
 return {apply(values,component=0){
  if(!values||values.length<n*4)return {values,kept:0,removed:0};
  if(!filtered||filtered.length!==values.length)filtered=new Float32Array(values.length);filtered.set(values);
  distance.fill(Infinity);componentArea.fill(0);keep.fill(0);seeds.fill(0);heap.length=heapDistance.length=0;
  for(let i=0;i<n;i++){parent[i]=i;if(eligible(i)&&heatmapVisible(values[4*i+component])){seeds[i]=1;distance[i]=0;push(i,0);}}
  while(heap.length){const [i,d]=pop();if(d!==distance[i])continue;for(const [j,w]of graph[i]){const next=d+w;if(next<=radius&&next<distance[j]){distance[j]=next;push(j,next);}}}
                                                                             
  for(let i=0;i<n;i++)if(distance[i]<=radius)for(const [j,w]of graph[i])if(j>i&&distance[j]<=radius&&distance[i]+w+distance[j]<=2*radius+1e-9)union(i,j);
  for(let i=0;i<n;i++)if(distance[i]<=radius)componentArea[find(i)]+=area[i];
  let kept=0,removed=0;
  for(let i=0;i<n;i++)if(seeds[i]){if(componentArea[find(i)]+1e-12>=minArea){keep[i]=1;kept++;}else{filtered[4*i+component]=0;removed++;}}
  return {values:filtered,kept,removed};
 }};
}
