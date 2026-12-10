const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>{const length=Math.hypot(...a);return a.map(v=>v/length);};
const blend=(points,weights)=>[0,1,2].map(axis=>points.reduce((sum,p,i)=>sum+p[axis]*weights[i],0));
function frame(points) {
 const x=unit(sub(points[1],points[0]));
 const z=unit(cross(sub(points[1],points[0]),sub(points[2],points[0])));
 return [x,cross(z,x),z];
}
function closest(p,a,b,c) {
 const ab=sub(b,a),ac=sub(c,a),ap=sub(p,a),d1=dot(ab,ap),d2=dot(ac,ap);
 if(d1<=0&&d2<=0)return [1,0,0];
 const bp=sub(p,b),d3=dot(ab,bp),d4=dot(ac,bp);
 if(d3>=0&&d4<=d3)return [0,1,0];
 const vc=d1*d4-d3*d2;
 if(vc<=0&&d1>=0&&d3<=0){const v=d1/(d1-d3);return [1-v,v,0];}
 const cp=sub(p,c),d5=dot(ab,cp),d6=dot(ac,cp);
 if(d6>=0&&d5<=d6)return [0,0,1];
 const vb=d5*d2-d1*d6;
 if(vb<=0&&d2>=0&&d6<=0){const w=d2/(d2-d6);return [1-w,0,w];}
 const va=d3*d6-d5*d4;
 if(va<=0&&d4-d3>=0&&d5-d6>=0){const w=(d4-d3)/(d4-d3+d5-d6);return [0,1-w,w];}
 const v=vb/(va+vb+vc),w=vc/(va+vb+vc);return [1-v-w,v,w];
}
const boundsDistance=(point,node)=>point.reduce((sum,v,i)=>sum+Math.max(node.min[i]-v,0,v-node.max[i])**2,0);
function tree(triangles) {
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(const triangle of triangles)for(let axis=0;axis<3;axis++){min[axis]=Math.min(min[axis],triangle.min[axis]);max[axis]=Math.max(max[axis],triangle.max[axis]);}
 if(triangles.length<=8)return {min,max,triangles};
 const spans=max.map((v,i)=>v-min[i]),axis=spans.indexOf(Math.max(...spans));
 triangles.sort((a,b)=>a.min[axis]+a.max[axis]-b.min[axis]-b.max[axis]);
 const middle=triangles.length>>1;
 return {min,max,left:tree(triangles.slice(0,middle)),right:tree(triangles.slice(middle))};
}

                                                                               
                                                                                   
export function placeAttachedPanel(child,parents,placedPositions) {
 if(!child.savedPositions||child.savedPositions.length!==child.n*3||!parents.length)return null;
 const triangles=[];
 for(const {panel,start} of parents) {
  if(!panel.savedPositions||panel.savedPositions.length!==panel.n*3)continue;
  for(let i=0;i<panel.idx.length;i+=3) {
   const ids=Array.from(panel.idx.subarray(i,i+3));
   const source=ids.map(id=>Array.from(panel.savedPositions.subarray(3*id,3*id+3),v=>v*.001));
   const target=ids.map(id=>Array.from(placedPositions.slice(4*(start+id),4*(start+id)+3)));
   if([...source.flat(),...target.flat()].some(v=>!Number.isFinite(v)))continue;
   if([source,target].some(points=>Math.hypot(...cross(sub(points[1],points[0]),sub(points[2],points[0])))<=1e-12))continue;
   triangles.push({source,target,sourceFrame:frame(source),targetFrame:frame(target),
    min:[0,1,2].map(axis=>Math.min(...source.map(p=>p[axis]))),
    max:[0,1,2].map(axis=>Math.max(...source.map(p=>p[axis])))});
  }
 }
 if(!triangles.length)return null;
 const root=tree(triangles),result=[];
 for(let vertex=0;vertex<child.n;vertex++) {
  const point=Array.from(child.savedPositions.subarray(3*vertex,3*vertex+3),v=>v*.001);
  if(!point.every(Number.isFinite))return null;
  let best=null,bestDistance=Infinity;
  const visit=node=>{
   if(boundsDistance(point,node)>bestDistance)return;
   if(node.triangles) {
    for(const triangle of node.triangles) {
     if(boundsDistance(point,triangle)>bestDistance)continue;
     const weights=closest(point,...triangle.source),delta=sub(point,blend(triangle.source,weights)),distance=dot(delta,delta);
     if(distance<bestDistance){bestDistance=distance;best={triangle,weights,delta};}
    }
   }else {
    const [near,far]=boundsDistance(point,node.left)<=boundsDistance(point,node.right)?[node.left,node.right]:[node.right,node.left];
    visit(near);visit(far);
   }
  };
  visit(root);
  if(!best)return null;
  const {triangle,weights,delta}=best,target=blend(triangle.target,weights);
  for(let basis=0;basis<3;basis++) {
   const offset=dot(delta,triangle.sourceFrame[basis]);
   for(let axis=0;axis<3;axis++)target[axis]+=offset*triangle.targetFrame[basis][axis];
  }
  result.push(target);
 }
 return result;
}
