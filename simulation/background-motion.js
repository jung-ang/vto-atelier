export function moveBackground(mesh,positions,previous,velocity,pins,step,steps,h){
 if(!pins)return;
 const offset=positions.length,alpha=(step+1)/steps;
 for(const group of mesh.groups){
  if(!group.kinematic)continue;
  const start=4*group.start,end=start+4*group.count;
  previous.set(positions.subarray(start,end),start);
  if(step+1===steps)positions.set(pins.subarray(start,end),start);
  else for(let j=start;j<end;j+=4)for(let k=j;k<j+3;k++)
   positions[k]=pins[offset+k]+alpha*(pins[k]-pins[offset+k]);
  for(let j=start;j<end;j+=4){
   for(let k=j;k<j+3;k++)velocity[k]=(positions[k]-previous[k])/h;
   positions[j+3]=previous[j+3]=velocity[j+3]=0;
  }
 }
}
export function protectBackgroundFaces(mesh,group,positions,body,work,radius) {
 const {delta,count}=work,first=group.start,end=first+group.count,indices=mesh.idx;
 delta.fill(0,first*3,end*3);count.fill(0,first,end);
 const center=[0,0,0],seat=group.seatInfluence;
 for(let i=group.indexStart;i<group.indexEnd;i+=3){
  const a=4*indices[i],b=4*indices[i+1],c=4*indices[i+2];
  const movable=positions[a+3]+positions[b+3]+positions[c+3];
  if(!movable)continue;
  for(let k=0;k<3;k++)center[k]=(positions[a+k]+positions[b+k]+positions[c+k])/3;
  const wide=seat && (seat[indices[i]-first]||seat[indices[i+1]-first]||seat[indices[i+2]-first]);
  const hit=body.nearest(center,wide?radius:.00705);
  if(!hit||hit.d>=0)continue;
  const shift=Math.min(.014,.007-hit.d)*3/movable;
  for(let j=i;j<i+3;j++){
   const v=indices[j];if(!positions[4*v+3])continue;
   count[v]++;
   for(let k=0;k<3;k++)delta[3*v+k]+=shift*hit.n[k];
  }
 }
 for(let v=first;v<end;v++){
  if(!count[v])continue;
  const j=3*v,x=delta[j],y=delta[j+1],z=delta[j+2];
  const scale=Math.min(1/count[v],.007/Math.max(1e-20,Math.hypot(x,y,z)));
  positions[4*v]+=scale*x;positions[4*v+1]+=scale*y;positions[4*v+2]+=scale*z;
 }
}
