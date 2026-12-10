const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const sub = (a,b) => a.map((x,k)=>x-b[k]);
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function unit(v) { const n=Math.hypot(...v); return n>1e-6?v.map(x=>x/n):null; }

function markers(ids, vertices, stride) {
  const centers=ids.map(group=>{
    const c=[0,0,0];
    for (const i of group) for(let k=0;k<3;k++) c[k]+=vertices[stride*i+k];
    return c.map(x=>x/group.length);
  });
  const [hip,left,right]=centers, bust=left.map((x,k)=>(x+right[k])/2);
  const up=unit(sub(bust,hip));
  const forward=up&&unit(cross(sub(right,left),up));
  return forward ? {origin:hip,basis:[cross(up,forward),up,forward]} : null;
}

 
 
export function prepareTorsoFrame(avatar) {
  const m=avatar?.meta, v=avatar?.vertices;
  if (!m || !(m.yBust>m.yHip) || !(m.height>0) || !v) return null;
  const z=m.zCenter||0, width=m.coreHalfWidth||m.height*.12;
  const ids=[[],[],[]];
  for(let i=0;i<v.length/6;i++){
    const x=v[6*i], y=v[6*i+1];
    if(Math.abs(x)>width*.80)continue;
    if(Math.abs(y-m.yHip)<m.height*.02)ids[0].push(i);
    if(Math.abs(y-m.yBust)<m.height*.02 && Math.abs(x)>width*.12)ids[x<0?1:2].push(i);
  }
  const bind=ids.every(g=>g.length>0)?markers(ids,v,6):null;
  return {ids,bind,origin:[0,m.yHip,z],chest:m.yBust-m.yHip,
    abdomen:.36*(m.yBust-m.yHip),halfBand:.038*m.height,halfWidth:width};
}

export function posedTorsoFrame(frame, bodyPositions) {
  if(!frame)return null;
  const {bind,origin,chest,abdomen,halfBand,halfWidth}=frame;
  const pose=bind&&bodyPositions&&markers(frame.ids,bodyPositions,4);
  if(!pose)return {origin,up:[0,1,0],right:[1,0,0],front:[0,0,1],chest,abdomen,halfBand,halfWidth};
  const rotate=v=>{
    const c=bind.basis.map(axis=>dot(axis,v));
    return [0,1,2].map(k=>pose.basis.reduce((sum,axis,j)=>sum+c[j]*axis[k],0));
  };
  const offset=rotate(sub(origin,bind.origin));
  return {origin:pose.origin.map((x,k)=>x+offset[k]),up:rotate([0,1,0]),right:rotate([1,0,0]),front:rotate([0,0,1]),chest,abdomen,halfBand,halfWidth};
}

 
 
export function torsoBandMeans(field,p,frame) {
  if(!frame)return {chest:null,abdomen:null};
  const {origin,up,front,chest,abdomen,halfBand}=frame;
  let cs=0,cw=0,as=0,aw=0;
  for(let i=0;i<field.n;i++){
    const w=field.area[i];
    if(!(w>0))continue;
    const x=p[4*i]-origin[0],y=p[4*i+1]-origin[1],z=p[4*i+2]-origin[2];
    if(x*front[0]+y*front[1]+z*front[2]<=0)continue;
    const h=x*up[0]+y*up[1]+z*up[2],value=field.values[i];
    if(Math.abs(h-chest)<halfBand){cs+=w*value;cw+=w;}
    if(Math.abs(h-abdomen)<halfBand){as+=w*value;aw+=w;}
  }
  return {chest:cw?cs/cw:null,abdomen:aw?as/aw:null};
}
