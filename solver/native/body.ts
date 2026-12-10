                                                                             
                                                                                   
import {findCubicRoots,rootAt} from './cloth';
let np:i32=0,nf:i32=0,bn:i32=0;
let p=new Float32Array(0),nodes=new Float32Array(0),posed=new Float32Array(0);
let idx=new Uint32Array(0),tri=new Uint32Array(0),counts=new Uint32Array(0);
let geom=new Float64Array(0),surface=new Float64Array(0),delta=new Float64Array(0),motion=new Float64Array(0);
let f=new Float64Array(32),stack=new Int32Array(128),stats=new Float64Array(8),table=new Uint32Array(16),nearestOut=new Float64Array(16);
let gridRows=new Uint32Array(0),gridIds=new Uint32Array(0),large=new Uint32Array(0),rank=new Uint32Array(0),seen=new Uint32Array(0),queryFaces=new Uint32Array(0),queryCount:i32=0,queryStamp:u32=0,useQuery:bool=false,gridOK:bool=false,hashedGrid:bool=false,gridCell:f64=1,glx:i32=0,gly:i32=0,glz:i32=0,gnx:i32=0,gny:i32=0,gnz:i32=0,nLarge:i32=0;
let q0:f64=0,q1:f64=0,q2:f64=0,q3:f64=0,q4:f64=0,q5:f64=0,ht:f64=0,hu:f64=0,hv:f64=0;
let cellBounds=new Int32Array(0);
let searchBoxes=new Float64Array(0),searchNodes=new Float32Array(0),searchX:f64=0,searchY:f64=0,searchZ:f64=0,poseAlpha:f64=1;
export function bodySearchOffset(x:f64,y:f64,z:f64):void{searchX=x;searchY=y;searchZ=z;}
let oldGeom=new Float64Array(0),rootGeom=new Float64Array(32);
export function bodyConfigure(vertices:i32,faces:i32,bodyN:i32,nodeLength:i32,indexLength:i32):usize{
 np=vertices;nf=faces;bn=bodyN;searchBoxes=new Float64Array(nf*6);p=new Float32Array(4*np);idx=new Uint32Array(indexLength);geom=new Float64Array(nf*32);nodes=new Float32Array(nodeLength);searchNodes=new Float32Array(nodeLength);tri=new Uint32Array(nf*4);posed=new Float32Array(bn*8);surface=new Float64Array(np*12);delta=new Float64Array(np*3);motion=new Float64Array(np*3);counts=new Uint32Array(np);
 table[0]=<u32>p.dataStart;table[1]=<u32>idx.dataStart;table[2]=<u32>geom.dataStart;table[3]=<u32>nodes.dataStart;table[4]=<u32>tri.dataStart;table[5]=<u32>posed.dataStart;table[6]=<u32>surface.dataStart;table[7]=<u32>stats.dataStart;table[8]=<u32>nearestOut.dataStart;table[14]=<u32>searchNodes.dataStart;table[15]=<u32>searchBoxes.dataStart;return table.dataStart;
}
export function bodyGridReserve(rows:i32,ids:i32,big:i32):usize{if(gridRows.length<rows)gridRows=new Uint32Array(rows+rows/4+32);if(gridIds.length<ids)gridIds=new Uint32Array(ids+ids/4+32);if(large.length<big)large=new Uint32Array(big+32);if(rank.length!=nf){rank=new Uint32Array(nf);seen=new Uint32Array(nf);queryFaces=new Uint32Array(nf);cellBounds=new Int32Array(nf*6);}table[9]=<u32>gridRows.dataStart;table[10]=<u32>gridIds.dataStart;table[11]=<u32>large.dataStart;table[12]=<u32>rank.dataStart;table[13]=<u32>cellBounds.dataStart;return table.dataStart;}
export function bodyGridConfig(cell:f64,lx:i32,ly:i32,lz:i32,nx:i32,ny:i32,nz:i32,big:i32,enabled:bool,hashed:bool):void{hashedGrid=hashed;gridCell=cell;glx=lx;gly=ly;glz=lz;gnx=nx;gny=ny;gnz=nz;nLarge=big;gridOK=enabled;}
export function bodyUseCandidates(on:bool):void{useQuery=on;}
function appendFace(face:i32):void{if(seen[face]==queryStamp)return;seen[face]=queryStamp;queryFaces[queryCount++]=face;}
function sortFaces(lo:i32,hi:i32):void{while(lo<hi){let a=lo,b=hi;const pivot=rank[queryFaces[(lo+hi)>>1]];while(a<=b){while(rank[queryFaces[a]]<pivot)a++;while(rank[queryFaces[b]]>pivot)b--;if(a<=b){const q=queryFaces[a];queryFaces[a++]=queryFaces[b];queryFaces[b--]=q;}}if(b-lo<hi-a){if(lo<b)sortFaces(lo,b);lo=a;}else{if(a<hi)sortFaces(a,hi);hi=b;}}}
export function bodyCandidates(lx:f64,ly:f64,lz:f64,hx:f64,hy:f64,hz:f64):void{
 queryCount=0;queryStamp++;if(queryStamp==0){seen.fill(0);queryStamp=1;}
 const ax=<i32>Math.floor(lx/gridCell),ay=<i32>Math.floor(ly/gridCell),az=<i32>Math.floor(lz/gridCell),bx=<i32>Math.floor(hx/gridCell),by=<i32>Math.floor(hy/gridCell),bz=<i32>Math.floor(hz/gridCell);
 if(gridOK&&(<f64>bx-ax+1)*(<f64>by-ay+1)*(<f64>bz-az+1)<=512){for(let j=0;j<nLarge;j++)appendFace(<i32>large[j]);const x0=hashedGrid?ax:<i32>Math.max(ax,glx),y0=hashedGrid?ay:<i32>Math.max(ay,gly),z0=hashedGrid?az:<i32>Math.max(az,glz),x1=hashedGrid?bx:<i32>Math.min(bx,glx+gnx-1),y1=hashedGrid?by:<i32>Math.min(by,gly+gny-1),z1=hashedGrid?bz:<i32>Math.min(bz,glz+gnz-1);for(let z=z0;z<=z1;z++)for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const bucket=hashedGrid?<i32>(<u32>(x*(-0x72594cbd)+y*(-0x27e9c7bf)+z*(-0x34e54ce1))%<u32>gnx):x-glx+gnx*(y-gly+gny*(z-glz));for(let j=gridRows[bucket];j<gridRows[bucket+1];j++){const face=<i32>gridIds[j],at=6*face;if(hashedGrid&&(x<cellBounds[at]||y<cellBounds[at+1]||z<cellBounds[at+2]||x>cellBounds[at+3]||y>cellBounds[at+4]||z>cellBounds[at+5]))continue;appendFace(face);}}}
 else {let size=1;stack[0]=0;while(size>0){const at=8*stack[--size];if(searchNodes[at]>hx||searchNodes[at+1]>hy||searchNodes[at+2]>hz||searchNodes[at+4]<lx||searchNodes[at+5]<ly||searchNodes[at+6]<lz)continue;const left=<i32>searchNodes[at+3],right=<i32>searchNodes[at+7];if(left>=0){if(size+2>128)unreachable();stack[size++]=left;stack[size++]=right;}else for(let face=right;face<right-left;face++)appendFace(face);}}
 let count=0;for(let j=0;j<queryCount;j++){const face=queryFaces[j],at=6*face;if(searchBoxes[at]>hx||searchBoxes[at+1]>hy||searchBoxes[at+2]>hz||searchBoxes[at+3]<lx||searchBoxes[at+4]<ly||searchBoxes[at+5]<lz)continue;queryFaces[count++]=face;}queryCount=count;if(queryCount>1)sortFaces(0,queryCount-1);
}
function bary(d:Float64Array,o:i32,x:f64,y:f64,z:f64):bool{
 const rx=x-d[o],ry=y-d[o+1],rz=z-d[o+2],ru=rx*d[o+18]+ry*d[o+19]+rz*d[o+20],rv=rx*d[o+21]+ry*d[o+22]+rz*d[o+23],den=d[o+27];
 if(den<1e-20){q3=-1;q4=-1;q5=-1;return false;}q4=(d[o+26]*ru-d[o+25]*rv)/den;q5=(d[o+24]*rv-d[o+25]*ru)/den;q3=1-q4-q5;return q3>=-.0001&&q3<=1.0001&&q4>=-.0001&&q4<=1.0001&&q5>=-.0001&&q5<=1.0001;
}
                                                                              
export function bodyPose(alpha:f64,previousAlpha:f64,winding:f64,reusePrevious:bool):void{poseAlpha=alpha;
 if(oldGeom.length!=geom.length)oldGeom=new Float64Array(geom.length);if(reusePrevious)oldGeom.set(geom);
 for(let face=0;face<nf;face++){const at=32*face;for(let j=0;j<3;j++){const a=4*<i32>tri[4*face+j],b=4*bn+a;for(let k=0;k<3;k++)geom[at+3*j+k]=<f64>posed[b+k]+(<f64>posed[a+k]-posed[b+k])*alpha;}
  for(let k=0;k<3;k++){geom[at+12+k]=Math.min(geom[at+k],Math.min(geom[at+3+k],geom[at+6+k]));geom[at+15+k]=Math.max(geom[at+k],Math.max(geom[at+3+k],geom[at+6+k]));geom[at+18+k]=geom[at+3+k]-geom[at+k];geom[at+21+k]=geom[at+6+k]-geom[at+k];}
  const ux=geom[at+18],uy=geom[at+19],uz=geom[at+20],vx=geom[at+21],vy=geom[at+22],vz=geom[at+23],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,uu=ux*ux+uy*uy+uz*uz,uv=ux*vx+uy*vy+uz*vz,vv=vx*vx+vy*vy+vz*vz,len=Math.sqrt(nx*nx+ny*ny+nz*nz);geom[at+9]=len>0?nx/len*winding:0;geom[at+10]=len>0?ny/len*winding:0;geom[at+11]=len>0?nz/len*winding:0;geom[at+24]=uu;geom[at+25]=uv;geom[at+26]=vv;geom[at+27]=uu*vv-uv*uv;geom[at+28]=len;geom[at+29]=nx;geom[at+30]=ny;geom[at+31]=nz;
  if(!reusePrevious){for(let j=0;j<3;j++){const a=4*<i32>tri[4*face+j],b=4*bn+a;for(let k=0;k<3;k++)oldGeom[at+3*j+k]=<f64>posed[b+k]+(<f64>posed[a+k]-posed[b+k])*previousAlpha;}
  completeGeometry(oldGeom,at);}
 }
}
function completeGeometry(d:Float64Array,at:i32):void{for(let k=0;k<3;k++){d[at+12+k]=Math.min(d[at+k],Math.min(d[at+3+k],d[at+6+k]));d[at+15+k]=Math.max(d[at+k],Math.max(d[at+3+k],d[at+6+k]));d[at+18+k]=d[at+3+k]-d[at+k];d[at+21+k]=d[at+6+k]-d[at+k];}const ux=d[at+18],uy=d[at+19],uz=d[at+20],vx=d[at+21],vy=d[at+22],vz=d[at+23],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,uu=ux*ux+uy*uy+uz*uz,uv=ux*vx+uy*vy+uz*vz,vv=vx*vx+vy*vy+vz*vz;d[at+24]=uu;d[at+25]=uv;d[at+26]=vv;d[at+27]=uu*vv-uv*uv;d[at+29]=nx;d[at+30]=ny;d[at+31]=nz;}
export function bodySweepMoving(ox:f64,oy:f64,oz:f64,x:f64,y:f64,z:f64,steps:f64):usize{
 const lx=Math.min(ox,x)-.007,ly=Math.min(oy,y)-.007,lz=Math.min(oz,z)-.007,hx=Math.max(ox,x)+.007,hy=Math.max(oy,y)+.007,hz=Math.max(oz,z)+.007;let size=useQuery?0:1,cursor=0,best=2.;stack[0]=0;nearestOut[0]=2;
 while(size>0||(useQuery&&cursor<queryCount)){let left:i32=-1,right:i32=0;if(useQuery){right=<i32>queryFaces[cursor++];}else{const node=8*stack[--size];if(nodes[node]>hx||nodes[node+1]>hy||nodes[node+2]>hz||nodes[node+4]<lx||nodes[node+5]<ly||nodes[node+6]<lz)continue;left=<i32>nodes[node+3];right=<i32>nodes[node+7];if(left>=0){if(size+2>128)unreachable();stack[size++]=left;stack[size++]=right;continue;}}
  for(let face=right;face<right-left;face++){const at=32*face,o=oldGeom,d=geom;if(Math.min(o[at+12],d[at+12])>hx||Math.min(o[at+13],d[at+13])>hy||Math.min(o[at+14],d[at+14])>hz||Math.max(o[at+15],d[at+15])<lx||Math.max(o[at+16],d[at+16])<ly||Math.max(o[at+17],d[at+17])<lz)continue;
   const rx=ox-o[at],ry=oy-o[at+1],rz=oz-o[at+2],dx=(x-ox)-(d[at]-o[at]),dy=(y-oy)-(d[at+1]-o[at+1]),dz=(z-oz)-(d[at+2]-o[at+2]),ux=o[at+18],uy=o[at+19],uz=o[at+20],vx=o[at+21],vy=o[at+22],vz=o[at+23],du=d[at+18]-ux,duy=d[at+19]-uy,duz=d[at+20]-uz,dv=d[at+21]-vx,dvy=d[at+22]-vy,dvz=d[at+23]-vz,nx=o[at+29],ny=o[at+30],nz=o[at+31],dnx=(duy*vz-duz*vy)+(uy*dvz-uz*dvy),dny=(duz*vx-du*vz)+(uz*dv-ux*dvz),dnz=(du*vy-duy*vx)+(ux*dvy-uy*dv),ddx=duy*dvz-duz*dvy,ddy=duz*dv-du*dvz,ddz=du*dvy-duy*dv;
   const nr=findCubicRoots(rx*nx+ry*ny+rz*nz,(dx*nx+dy*ny+dz*nz)+(rx*dnx+ry*dny+rz*dnz),(dx*dnx+dy*dny+dz*dnz)+(rx*ddx+ry*ddy+rz*ddz),dx*ddx+dy*ddy+dz*ddz);
   for(let j=0;j<nr;j++){const time=rootAt(j);if(time>=best)continue;for(let k=0;k<9;k++)rootGeom[k]=o[at+k]+(d[at+k]-o[at+k])*time;completeGeometry(rootGeom,0);if(!bary(rootGeom,0,ox+(x-ox)*time,oy+(y-oy)*time,oz+(z-oz)*time)||d[at+28]<1e-10)continue;best=time;nearestOut[0]=time;nearestOut[1]=d[at]*q3+d[at+3]*q4+d[at+6]*q5;nearestOut[2]=d[at+1]*q3+d[at+4]*q4+d[at+7]*q5;nearestOut[3]=d[at+2]*q3+d[at+5]*q4+d[at+8]*q5;nearestOut[4]=d[at+9];nearestOut[5]=d[at+10];nearestOut[6]=d[at+11];nearestOut[7]=q3;nearestOut[8]=q4;nearestOut[9]=q5;let mx=0.,my=0.,mz=0.;for(let k=0;k<3;k++){const id=4*<i32>tri[4*face+k],old=4*bn+id,w=k==0?q3:k==1?q4:q5;mx+=w*((<f64>posed[id]-posed[old])/steps);my+=w*((<f64>posed[id+1]-posed[old+1])/steps);mz+=w*((<f64>posed[id+2]-posed[old+2])/steps);}nearestOut[10]=mx;nearestOut[11]=my;nearestOut[12]=mz;break;}
  }
 }return nearestOut.dataStart;
}
function closest(d:Float64Array,o:i32,x:f64,y:f64,z:f64):void{
 if(bary(d,o,x,y,z)){q0=d[o]*q3+d[o+3]*q4+d[o+6]*q5;q1=d[o+1]*q3+d[o+4]*q4+d[o+7]*q5;q2=d[o+2]*q3+d[o+5]*q4+d[o+8]*q5;return;}
 let best=Infinity;for(let e=0;e<3;e++){const a=o+e*3,b=o+(e+1)%3*3,ux=d[b]-d[a],uy=d[b+1]-d[a+1],uz=d[b+2]-d[a+2],t=Math.max(0,Math.min(1,((x-d[a])*ux+(y-d[a+1])*uy+(z-d[a+2])*uz)/Math.max(ux*ux+uy*uy+uz*uz,1e-20))),X=d[a]+ux*t,Y=d[a+1]+uy*t,Z=d[a+2]+uz*t,dx=x-X,dy=y-Y,dz=z-Z,ds=dx*dx+dy*dy+dz*dz;if(ds<best){best=ds;q0=X;q1=Y;q2=Z;}}
 bary(d,o,q0,q1,q2);
}
function boxDistance(x:f64,y:f64,z:f64,node:i32):f64{const a=8*node,dx=Math.max(0,Math.max(nodes[a]-x,x-nodes[a+4])),dy=Math.max(0,Math.max(nodes[a+1]-y,y-nodes[a+5])),dz=Math.max(0,Math.max(nodes[a+2]-z,z-nodes[a+6]));return dx*dx+dy*dy+dz*dz;}
export function bodyNearest(x:f64,y:f64,z:f64,radius:f64,steps:f64):usize{
 let size=useQuery?0:1,cursor=0,best=radius*radius;stack[0]=0;nearestOut[0]=-1;
 while(size>0||(useQuery&&cursor<queryCount)){let left:i32=-1,right:i32=0;if(useQuery){right=<i32>queryFaces[cursor++];}else{const node=stack[--size],a=8*node;if(boxDistance(x,y,z,node)>best)continue;left=<i32>nodes[a+3];right=<i32>nodes[a+7];if(left>=0){const dl=boxDistance(x,y,z,left),dr=boxDistance(x,y,z,right);if(size+2>128)unreachable();if(dl<dr){if(dr<=best)stack[size++]=right;if(dl<=best)stack[size++]=left;}else{if(dl<=best)stack[size++]=left;if(dr<=best)stack[size++]=right;}continue;}}
  for(let face=right;face<right-left;face++){const at=32*face;if(geom[at+28]<1e-10)continue;
   const ex=.0003*(geom[at+15]-geom[at+12]),ey=.0003*(geom[at+16]-geom[at+13]),ez=.0003*(geom[at+17]-geom[at+14]),bx=Math.max(0,Math.max(geom[at+12]-ex-x,x-geom[at+15]-ex)),by=Math.max(0,Math.max(geom[at+13]-ey-y,y-geom[at+16]-ey)),bz=Math.max(0,Math.max(geom[at+14]-ez-z,z-geom[at+17]-ez)),plane=(x-geom[at])*geom[at+9]+(y-geom[at+1])*geom[at+10]+(z-geom[at+2])*geom[at+11];if(bx*bx+by*by+bz*bz>best+1e-18||plane*plane>best+1e-18)continue;closest(geom,at,x,y,z);const dx=x-q0,dy=y-q1,dz=z-q2,ds=dx*dx+dy*dy+dz*dz;if(ds>=best)continue;best=ds;nearestOut[0]=face;nearestOut[1]=q0;nearestOut[2]=q1;nearestOut[3]=q2;nearestOut[4]=geom[at+9];nearestOut[5]=geom[at+10];nearestOut[6]=geom[at+11];nearestOut[7]=dx*geom[at+9]+dy*geom[at+10]+dz*geom[at+11];let mx=0.,my=0.,mz=0.;for(let j=0;j<3;j++){const id=tri[4*face+j],now=4*id,old=4*(bn+id),w=j==0?q3:j==1?q4:q5;mx+=w*((<f64>posed[now]-posed[old])/steps);my+=w*((<f64>posed[now+1]-posed[old+1])/steps);mz+=w*((<f64>posed[now+2]-posed[old+2])/steps);}nearestOut[8]=mx;nearestOut[9]=my;nearestOut[10]=mz;}
 }return nearestOut.dataStart;
}
export function bodySweep(ox:f64,oy:f64,oz:f64,x:f64,y:f64,z:f64):usize{
 const lx=Math.min(ox,x)-.007,ly=Math.min(oy,y)-.007,lz=Math.min(oz,z)-.007,hx=Math.max(ox,x)+.007,hy=Math.max(oy,y)+.007,hz=Math.max(oz,z)+.007;let size=useQuery?0:1,cursor=0,best=2.;stack[0]=0;nearestOut[0]=2;
 while(size>0||(useQuery&&cursor<queryCount)){let left:i32=-1,right:i32=0;if(useQuery){right=<i32>queryFaces[cursor++];}else{const a=8*stack[--size];if(nodes[a]>hx||nodes[a+1]>hy||nodes[a+2]>hz||nodes[a+4]<lx||nodes[a+5]<ly||nodes[a+6]<lz)continue;left=<i32>nodes[a+3];right=<i32>nodes[a+7];if(left>=0){if(size+2>128)unreachable();stack[size++]=left;stack[size++]=right;continue;}}
  for(let face=right;face<right-left;face++){const at=32*face;if(geom[at+12]>hx||geom[at+13]>hy||geom[at+14]>hz||geom[at+15]<lx||geom[at+16]<ly||geom[at+17]<lz||geom[at+28]<1e-10)continue;const nx=geom[at+29],ny=geom[at+30],nz=geom[at+31],c0=(ox-geom[at])*nx+(oy-geom[at+1])*ny+(oz-geom[at+2])*nz,c1=(x-ox)*nx+(y-oy)*ny+(z-oz)*nz,end=c0+c1;if(c0*end>0||Math.abs(c0)+Math.abs(end)<1e-18||c1==0)continue;const time=-c0/c1;if(time<=1e-6||time>1||time>=best)continue;if(!bary(geom,at,ox+(x-ox)*time,oy+(y-oy)*time,oz+(z-oz)*time))continue;best=time;nearestOut[0]=time;nearestOut[1]=geom[at]*q3+geom[at+3]*q4+geom[at+6]*q5;nearestOut[2]=geom[at+1]*q3+geom[at+4]*q4+geom[at+7]*q5;nearestOut[3]=geom[at+2]*q3+geom[at+5]*q4+geom[at+8]*q5;nearestOut[4]=geom[at+9];nearestOut[5]=geom[at+10];nearestOut[6]=geom[at+11];nearestOut[7]=q3;nearestOut[8]=q4;nearestOut[9]=q5;}
 }return nearestOut.dataStart;
}
function segment(d:Float64Array,o:i32,px:f64,py:f64,pz:f64,qx:f64,qy:f64,qz:f64):bool{
 const dx=qx-px,dy=qy-py,dz=qz-pz,ex=d[o+18],ey=d[o+19],ez=d[o+20],fx=d[o+21],fy=d[o+22],fz=d[o+23],hx=dy*fz-dz*fy,hy=dz*fx-dx*fz,hz=dx*fy-dy*fx,det=ex*hx+ey*hy+ez*hz;if(Math.abs(det)<1e-12)return false;
 const sx=px-d[o],sy=py-d[o+1],sz=pz-d[o+2],u=(sx*hx+sy*hy+sz*hz)/det;if(u<0||u>1)return false;const rx=sy*ez-sz*ey,ry=sz*ex-sx*ez,rz=sx*ey-sy*ex,v=(dx*rx+dy*ry+dz*rz)/det;if(v<0||u+v>1)return false;const t=(fx*rx+fy*ry+fz*rz)/det;if(t<0||t>1)return false;ht=t;hu=u;hv=v;return true;
}
function frame(a:i32,b:i32,c:i32):void{
 for(let k=0;k<3;k++){f[k]=p[a+k];f[k+3]=p[b+k];f[k+6]=p[c+k];f[12+k]=Math.min(f[k],Math.min(f[k+3],f[k+6]));f[15+k]=Math.max(f[k],Math.max(f[k+3],f[k+6]));f[18+k]=f[k+3]-f[k];f[21+k]=f[k+6]-f[k];}
 const ux=f[18],uy=f[19],uz=f[20],vx=f[21],vy=f[22],vz=f[23],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,uu=ux*ux+uy*uy+uz*uz,uv=ux*vx+uy*vy+uz*vz,vv=vx*vx+vy*vy+vz*vz;f[24]=uu;f[25]=uv;f[26]=vv;f[27]=uu*vv-uv*uv;f[28]=Math.sqrt(nx*nx+ny*ny+nz*nz);f[29]=nx;f[30]=ny;f[31]=nz;
}
export function bodyRun(first:i32,last:i32,steps:f64,reverseVertices:bool):usize{
 delta.fill(0);motion.fill(0);counts.fill(0);stats.fill(0);const margin=.007;
 for(let t=first;t<last;t+=3){
  const i0=idx[t],i1=idx[t+1],i2=idx[t+2],a=4*i0,b=4*i1,c=4*i2,m0=<f64>p[a+3],m1=<f64>p[b+3],m2=<f64>p[c+3];if(m0==0&&m1==0&&m2==0)continue;
  frame(a,b,c);const cl=f[28],queryMargin=reverseVertices?margin:1e-8;if(cl<1e-10)continue;const lx=f[12]-queryMargin,ly=f[13]-queryMargin,lz=f[14]-queryMargin,hx=f[15]+queryMargin,hy=f[16]+queryMargin,hz=f[17]+queryMargin,cnx=f[29],cny=f[30],cnz=f[31],pm=queryMargin*cl;
  let best=0.,w0=0.,w1=0.,w2=0.,nx=0.,ny=0.,nz=0.,bw0=0.,bw1=0.,bw2=0.;let faceBest:i32=-1;bodyCandidates(lx+poseAlpha*searchX,ly+poseAlpha*searchY,lz+poseAlpha*searchZ,hx+poseAlpha*searchX,hy+poseAlpha*searchY,hz+poseAlpha*searchZ);
   for(let qi=0;qi<queryCount;qi++){const face=<i32>queryFaces[qi];
    stats[3]++;const at=32*face,d=geom;if(d[at+12]>hx||d[at+13]>hy||d[at+14]>hz||d[at+15]<lx||d[at+16]<ly||d[at+17]<lz)continue;
    const p0=(d[at]-f[0])*cnx+(d[at+1]-f[1])*cny+(d[at+2]-f[2])*cnz,p1=(d[at+3]-f[0])*cnx+(d[at+4]-f[1])*cny+(d[at+5]-f[2])*cnz,p2=(d[at+6]-f[0])*cnx+(d[at+7]-f[1])*cny+(d[at+8]-f[2])*cnz;if((p0>pm&&p1>pm&&p2>pm)||(p0< -pm&&p1< -pm&&p2< -pm)||d[at+28]<1e-10)continue;
    const X=d[at+9],Y=d[at+10],Z=d[at+11],c0=(f[0]-d[at])*X+(f[1]-d[at+1])*Y+(f[2]-d[at+2])*Z,c1=(f[3]-d[at])*X+(f[4]-d[at+1])*Y+(f[5]-d[at+2])*Z,c2=(f[6]-d[at])*X+(f[7]-d[at+1])*Y+(f[8]-d[at+2])*Z;if((c0>queryMargin&&c1>queryMargin&&c2>queryMargin)||(c0< -queryMargin&&c1< -queryMargin&&c2< -queryMargin))continue;
    for(let edge=0;edge<3;edge++){
     const e=at+3*edge,next=(edge+1)%3,en=at+3*next,pe=edge==0?p0:edge==1?p1:p2,pn=next==0?p0:next==1?p1:p2,cePlane=edge==0?c0:edge==1?c1:c2,cnPlane=next==0?c0:next==1?c1:c2;let record=false,bb0=0.,bb1=0.,bb2=0.;
     if(reverseVertices&&Math.abs(pe)<=pm){closest(f,0,d[e],d[e+1],d[e+2]);const rx=q0-d[e],ry=q1-d[e+1],rz=q2-d[e+2],penetration=margin-(rx*X+ry*Y+rz*Z);if(rx*rx+ry*ry+rz*rz<margin*margin&&penetration>best){best=penetration;w0=q3;w1=q4;w2=q5;record=true;if(edge==0)bb0=1;else if(edge==1)bb1=1;else bb2=1;}}
     const ce=3*edge,cn=3*next;if(best<margin&&cePlane*cnPlane<=0&&segment(d,at,f[ce],f[ce+1],f[ce+2],f[cn],f[cn+1],f[cn+2])){stats[1]++;if(margin>best){best=margin;w0=edge==0?1-ht:next==0?ht:0;w1=edge==1?1-ht:next==1?ht:0;w2=edge==2?1-ht:next==2?ht:0;record=true;bb0=1-hu-hv;bb1=hu;bb2=hv;}}
     if(best<margin&&pe*pn<=0&&segment(f,0,d[e],d[e+1],d[e+2],d[en],d[en+1],d[en+2])){stats[1]++;if(margin>best){best=margin;w0=1-hu-hv;w1=hu;w2=hv;record=true;bb0=edge==0?1-ht:next==0?ht:0;bb1=edge==1?1-ht:next==1?ht:0;bb2=edge==2?1-ht:next==2?ht:0;}}
     if(record){nx=X;ny=Y;nz=Z;bw0=bb0;bw1=bb1;bw2=bb2;faceBest=face;}
    }
  }
  if(best>0){const den=m0*w0*w0+m1*w1*w1+m2*w2*w2;if(den<1e-12)continue;stats[0]++;let dx=0.,dy=0.,dz=0.;for(let j=0;j<3;j++){const id=tri[4*faceBest+j],now=4*id,old=4*(bn+id),w=j==0?bw0:j==1?bw1:bw2;dx+=w*((<f64>posed[now]-posed[old])/steps);dy+=w*((<f64>posed[now+1]-posed[old+1])/steps);dz+=w*((<f64>posed[now+2]-posed[old+2])/steps);}
   for(let j=0;j<3;j++){const w=j==0?w0:j==1?w1:w2,m=j==0?m0:j==1?m1:m2,i=j==0?i0:j==1?i1:i2;if(w<=1e-5||m==0)continue;const scale=m*w*Math.min(best,.014)/den;counts[i]++;delta[3*i]+=scale*nx;delta[3*i+1]+=scale*ny;delta[3*i+2]+=scale*nz;motion[3*i]+=dx;motion[3*i+1]+=dy;motion[3*i+2]+=dz;}
  }
 }
 for(let i=0;i<np;i++){const count=counts[i];if(count==0||p[4*i+3]==0)continue;const dx=delta[3*i]/count,dy=delta[3*i+1]/count,dz=delta[3*i+2]/count,len=Math.sqrt(dx*dx+dy*dy+dz*dz);if(len<1e-8)continue;stats[2]++;const scale=Math.min(1,.007/len),s=12*i;p[4*i]=<f32>(<f64>p[4*i]+dx*scale);p[4*i+1]=<f32>(<f64>p[4*i+1]+dy*scale);p[4*i+2]=<f32>(<f64>p[4*i+2]+dz*scale);surface[s]=dx/len;surface[s+1]=dy/len;surface[s+2]=dz/len;for(let k=0;k<3;k++){surface[s+4+k]=p[4*i+k];surface[s+8+k]=motion[3*i+k]/count;}surface[s+3]=1;}
 return stats.dataStart;
}
