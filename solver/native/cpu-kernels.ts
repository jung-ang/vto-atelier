@external('env','parallel_matvec') declare function parallelMatvec(input:usize,output:usize,values:usize):void;
let parallelEnabled:bool=false;
export function setParallel(on:bool):void{parallelEnabled=on;}
export function serialMatvec(input:usize,output:usize):void{serialSimdMultiply(input,output);}
import {buildSSOR,updateSSOR,applySSOR} from './ssor';
let ssor:bool=false,ssorDirty:bool=true;
export function setPreconditioner(on:bool):void{ssor=on;}
                                                                        
                                                                
export {bodyConfigure,bodyRun,bodyNearest,bodySweep,bodyPose,bodySearchOffset,bodySweepMoving,bodyGridReserve,bodyGridConfig,bodyCandidates,bodyUseCandidates} from './body';
export {clothConfigure,clothCandidates,clothRun,clothGrid,clothRunGrid} from './cloth';
let N:i32=0,NT:i32=0,NB:i32=0,NL:i32=0;
let top:usize=0,usingBDF:bool=false,stepH:f64=0;
let materialResponse:bool=true,materialState=new Float64Array(0);
export function setMaterialResponse(on:bool):void{materialResponse=on;}
let pos=new Float32Array(0),prev=new Float32Array(0),vel=new Float32Array(0);
let linear=new Float64Array(0),oldDelta=new Float64Array(0),oldVel=new Float64Array(0);
let base=new Float64Array(0),velocity=new Float64Array(0),invMass=new Float64Array(0);
let contact=new Float64Array(0),normals=new Float64Array(0),K=new Float64Array(0),F=new Float64Array(0);
let A=new Float64Array(0),rhs=new Float64Array(0),initial=new Float64Array(0);
let x=new Float64Array(0),r=new Float64Array(0),ap=new Float64Array(0),z=new Float64Array(0),p=new Float64Array(0),inverse=new Float64Array(0);
let result=new Float64Array(8),table=new Uint32Array(24);
let NG:i32=0,eqRows=new Uint32Array(0),eqMembers=new Uint32Array(0),eqMap=new Uint32Array(0),eqPinned=new Uint8Array(0);
let simdA=new Float32Array(0),simdInverse=new Float32Array(0),simdNormals=new Float32Array(0);
let sx=new Float32Array(0),sr=new Float32Array(0),sap=new Float32Array(0),sz=new Float32Array(0),sp=new Float32Array(0);
export function allocate(bytes:i32):usize{return heap.alloc(bytes);}
@inline function U(i:i32):i32{return load<i32>(top+<usize>(4*i));}
@inline function T(i:i32):f64{return <f64>load<f32>(top+<usize>(4*i));}
export function configure(n:i32,nt:i32,nb:i32,nl:i32,data:usize):usize{
 N=n;NT=nt;NB=nb;NL=nl;top=data;
 pos=new Float32Array(4*nl);prev=new Float32Array(4*nl);vel=new Float32Array(4*nl);
 linear=new Float64Array(16*nl);oldDelta=new Float64Array(3*n);oldVel=new Float64Array(3*n);
 base=new Float64Array(3*n);velocity=new Float64Array(3*n);invMass=new Float64Array(n);
 contact=new Float64Array(16*n);normals=new Float64Array(4*n);K=new Float64Array(6*nt);F=new Float64Array(3*nt);
 A=new Float64Array(6*nb);rhs=new Float64Array(3*n);initial=new Float64Array(3*n);
 x=new Float64Array(3*n);r=new Float64Array(3*n);ap=new Float64Array(3*n);z=new Float64Array(3*n);p=new Float64Array(3*n);inverse=new Float64Array(6*n);
 NG=n;eqRows=new Uint32Array(n+1);eqMembers=new Uint32Array(n);eqMap=new Uint32Array(n);eqPinned=new Uint8Array(n);for(let i=0;i<n;i++){eqRows[i]=i;eqMembers[i]=i;eqMap[i]=i;}eqRows[n]=n;
 simdA=new Float32Array(12*nb);simdInverse=new Float32Array(12*n);simdNormals=new Float32Array(4*n);sx=new Float32Array(4*n);sr=new Float32Array(4*n);sap=new Float32Array(4*n);sz=new Float32Array(4*n);sp=new Float32Array(4*n);
 {
 table[0]=<u32>pos.dataStart;table[1]=<u32>prev.dataStart;table[2]=<u32>vel.dataStart;table[3]=<u32>linear.dataStart;
 table[4]=<u32>oldDelta.dataStart;table[5]=<u32>oldVel.dataStart;table[6]=<u32>x.dataStart;table[7]=<u32>A.dataStart;
 table[8]=<u32>rhs.dataStart;table[9]=<u32>initial.dataStart;table[10]=<u32>base.dataStart;table[11]=<u32>velocity.dataStart;
 table[12]=<u32>normals.dataStart;table[13]=<u32>invMass.dataStart;table[14]=<u32>K.dataStart;table[15]=<u32>F.dataStart;
 table[16]=<u32>contact.dataStart;table[17]=<u32>inverse.dataStart;table[18]=<u32>result.dataStart;
 materialState=new Float64Array(NT);table[23]=<u32>materialState.dataStart;
 table[19]=<u32>eqRows.dataStart;table[20]=<u32>eqMembers.dataStart;table[21]=<u32>eqMap.dataStart;table[22]=<u32>eqPinned.dataStart;
 }return table.dataStart;
}
export function setEquivalence(count:i32):void{NG=count;ssorDirty=true;}
export function assemble(h:f64,s1:f64,s2:f64,s3:f64,history:bool,bdf:bool):void{usingBDF=bdf;stepH=h;{
 const ro=U(0),bo=U(1),refs=U(2),terms=U(3),cols=U(6),forces=U(7),members=U(9),offsets=U(8);
 const alpha=bdf?2*h/3:h,sigma=bdf?4*h*h/9:h*h;
 for(let i=0;i<N;i++){
  let mass=0.,bx=0.,by=0.,bz=0.,vx=0.,vy=0.,vz=0.,fx=0.,fy=0.,fz=0.,ck=0.,best=-1.,pin:i32=-1,selected=U(members+U(offsets+i));
  for(let j=U(offsets+i);j<U(offsets+i+1);j++){
   const local=U(members+j),a=4*local,c=16*local,w=<f64>unchecked(pos[a+3]);
   if(w==0)pin=a;else{const m=1/w;mass+=m;bx+=m*unchecked(prev[a]);by+=m*unchecked(prev[a+1]);bz+=m*unchecked(prev[a+2]);vx+=m*unchecked(vel[a]);vy+=m*unchecked(vel[a+1]);vz+=m*unchecked(vel[a+2]);}
   fx+=unchecked(linear[c+8]);fy+=unchecked(linear[c+9]);fz+=unchecked(linear[c+10]);ck+=unchecked(linear[c+11]);if(unchecked(linear[c+3])>0&&unchecked(linear[c+11])>best){best=unchecked(linear[c+11]);selected=local;}
  }
  const b=3*i,c=16*i;unchecked(invMass[i]=pin>=0?0:1/Math.max(mass,1e-20));
  unchecked(base[b]=pin>=0?<f64>unchecked(pos[pin]):bx/mass);unchecked(base[b+1]=pin>=0?<f64>unchecked(pos[pin+1]):by/mass);unchecked(base[b+2]=pin>=0?<f64>unchecked(pos[pin+2]):bz/mass);
  unchecked(velocity[b]=vx/Math.max(mass,1e-20));unchecked(velocity[b+1]=vy/Math.max(mass,1e-20));unchecked(velocity[b+2]=vz/Math.max(mass,1e-20));
  for(let k=0;k<16;k++)unchecked(contact[c+k]=unchecked(linear[16*selected+k]));unchecked(contact[c+8]=fx);unchecked(contact[c+9]=fy);unchecked(contact[c+10]=fz);unchecked(contact[c+11]=ck);
 }
 K.fill(0);F.fill(0);
 for(let i=0;i<NT;i++){
  const at=terms+20*i,kind=U(at+6),L=T(at+14),area=T(at+15),p0=3*U(at);let dx=0.,dy=0.,dz=0.;
  for(let j=1;j<U(at+7);j++){const a=3*U(at+j),c=T(at+8+j);dx+=c*(unchecked(base[a])-unchecked(base[p0]));dy+=c*(unchecked(base[a+1])-unchecked(base[p0+1]));dz+=c*(unchecked(base[a+2])-unchecked(base[p0+2]));}
  const len=Math.sqrt(dx*dx+dy*dy+dz*dz);let k=T(at+16),damp=0.,axialRatio=1.;
  if(kind<2){if(k>0&&materialResponse){const stretch=len/L;if(stretch>1){axialRatio=(3*stretch*stretch-1)/(stretch*(stretch+1));k*=stretch*(stretch+1)/2;}materialState[i]=k;}k=area*(k>0?k:1/Math.max(kind==1?s2:s1,1e-12));if(len<L*(1-Math.sqrt(f64.EPSILON))&&T(at+16)==0)continue;}
  if((kind<2||kind==5)&&k>0){let inverseEffectiveMass=0.;for(let j=0;j<U(at+7);j++){const weight=T(at+8+j);inverseEffectiveMass+=weight*weight*unchecked(invMass[U(at+j)]);}if(inverseEffectiveMass>0)damp=2*Math.sqrt(axialRatio/(k*inverseEffectiveMass));}
  const m=6*i,b=3*i;
  if(kind==5){
   let qx=0.,qy=0.,qz=0.;if(bdf)for(let j=0;j<U(at+7);j++){const node=3*U(at+j),w=T(at+8+j);qx+=w*unchecked(oldDelta[node]);qy+=w*unchecked(oldDelta[node+1]);qz+=w*unchecked(oldDelta[node+2]);}
   unchecked(F[b]=-k*dx+(bdf?k*damp*qx/(2*h):0));unchecked(F[b+1]=-k*dy+(bdf?k*damp*qy/(2*h):0));unchecked(F[b+2]=-k*dz+(bdf?k*damp*qz/(2*h):0));
   unchecked(K[m]=k*(1+damp/alpha));unchecked(K[m+3]=k*(1+damp/alpha));unchecked(K[m+5]=k*(1+damp/alpha));continue;
  }
  if(len>1e-8){dx/=len;dy/=len;dz/=len;let extension=len-L;
   if(kind==3){
    const maxClosure=2*h;
    extension=Math.max(-maxClosure,Math.min(maxClosure,extension));
   }
   let force=-k*extension;if(bdf&&damp>0){let qx=0.,qy=0.,qz=0.;for(let j=1;j<U(at+7);j++){const node=3*U(at+j),w=T(at+8+j);qx+=w*(unchecked(oldDelta[node])-unchecked(oldDelta[p0]));qy+=w*(unchecked(oldDelta[node+1])-unchecked(oldDelta[p0+1]));qz+=w*(unchecked(oldDelta[node+2])-unchecked(oldDelta[p0+2]));}force+=k*damp*(qx*dx+qy*dy+qz*dz)/(2*h);}unchecked(F[b]=force*dx);unchecked(F[b+1]=force*dy);unchecked(F[b+2]=force*dz);
   const iso=Math.max(0,kind==3?extension/len:1-L/len),radial=axialRatio-iso+damp/alpha;
   unchecked(K[m]=k*(iso+radial*dx*dx));unchecked(K[m+1]=k*radial*dx*dy);unchecked(K[m+2]=k*radial*dx*dz);unchecked(K[m+3]=k*(iso+radial*dy*dy));unchecked(K[m+4]=k*radial*dy*dz);unchecked(K[m+5]=k*(iso+radial*dz*dz));
  }else if(L==0){unchecked(K[m]=k);unchecked(K[m+3]=k);unchecked(K[m+5]=k);}
 }
 A.fill(0);rhs.fill(0);initial.fill(0);normals.fill(0);
 for(let i=0;i<N;i++){
  const begin=U(ro+i),end=U(ro+i+1),b=3*i,c=16*i,active=unchecked(invMass[i])>0;
  for(let j=begin;j<end;j++){
   const dst=6*j,col=U(cols+j);if(!active){if(col==i){unchecked(A[dst]=1);unchecked(A[dst+3]=1);unchecked(A[dst+5]=1);}continue;}
   if(j!=begin&&invMass[col]==0)continue;const record=bo+2*j,first=U(record),last=first+U(record+1);
   for(let k=first;k<last;k++){const ref=refs+2*k,at=6*U(ref),scale=T(ref+1);for(let q=0;q<6;q++)unchecked(A[dst+q]+=scale*unchecked(K[at+q]));}
  }
  if(!active)continue;const mass=1/unchecked(invMass[i]),diag=6*begin;unchecked(A[diag]+=mass*(1/sigma));unchecked(A[diag+3]+=mass*(1/sigma));unchecked(A[diag+5]+=mass*(1/sigma));
  for(let k=0;k<3;k++){const predictor=history?(8./9)*h*unchecked(velocity[b+k])+unchecked(oldDelta[b+k])/3-(2./9)*h*unchecked(oldVel[b+k]):h*unchecked(velocity[b+k]);unchecked(rhs[b+k]=mass*((bdf?predictor/sigma:unchecked(velocity[b+k])/h)+(k==1?-9.81:0)));unchecked(initial[b+k]=predictor);}
  const at=bo+2*begin,first=U(at),last=first+U(at+1);for(let k=first;k<last;k++){const term=3*U(refs+2*k),scale=T(forces+k);for(let q=0;q<3;q++)unchecked(rhs[b+q]+=scale*unchecked(F[term+q]));}
  const nx=unchecked(contact[c]),ny=unchecked(contact[c+1]),nz=unchecked(contact[c+2]),mu=unchecked(contact[c+13]),stiff=unchecked(contact[c+11]),q=1-mu;
  unchecked(A[diag]+=stiff*(mu+q*nx*nx));unchecked(A[diag+1]+=stiff*q*nx*ny);unchecked(A[diag+2]+=stiff*q*nx*nz);unchecked(A[diag+3]+=stiff*(mu+q*ny*ny));unchecked(A[diag+4]+=stiff*q*ny*nz);unchecked(A[diag+5]+=stiff*(mu+q*nz*nz));
  for(let k=0;k<3;k++)unchecked(rhs[b+k]+=unchecked(contact[c+8+k]));
  if(unchecked(contact[c+3])!=0){for(let k=0;k<4;k++)unchecked(normals[4*i+k]=unchecked(contact[c+k]));const d=unchecked(initial[b])*nx+unchecked(initial[b+1])*ny+unchecked(initial[b+2])*nz,target=(unchecked(contact[c+4])-unchecked(base[b]))*nx+(unchecked(contact[c+5])-unchecked(base[b+1]))*ny+(unchecked(contact[c+6])-unchecked(base[b+2]))*nz;unchecked(initial[b]+=(target-d)*nx);unchecked(initial[b+1]+=(target-d)*ny);unchecked(initial[b+2]+=(target-d)*nz);}
 }
                                                                               
                                                                      
 for(let g=0;g<NG;g++){let selected:i32=-1,best=-Infinity,pinned=false;for(let j=<i32>unchecked(eqRows[g]);j < <i32>unchecked(eqRows[g+1]);j++){const i=<i32>unchecked(eqMembers[j]),c=16*i;if(invMass[i]==0)pinned=true;if(unchecked(contact[c+3])>0&&unchecked(contact[c+11])>best){best=unchecked(contact[c+11]);selected=i;}}unchecked(eqPinned[g]=pinned?1:0);
  for(let j=<i32>unchecked(eqRows[g]);j < <i32>unchecked(eqRows[g+1]);j++){const i=<i32>unchecked(eqMembers[j]);if(selected<0){unchecked(normals[4*i+3]=0);continue;}const c=16*selected,b=3*i,nx=unchecked(contact[c]),ny=unchecked(contact[c+1]),nz=unchecked(contact[c+2]);unchecked(normals[4*i]=nx);unchecked(normals[4*i+1]=ny);unchecked(normals[4*i+2]=nz);unchecked(normals[4*i+3]=1);const d=unchecked(initial[b])*nx+unchecked(initial[b+1])*ny+unchecked(initial[b+2])*nz,target=(unchecked(contact[c+4])-unchecked(base[b]))*nx+(unchecked(contact[c+5])-unchecked(base[b+1]))*ny+(unchecked(contact[c+6])-unchecked(base[b+2]))*nz;unchecked(initial[b]+=(target-d)*nx);unchecked(initial[b+1]+=(target-d)*ny);unchecked(initial[b+2]+=(target-d)*nz);}
 }
}}
function mergeMean(v:Float64Array):void{for(let g=0;g<NG;g++){const start=<i32>eqRows[g],end=<i32>eqRows[g+1];let X=0.,Y=0.,Z=0.;if(eqPinned[g]==0){for(let j=start;j<end;j++){const b=3*<i32>eqMembers[j];X+=v[b];Y+=v[b+1];Z+=v[b+2];}const count=<f64>(end-start);X/=count;Y/=count;Z/=count;}for(let j=start;j<end;j++){const b=3*<i32>eqMembers[j];v[b]=X;v[b+1]=Y;v[b+2]=Z;}}}
function project(v:Float64Array):void{mergeMean(v);for(let i=0;i<N;i++){const a=4*i,b=3*i;if(normals[a+3]==0)continue;const d=v[b]*normals[a]+v[b+1]*normals[a+1]+v[b+2]*normals[a+2];v[b]-=d*normals[a];v[b+1]-=d*normals[a+1];v[b+2]-=d*normals[a+2];}}
function multiply(v:Float64Array,out:Float64Array):void{
 const ro=top+<usize>(4*U(0)),cols=top+<usize>(4*U(6)),values=A.dataStart,vp=v.dataStart,op=out.dataStart;
 for(let i=0;i<N;i++){
  const begin=load<i32>(ro+<usize>(4*i)),end=load<i32>(ro+<usize>(4*(i+1)));let sx=0.,sy=0.,sz=0.;
  for(let k=begin;k<end;k++){
   const a=values+<usize>(48*k),j=vp+<usize>(24*load<i32>(cols+<usize>(4*k))),X=load<f64>(j),Y=load<f64>(j+8),Z=load<f64>(j+16);
   const xx=load<f64>(a),xy=load<f64>(a+8),xz=load<f64>(a+16),yy=load<f64>(a+24),yz=load<f64>(a+32),zz=load<f64>(a+40);
   sx+=xx*X+xy*Y+xz*Z;sy+=xy*X+yy*Y+yz*Z;sz+=xz*X+yz*Y+zz*Z;
  }
  const at=op+<usize>(24*i);store<f64>(at,sx);store<f64>(at+8,sy);store<f64>(at+16,sz);
 }
}
function dot(v:Float64Array,w:Float64Array):f64{let sum=0.;{for(let i=0;i<3*N;i+=3)sum+=v[i]*w[i]+v[i+1]*w[i+1]+v[i+2]*w[i+2];}return sum;}
function apply():void{if(ssor){applySSOR(r.dataStart,z.dataStart,false,eqRows.dataStart,eqMembers.dataStart,eqPinned.dataStart,inverse.dataStart);project(z);return;}for(let g=0;g<NG;g++){let X=0.,Y=0.,Z=0.;for(let j=<i32>eqRows[g];j < <i32>eqRows[g+1];j++){const b=3*<i32>eqMembers[j];X+=r[b];Y+=r[b+1];Z+=r[b+2];}const k=6*g,xx=inverse[k]*X+inverse[k+1]*Y+inverse[k+2]*Z,yy=inverse[k+1]*X+inverse[k+3]*Y+inverse[k+4]*Z,zz=inverse[k+2]*X+inverse[k+4]*Y+inverse[k+5]*Z;for(let j=<i32>eqRows[g];j < <i32>eqRows[g+1];j++){const b=3*<i32>eqMembers[j];z[b]=xx;z[b+1]=yy;z[b+2]=zz;}}project(z);}
function maxCorrection():f64{let largest=0.;for(let i=0;i<3*N;i+=3)largest=Math.max(largest,z[i]*z[i]+z[i+1]*z[i+1]+z[i+2]*z[i+2]);return Math.sqrt(largest);}
function packBlock(input:usize,output:usize):void{
 const xx=<f32>load<f64>(input),xy=<f32>load<f64>(input+8),xz=<f32>load<f64>(input+16),yy=<f32>load<f64>(input+24),yz=<f32>load<f64>(input+32),zz=<f32>load<f64>(input+40);
 store<f32>(output,xx);store<f32>(output+4,xy);store<f32>(output+8,xz);store<f32>(output+12,0);
 store<f32>(output+16,xy);store<f32>(output+20,yy);store<f32>(output+24,yz);store<f32>(output+28,0);
 store<f32>(output+32,xz);store<f32>(output+36,yz);store<f32>(output+40,zz);store<f32>(output+44,0);
}
function simdMultiply(input:usize,output:usize):void{if(parallelEnabled){parallelMatvec(input,output,simdA.dataStart);return;}serialSimdMultiply(input,output);}
function serialSimdMultiply(input:usize,output:usize):void{
 const ro=top+<usize>(4*U(0)),cols=top+<usize>(4*U(6)),values=simdA.dataStart;
 for(let i=0;i<N;i++){let sum=f32x4.splat(0);for(let at=load<i32>(ro+<usize>(4*i));at<load<i32>(ro+<usize>(4*(i+1)));at++){
  const a=values+<usize>(48*at),v=v128.load(input+<usize>(16*load<i32>(cols+<usize>(4*at))));
  const part=f32x4.add(f32x4.add(f32x4.mul(v128.load(a),f32x4.splat(f32x4.extract_lane(v,0))),f32x4.mul(v128.load(a+16),f32x4.splat(f32x4.extract_lane(v,1)))),f32x4.mul(v128.load(a+32),f32x4.splat(f32x4.extract_lane(v,2))));sum=f32x4.add(sum,part);
 }v128.store(output+<usize>(16*i),sum);}
}
function simdMerge(ptr:usize):void{
 const rows=eqRows.dataStart,members=eqMembers.dataStart,pinned=eqPinned.dataStart;
 for(let g=0;g<NG;g++){const begin=load<i32>(rows+<usize>(4*g)),end=load<i32>(rows+<usize>(4*(g+1)));if(end==begin+1&&load<u8>(pinned+<usize>g)==0)continue;let sum=f32x4.splat(0);if(load<u8>(pinned+<usize>g)==0){for(let j=begin;j<end;j++)sum=f32x4.add(sum,v128.load(ptr+<usize>(16*load<i32>(members+<usize>(4*j)))));sum=f32x4.div(sum,f32x4.splat(<f32>(end-begin)));}for(let j=begin;j<end;j++)v128.store(ptr+<usize>(16*load<i32>(members+<usize>(4*j))),sum);}
}
function simdProject(ptr:usize):void{
 simdMerge(ptr);const nn=simdNormals.dataStart,flags=normals.dataStart;for(let i=0;i<N;i++){if(load<f64>(flags+<usize>(32*i+24))==0)continue;const at=ptr+<usize>(16*i),v=v128.load(at),n=v128.load(nn+<usize>(16*i)),prod=f32x4.mul(v,n),d=f32x4.extract_lane(prod,0)+f32x4.extract_lane(prod,1)+f32x4.extract_lane(prod,2);v128.store(at,f32x4.sub(v,f32x4.mul(n,f32x4.splat(d))));}
}
function simdDot(a:usize,b:usize):f64{let sum=0.;for(let i=0;i<N;i++){const prod=f32x4.mul(v128.load(a+<usize>(16*i)),v128.load(b+<usize>(16*i)));sum+=<f64>f32x4.extract_lane(prod,0)+<f64>f32x4.extract_lane(prod,1)+<f64>f32x4.extract_lane(prod,2);}return sum;}
function simdApply():void{if(ssor){applySSOR(sr.dataStart,sz.dataStart,true,eqRows.dataStart,eqMembers.dataStart,eqPinned.dataStart,inverse.dataStart);simdProject(sz.dataStart);return;}
 const rows=eqRows.dataStart,members=eqMembers.dataStart,rr=sr.dataStart,zz=sz.dataStart,inv=simdInverse.dataStart;
 for(let g=0;g<NG;g++){const begin=load<i32>(rows+<usize>(4*g)),end=load<i32>(rows+<usize>(4*(g+1)));let sum=f32x4.splat(0);for(let j=begin;j<end;j++)sum=f32x4.add(sum,v128.load(rr+<usize>(16*load<i32>(members+<usize>(4*j)))));const a=inv+<usize>(48*g),out=f32x4.add(f32x4.add(f32x4.mul(v128.load(a),f32x4.splat(f32x4.extract_lane(sum,0))),f32x4.mul(v128.load(a+16),f32x4.splat(f32x4.extract_lane(sum,1)))),f32x4.mul(v128.load(a+32),f32x4.splat(f32x4.extract_lane(sum,2))));for(let j=begin;j<end;j++)v128.store(zz+<usize>(16*load<i32>(members+<usize>(4*j))),out);}
 simdProject(zz);
}
function simdCorrection():f64{let largest=0.;const ptr=sz.dataStart;for(let i=0;i<N;i++){const v=v128.load(ptr+<usize>(16*i)),sq=f32x4.mul(v,v);largest=Math.max(largest,<f64>f32x4.extract_lane(sq,0)+<f64>f32x4.extract_lane(sq,1)+<f64>f32x4.extract_lane(sq,2));}return Math.sqrt(largest);}
export function solveSIMD(maxIterations:i32,relative:f64,absolute:f64,correctionTolerance:f64):usize{
 if(correctionTolerance<=0)return solve(maxIterations,relative,absolute,correctionTolerance);
 factor();for(let i=0;i<NB;i++)packBlock(A.dataStart+<usize>(48*i),simdA.dataStart+<usize>(48*i));for(let i=0;i<NG;i++)packBlock(inverse.dataStart+<usize>(48*i),simdInverse.dataStart+<usize>(48*i));
 const xx=sx.dataStart,rr=sr.dataStart,aa=sap.dataStart,zz=sz.dataStart,pp=sp.dataStart;
 for(let i=0;i<N;i++){for(let k=0;k<3;k++){sx[4*i+k]=<f32>initial[3*i+k];simdNormals[4*i+k]=<f32>normals[4*i+k];}sx[4*i+3]=0;simdNormals[4*i+3]=0;}
 simdMerge(xx);simdMultiply(xx,aa);for(let i=0;i<N;i++){for(let k=0;k<3;k++)sr[4*i+k]=<f32>rhs[3*i+k]-sap[4*i+k];sr[4*i+3]=0;}simdProject(rr);simdApply();let rho=simdDot(zz,rr),first=rho,threshold=Math.max(absolute,rho*relative);memory.copy(pp,zz,<usize>(16*N));let count=0,status=0;
 while(count<maxIterations&&(rho>threshold||simdCorrection()>correctionTolerance)){
  simdMultiply(pp,aa);simdProject(aa);const den=simdDot(aa,pp);if(!(den>0)||!isFinite(den)){status=2;break;}const alpha=f32x4.splat(<f32>(rho/den));for(let i=0;i<N;i++){const at=<usize>(16*i);v128.store(xx+at,f32x4.add(v128.load(xx+at),f32x4.mul(alpha,v128.load(pp+at))));v128.store(rr+at,f32x4.sub(v128.load(rr+at),f32x4.mul(alpha,v128.load(aa+at))));}simdProject(rr);simdApply();const next=simdDot(zz,rr);if(!isFinite(next)||next<0){status=2;break;}const beta=f32x4.splat(<f32>(next/rho));for(let i=0;i<N;i++){const at=<usize>(16*i);v128.store(pp+at,f32x4.add(v128.load(zz+at),f32x4.mul(beta,v128.load(pp+at))));}simdProject(pp);rho=next;count++;
 }
 const correction=simdCorrection();if(rho<=threshold&&correction<=correctionTolerance)status=1;for(let i=0;i<N;i++)for(let k=0;k<3;k++)x[3*i+k]=sx[4*i+k];result[0]=rho;result[1]=first;result[2]=threshold;result[3]=count;result[4]=status;result[5]=correction;result[6]=1;return result.dataStart;
}
function factor():void{if(ssor){if(ssorDirty){buildSSOR(N,NG,top,eqRows.dataStart,eqMembers.dataStart,eqMap.dataStart);ssorDirty=false;}updateSSOR(A.dataStart,NB);} const ro=U(0),cols=U(6);for(let g=0;g<NG;g++){let a=0.,b=0.,c=0.,d=0.,e=0.,f=0.;for(let j=<i32>eqRows[g];j < <i32>eqRows[g+1];j++){const row=<i32>eqMembers[j];for(let at=U(ro+row);at<U(ro+row+1);at++){if(eqMap[U(cols+at)]!=<u32>g)continue;const k=6*at;a+=A[k];b+=A[k+1];c+=A[k+2];d+=A[k+3];e+=A[k+4];f+=A[k+5];}}const det=a*(d*f-e*e)-b*(b*f-c*e)+c*(b*e-c*d),j=6*g;if(!(a>0&&a*d-b*b>0&&det>0))unreachable();inverse[j]=(d*f-e*e)/det;inverse[j+1]=(c*e-b*f)/det;inverse[j+2]=(b*e-c*d)/det;inverse[j+3]=(a*f-c*c)/det;inverse[j+4]=(b*c-a*e)/det;inverse[j+5]=(a*d-b*b)/det;}
}
export function solve(maxIterations:i32,relative:f64,absolute:f64,correctionTolerance:f64):usize{{
 factor();
 x.set(initial);mergeMean(x);multiply(x,ap);for(let i=0;i<3*N;i++)r[i]=rhs[i]-ap[i];project(r);apply();let rho=dot(z,r),first=rho,threshold=Math.max(absolute,rho*relative);p.set(z);let count=0,status=0;
 if(!isFinite(rho)||rho<0)unreachable();while(count<maxIterations&&(rho>threshold||(correctionTolerance>0&&maxCorrection()>correctionTolerance))){multiply(p,ap);project(ap);const den=dot(ap,p);if(!(den>0)||!isFinite(den)){status=2;break;}const alpha=rho/den;for(let i=0;i<3*N;i++){x[i]+=alpha*p[i];r[i]-=alpha*ap[i];}project(r);apply();const next=dot(z,r);if(!isFinite(next)||next<0)unreachable();const beta=next/rho;for(let i=0;i<3*N;i++)p[i]=z[i]+beta*p[i];project(p);rho=next;count++;}const correction=maxCorrection();if(rho<=threshold&&(correctionTolerance<=0||correction<=correctionTolerance))status=1;
 result[0]=rho;result[1]=first;result[2]=threshold;result[3]=count;result[4]=status;result[5]=correction;return result.dataStart;
}}
export function commit():void{{
 const members=U(9),offsets=U(8),ro=U(0),cols=U(6);for(let i=0;i<N;i++)for(let j=U(offsets+i);j<U(offsets+i+1);j++){const dst=4*U(members+j),src=3*i;for(let k=0;k<3;k++){pos[dst+k]=<f32>(base[src+k]+(invMass[i]>0?x[src+k]:0));vel[dst+k]=invMass[i]>0?<f32>(usingBDF?(1.5*x[src+k]-.5*oldDelta[src+k])/stepH:x[src+k]/stepH):0;}}
 for(let i=0;i<N;i++){const c=16*i;if(contact[c+3]==0)continue;let ax=0.,ay=0.,az=0.;for(let k=U(ro+i);k<U(ro+i+1);k++){const a=6*k,j=3*U(cols+k);ax+=A[a]*x[j]+A[a+1]*x[j+1]+A[a+2]*x[j+2];ay+=A[a+1]*x[j]+A[a+3]*x[j+1]+A[a+4]*x[j+2];az+=A[a+2]*x[j]+A[a+4]*x[j+1]+A[a+5]*x[j+2];}const b=3*i,reaction=contact[c]*(rhs[b]-ax)+contact[c+1]*(rhs[b+1]-ay)+contact[c+2]*(rhs[b+2]-az);if(reaction>0){const j=16*U(members+U(offsets+i));linear[j+3]=0;linear[j+15]=1;}}
 oldVel.set(velocity);oldDelta.set(x);
}}
