                                                                               
                                                                             
let n:i32=0,nt:i32=0;
let p=new Float32Array(0),prev=new Float32Array(0),velocity=new Float32Array(0);
let idx=new Uint32Array(0),owner=new Uint32Array(0),excluded=new Uint32Array(0),rows=new Uint32Array(0),pairs=new Uint32Array(0);
let orderRows=new Uint32Array(0),orderTriangles=new Uint32Array(0),orderSide=new Int8Array(0),history=new Uint8Array(0),recovery=new Uint8Array(0);
let frames=new Float64Array(0),oldFrames=new Float64Array(0),poly=new Float64Array(0),delta=new Float64Array(0),impulse=new Float64Array(0),count=new Uint32Array(0),stamp=new Uint32Array(0);
let mask=new Uint8Array(0),gridRows=new Uint32Array(0),gridIds=new Uint32Array(0),large=new Uint32Array(0),seen=new Uint32Array(0),queryStamp:u32=0;
let boxes=new Float64Array(0),ranges=new Float64Array(0),table=new Uint32Array(20),stats=new Float64Array(4),rootFrame=new Float64Array(32),cuts=new Float64Array(4),roots=new Float64Array(4),weights=new Float64Array(3);
let revision:u32=0;
export function clothConfigure(vertices:i32,triangles:i32,adjacency:i32,orders:i32):usize{
 n=vertices;nt=triangles;p=new Float32Array(4*n);prev=new Float32Array(4*n);velocity=new Float32Array(4*n);idx=new Uint32Array(3*nt);owner=new Uint32Array(n);excluded=new Uint32Array(adjacency);rows=new Uint32Array(n+1);pairs=new Uint32Array(1);history=new Uint8Array(n);recovery=new Uint8Array(n);orderRows=new Uint32Array(n+1);orderTriangles=new Uint32Array(orders);orderSide=new Int8Array(orders);frames=new Float64Array(32*nt);oldFrames=new Float64Array(32*nt);poly=new Float64Array(9*nt);delta=new Float64Array(3*n);impulse=new Float64Array(3*n);count=new Uint32Array(n);stamp=new Uint32Array(nt);
 boxes=new Float64Array(nt*6);ranges=new Float64Array(n);mask=new Uint8Array(n);seen=new Uint32Array(nt);
 table[0]=<u32>p.dataStart;table[1]=<u32>prev.dataStart;table[2]=<u32>velocity.dataStart;table[3]=<u32>idx.dataStart;table[4]=<u32>owner.dataStart;table[5]=<u32>excluded.dataStart;table[6]=<u32>rows.dataStart;table[7]=<u32>history.dataStart;table[8]=<u32>recovery.dataStart;table[9]=<u32>orderRows.dataStart;table[10]=<u32>orderTriangles.dataStart;table[11]=<u32>orderSide.dataStart;table[12]=<u32>boxes.dataStart;table[13]=<u32>ranges.dataStart;table[14]=<u32>mask.dataStart;return table.dataStart;
}
export function clothGrid(rowCount:i32,idCount:i32,largeCount:i32):usize{if(gridRows.length<rowCount)gridRows=new Uint32Array(rowCount+rowCount/4+32);if(gridIds.length<idCount)gridIds=new Uint32Array(idCount+idCount/4+32);if(large.length<largeCount)large=new Uint32Array(largeCount+32);table[15]=<u32>gridRows.dataStart;table[16]=<u32>gridIds.dataStart;table[17]=<u32>large.dataStart;return table.dataStart;}
export function clothCandidates(capacity:i32):usize{if(pairs.length<capacity)pairs=new Uint32Array(capacity+capacity/4+32);return pairs.dataStart;}
function adjacent(i:i32,j:u32):bool{if(i==<i32>j)return true;let lo=excluded[i],hi=excluded[i+1];while(lo<hi){const m=(lo+hi)>>1;if(excluded[m]<j)lo=m+1;else hi=m;}return lo<excluded[i+1]&&excluded[lo]==j;}
function order(i:i32,t:u32):i32{let lo=orderRows[i],hi=orderRows[i+1];while(lo<hi){const m=(lo+hi)>>1;if(orderTriangles[m]<t)lo=m+1;else hi=m;}return lo<orderRows[i+1]&&orderTriangles[lo]==t?orderSide[lo]:0;}
function frame(d:Float64Array,at:i32,src:Float32Array,a:i32,b:i32,c:i32):void{
 for(let k=0;k<3;k++){d[at+k]=src[a+k];d[at+3+k]=src[b+k];d[at+6+k]=src[c+k];d[at+18+k]=<f64>src[b+k]-src[a+k];d[at+21+k]=<f64>src[c+k]-src[a+k];}
 finish(d,at);
}
function finish(d:Float64Array,at:i32):void{const ux=d[at+18],uy=d[at+19],uz=d[at+20],vx=d[at+21],vy=d[at+22],vz=d[at+23],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,len=Math.sqrt(nx*nx+ny*ny+nz*nz),uu=ux*ux+uy*uy+uz*uz,uv=ux*vx+uy*vy+uz*vz,vv=vx*vx+vy*vy+vz*vz;d[at+9]=len>0?nx/len:0;d[at+10]=len>0?ny/len:0;d[at+11]=len>0?nz/len:0;d[at+24]=uu;d[at+25]=uv;d[at+26]=vv;d[at+27]=uu*vv-uv*uv;d[at+28]=len;d[at+29]=nx;d[at+30]=ny;d[at+31]=nz;}
function bary(d:Float64Array,at:i32,x:f64,y:f64,z:f64):bool{const rx=x-d[at],ry=y-d[at+1],rz=z-d[at+2],ru=rx*d[at+18]+ry*d[at+19]+rz*d[at+20],rv=rx*d[at+21]+ry*d[at+22]+rz*d[at+23],den=d[at+27];if(den<1e-20)return false;const v=(d[at+26]*ru-d[at+25]*rv)/den,w=(d[at+24]*rv-d[at+25]*ru)/den,u=1-v-w;weights[0]=u;weights[1]=v;weights[2]=w;return u>=-.0001&&u<=1.0001&&v>=-.0001&&v<=1.0001&&w>=-.0001&&w<=1.0001;}
function prepare(t:i32):void{if(stamp[t]==revision)return;stamp[t]=revision;const at=32*t,q=9*t,a=4*<i32>idx[3*t],b=4*<i32>idx[3*t+1],c=4*<i32>idx[3*t+2];frame(frames,at,p,a,b,c);frame(oldFrames,at,prev,a,b,c);const f=frames,o=oldFrames,ux=o[at+18],uy=o[at+19],uz=o[at+20],vx=o[at+21],vy=o[at+22],vz=o[at+23],du=f[at+18]-ux,dy=f[at+19]-uy,dz=f[at+20]-uz,dv=f[at+21]-vx,ey=f[at+22]-vy,ez=f[at+23]-vz;poly[q]=<f64>p[a]-prev[a];poly[q+1]=<f64>p[a+1]-prev[a+1];poly[q+2]=<f64>p[a+2]-prev[a+2];poly[q+3]=(dy*vz-dz*vy)+(uy*ez-uz*ey);poly[q+4]=(dz*vx-du*vz)+(uz*dv-ux*ez);poly[q+5]=(du*vy-dy*vx)+(ux*ey-uy*dv);poly[q+6]=dy*ez-dz*ey;poly[q+7]=dz*dv-du*ez;poly[q+8]=du*ey-dy*dv;}
function evaluate(c0:f64,c1:f64,c2:f64,c3:f64,t:f64):f64{return ((c3*t+c2)*t+c1)*t+c0;}
function cubic(c0:f64,c1:f64,c2:f64,c3:f64):i32{const h0=c0,h1=c0+c1/3,h2=c0+2*c1/3+c2/3,h3=c0+c1+c2+c3;if((h0>1e-16&&h1>1e-16&&h2>1e-16&&h3>1e-16)||(h0< -1e-16&&h1< -1e-16&&h2< -1e-16&&h3< -1e-16))return 0;
 let nc=2;cuts[0]=0;cuts[1]=1;const a=3*c3,b=2*c2;if(Math.abs(a)>1e-16){const d=b*b-4*a*c1;if(d>=0){const x=(-b-Math.sqrt(d))/(2*a),y=(-b+Math.sqrt(d))/(2*a);if(x>0&&x<1)cuts[nc++]=x;if(y>0&&y<1)cuts[nc++]=y;}}else if(Math.abs(b)>1e-16){const t=-c1/b;if(t>0&&t<1)cuts[nc++]=t;}
 for(let i=1;i<nc;i++){const v=cuts[i];let j=i;while(j>0&&cuts[j-1]>v){cuts[j]=cuts[j-1];j--;}cuts[j]=v;}let nr=0;
 for(let j=0;j+1<nc;j++){let lo=cuts[j],hi=cuts[j+1];const fl=evaluate(c0,c1,c2,c3,lo),fh=evaluate(c0,c1,c2,c3,hi);if(fl*fh>0||Math.abs(fl)+Math.abs(fh)<1e-18)continue;for(let k=0;k<20;k++){const m=(lo+hi)/2;if(evaluate(c0,c1,c2,c3,m)*fl>0)lo=m;else hi=m;}const t=(lo+hi)/2;if(t>1e-6)roots[nr++]=t;}return nr;
}
export function findCubicRoots(c0:f64,c1:f64,c2:f64,c3:f64):i32{return cubic(c0,c1,c2,c3);}
export function rootAt(i:i32):f64{return roots[i];}
function vertex(i:i32,t:i32,self:bool,cloth:bool,hasVelocity:bool):void{
 const a=4*i,j0=<i32>idx[3*t],j1=<i32>idx[3*t+1],j2=<i32>idx[3*t+2],range=Math.max(Math.max(ranges[i],ranges[j0]),Math.max(ranges[j1],ranges[j2]));for(let k=0;k<3;k++)if(boxes[6*t+k]>Math.max(<f64>p[a+k],prev[a+k])+range||boxes[6*t+3+k]<Math.min(<f64>p[a+k],prev[a+k])-range)return;
 const same=owner[i]==owner[j0];if(same?!self:!cloth)return;if(p[a+3]==0&&p[4*j0+3]==0&&p[4*j1+3]==0&&p[4*j2+3]==0)return;if(adjacent(i,j0)||adjacent(i,j1)||adjacent(i,j2))return;
 prepare(t);const f=frames,o=oldFrames,at=32*t,ct=9*t,len=f[at+28];if(len<1e-10)return;const px=<f64>p[a],py=<f64>p[a+1],pz=<f64>p[a+2],ox=<f64>prev[a],oy=<f64>prev[a+1],oz=<f64>prev[a+2],onx=o[at+29],ony=o[at+30],onz=o[at+31],rx=ox-o[at],ry=oy-o[at+1],rz=oz-o[at+2];let side=rx*onx+ry*ony+rz*onz;const reference=order(i,t);if(reference!=0)side=reference;const sign=side>=0?1.:-1.,nx=f[at+9]*sign,ny=f[at+10]*sign,nz=f[at+11]*sign,distance=(px-f[at])*f[at+29]+(py-f[at+1])*f[at+30]+(pz-f[at+2])*f[at+31];let gap=(px-f[at])*nx+(py-f[at+1])*ny+(pz-f[at+2])*nz,hit=bary(f,at,px,py,pz)&&(Math.abs(distance/len)<.0015||(reference!=0&&gap<0&&gap>-.012));
 if(!hit){const dx=(px-ox)-poly[ct],dy=(py-oy)-poly[ct+1],dz=(pz-oz)-poly[ct+2],c0=rx*onx+ry*ony+rz*onz,c1=(dx*onx+dy*ony+dz*onz)+(rx*poly[ct+3]+ry*poly[ct+4]+rz*poly[ct+5]),c2=(dx*poly[ct+3]+dy*poly[ct+4]+dz*poly[ct+5])+(rx*poly[ct+6]+ry*poly[ct+7]+rz*poly[ct+8]),c3=dx*poly[ct+6]+dy*poly[ct+7]+dz*poly[ct+8];const nr=cubic(c0,c1,c2,c3);let crossing=false;
  for(let r=0;r<nr;r++){const time=roots[r];for(let k=0;k<9;k++)rootFrame[k]=o[at+k]+(f[at+k]-o[at+k])*time;for(let k=0;k<3;k++){rootFrame[18+k]=rootFrame[3+k]-rootFrame[k];rootFrame[21+k]=rootFrame[6+k]-rootFrame[k];}finish(rootFrame,0);if(bary(rootFrame,0,ox+(px-ox)*time,oy+(py-oy)*time,oz+(pz-oz)*time)){crossing=true;break;}}
  if(!crossing)return;gap=(px-(weights[0]*f[at]+weights[1]*f[at+3]+weights[2]*f[at+6]))*nx+(py-(weights[0]*f[at+1]+weights[1]*f[at+4]+weights[2]*f[at+7]))*ny+(pz-(weights[0]*f[at+2]+weights[1]*f[at+5]+weights[2]*f[at+8]))*nz;hit=true;
 }
 if(hit&&gap<0&&!same){history[i]=4;history[j0]=4;history[j1]=4;history[j2]=4;}if(!hit||gap>=.0015)return;
 const w0=1.,w1=-weights[0],w2=-weights[1],w3=-weights[2],inv=<f64>p[a+3]+w1*w1*p[4*j0+3]+w2*w2*p[4*j1+3]+w3*w3*p[4*j2+3];if(inv<=0)return;const scale=(.0015-gap)/inv;let rel=0.;if(hasVelocity){rel=(<f64>velocity[a]-weights[0]*velocity[4*j0]-weights[1]*velocity[4*j1]-weights[2]*velocity[4*j2])*nx+(<f64>velocity[a+1]-weights[0]*velocity[4*j0+1]-weights[1]*velocity[4*j1+1]-weights[2]*velocity[4*j2+1])*ny+(<f64>velocity[a+2]-weights[0]*velocity[4*j0+2]-weights[1]*velocity[4*j1+2]-weights[2]*velocity[4*j2+2])*nz;}
 const impact=Math.max(0,-rel)/inv;for(let j=0;j<4;j++){const id=j==0?i:j==1?j0:j==2?j1:j2,w=j==0?w0:j==1?w1:j==2?w2:w3,m=w*p[4*id+3];if(m==0)continue;count[id]++;delta[3*id]+=m*nx*scale;delta[3*id+1]+=m*ny*scale;delta[3*id+2]+=m*nz*scale;if(hasVelocity){impulse[3*id]+=nx*impact*m;impulse[3*id+1]+=ny*impact*m;impulse[3*id+2]+=nz*impact*m;}}stats[0]++;
}
export function clothRun(self:bool,cloth:bool,hasVelocity:bool):usize{delta.fill(0);impulse.fill(0);count.fill(0);stats.fill(0);revision++;
 for(let i=0;i<n;i++)for(let j=rows[i];j<rows[i+1];j++){stats[1]++;vertex(i,<i32>pairs[j],self,cloth,hasVelocity);}
 for(let i=0;i<n;i++)if(count[i]>0){if(p[4*i+3]>0)for(let k=0;k<3;k++)p[4*i+k]=<f32>(<f64>p[4*i+k]+delta[3*i+k]/count[i]);if(hasVelocity)for(let k=0;k<3;k++)velocity[4*i+k]=<f32>(<f64>velocity[4*i+k]+impulse[3*i+k]/count[i]);}return stats.dataStart;
}
export function clothRunGrid(self:bool,cloth:bool,hasVelocity:bool,cell:f64,lx:i32,ly:i32,lz:i32,nx:i32,ny:i32,nz:i32,largeCount:i32):usize{
 delta.fill(0);impulse.fill(0);count.fill(0);stats.fill(0);revision++;
 for(let i=0;i<n;i++){if(mask[i]==0)continue;const a=4*i,r=ranges[i],ax=<i32>Math.floor((Math.min(<f64>p[a],prev[a])-r)/cell),ay=<i32>Math.floor((Math.min(<f64>p[a+1],prev[a+1])-r)/cell),az=<i32>Math.floor((Math.min(<f64>p[a+2],prev[a+2])-r)/cell),bx=<i32>Math.floor((Math.max(<f64>p[a],prev[a])+r)/cell),by=<i32>Math.floor((Math.max(<f64>p[a+1],prev[a+1])+r)/cell),bz=<i32>Math.floor((Math.max(<f64>p[a+2],prev[a+2])+r)/cell);
  if((<f64>bx-ax+1)*(<f64>by-ay+1)*(<f64>bz-az+1)>512){for(let t=0;t<nt;t++){stats[1]++;vertex(i,t,self,cloth,hasVelocity);}continue;}
  queryStamp++;if(queryStamp==0){seen.fill(0);queryStamp=1;}
  for(let j=0;j<largeCount;j++){const t=<i32>large[j];if(seen[t]==queryStamp)continue;seen[t]=queryStamp;stats[1]++;vertex(i,t,self,cloth,hasVelocity);}
  const x0=Math.max(ax,lx),y0=Math.max(ay,ly),z0=Math.max(az,lz),x1=Math.min(bx,lx+nx-1),y1=Math.min(by,ly+ny-1),z1=Math.min(bz,lz+nz-1);
  for(let z=z0;z<=z1;z++)for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const bucket=<i32>(x-lx+nx*(y-ly+ny*(z-lz)));for(let j=gridRows[bucket];j<gridRows[bucket+1];j++){const t=<i32>gridIds[j];if(seen[t]==queryStamp)continue;seen[t]=queryStamp;stats[1]++;vertex(i,t,self,cloth,hasVelocity);}}
 }
 for(let i=0;i<n;i++)if(count[i]>0){if(p[4*i+3]>0)for(let k=0;k<3;k++)p[4*i+k]=<f32>(<f64>p[4*i+k]+delta[3*i+k]/count[i]);if(hasVelocity)for(let k=0;k<3;k++)velocity[4*i+k]=<f32>(<f64>velocity[4*i+k]+impulse[3*i+k]/count[i]);}return stats.dataStart;
}
