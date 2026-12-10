                                                                           
                                                                                       
import {greenStrainSecant,greenStrainTangentRatio} from '../garment/material-response.js';
import {createNativePCG} from './cpu-native.js';
import {realPCGTopology} from './realpcg-topology.js';
import {createCPUWorkspace,solveCPUBlockPCG} from './cpu-block-pcg.js';
import {REAL_PCG_POLICY as POLICY,realPCGPolicy} from '../engine/numerics/policy.js';
export class CPURealPCG {
 constructor(group,mesh,{topology=null}={}){
  this.group=group;this.integrator=realPCGPolicy(group.simulation).integrator;this.top=topology||realPCGTopology(group,mesh);
  const t=this.top,u=this.u=new Uint32Array(t.data);this.f=new Float32Array(t.data);this.n=t.physical.count;
  this.A={rows:u.subarray(u[0],u[0]+this.n+1),cols:u.subarray(u[6],u[6]+t.blocks),values:new Float64Array(t.blocks*6),stride:6};
  this.workspace=createCPUWorkspace(this.n);
  for(const k of ['base','velocity','oldDelta','oldVel','rhs','initial'])this[k]=new Float64Array(this.n*3);
  this.invMass=new Float64Array(this.n);this.normals=new Float32Array(this.n*4);this.history=false;
  this.materialState=new Float64Array(t.terms);this.termK=new Float64Array(t.terms*6);this.termF=new Float64Array(t.terms*3);this.contact=new Float64Array(this.n*16);this.native=createNativePCG(this);
 }
 assemble(pos,prev,vel,linear,sim){
  const {top:t,u,f,n,base,velocity,invMass,termK,termF,contact}=this,start=this.group.start,h=sim[0],A=this.A.values;
  this.bdf=this.integrator==='bdf2'&&this.history;const bdf=this.bdf,alpha=bdf?2*h/3:h,sigma=bdf?4*h*h/9:h*h;

  for(let i=0;i<n;i++){
   let mass=0,x=0,y=0,z=0,vx=0,vy=0,vz=0,pin=-1,selected=start+t.physical.members[i][0],best=-1,fx=0,fy=0,fz=0,k=0;
   for(const local of t.physical.members[i]){const j=start+local,a=4*j,c=16*j,w=pos[a+3];
    if(w===0)pin=a;else{const m=1/w;mass+=m;x+=m*prev[a];y+=m*prev[a+1];z+=m*prev[a+2];vx+=m*vel[a];vy+=m*vel[a+1];vz+=m*vel[a+2];}
    fx+=linear[c+8];fy+=linear[c+9];fz+=linear[c+10];k+=linear[c+11];if(linear[c+3]>0&&linear[c+11]>best){best=linear[c+11];selected=j;}
   }
   const b=3*i;invMass[i]=pin>=0?0:1/Math.max(mass,1e-20);base[b]=pin>=0?pos[pin]:x/mass;base[b+1]=pin>=0?pos[pin+1]:y/mass;base[b+2]=pin>=0?pos[pin+2]:z/mass;
   velocity[b]=vx/Math.max(mass,1e-20);velocity[b+1]=vy/Math.max(mass,1e-20);velocity[b+2]=vz/Math.max(mass,1e-20);
   contact.set(linear.subarray(16*selected,16*selected+16),16*i);contact[16*i+8]=fx;contact[16*i+9]=fy;contact[16*i+10]=fz;contact[16*i+11]=k;
  }
  termK.fill(0);termF.fill(0);
  for(let i=0;i<t.terms;i++){
   const at=u[3]+20*i,kind=u[at+6],L=f[at+14],area=f[at+15],p0=3*u[at];let x=0,y=0,z=0;
   for(let j=1;j<u[at+7];j++){const p=3*u[at+j],c=f[at+8+j];x+=c*(base[p]-base[p0]);y+=c*(base[p+1]-base[p0+1]);z+=c*(base[p+2]-base[p0+2]);}
   const len=Math.hypot(x,y,z);let k=f[at+16],damp=0,axialRatio=1;
   if(kind<2){if(k>0&&this.materialResponse!=='linear'){const stretch=len/L;axialRatio=greenStrainTangentRatio(stretch);k=greenStrainSecant(k,stretch);this.materialState[i]=k;}k=area*(k>0?k:1/Math.max(sim[kind===1?2:1],1e-12));if(len<L*(1-Math.sqrt(Number.EPSILON))&&f[at+16]===0)continue;}
                                                                     
   if((kind<2||kind===5)&&k>0){let inverseEffectiveMass=0;for(let j=0;j<u[at+7];j++){const weight=f[at+8+j];inverseEffectiveMass+=weight*weight*invMass[u[at+j]];}if(inverseEffectiveMass>0)damp=2*Math.sqrt(axialRatio/(k*inverseEffectiveMass));}
   const m=6*i,b=3*i;
   if(kind===5){
                                                                          
    const q=[x,y,z];let history=[0,0,0];
    if(bdf)for(let j=0;j<u[at+7];j++)for(let c=0;c<3;c++)history[c]+=f[at+8+j]*this.oldDelta[3*u[at+j]+c];
    for(let c=0;c<3;c++)termF[b+c]=-k*q[c]+(bdf?k*damp*history[c]/(2*h):0);
    termK[m]=termK[m+3]=termK[m+5]=k*(1+damp/alpha);continue;
   }
   if(len>1e-8){x/=len;y/=len;z/=len;let extension=len-L;
    if(kind===3){
     const maxClosure=2*h;
     extension=Math.max(-maxClosure,Math.min(maxClosure,extension));
    }
    let force=-k*extension;if(bdf&&damp>0){let qx=0,qy=0,qz=0;for(let j=1;j<u[at+7];j++){const node=3*u[at+j],w=f[at+8+j];qx+=w*(this.oldDelta[node]-this.oldDelta[p0]);qy+=w*(this.oldDelta[node+1]-this.oldDelta[p0+1]);qz+=w*(this.oldDelta[node+2]-this.oldDelta[p0+2]);}force+=k*damp*(qx*x+qy*y+qz*z)/(2*h);}termF[b]=force*x;termF[b+1]=force*y;termF[b+2]=force*z;
    const iso=Math.max(0,kind===3?extension/len:1-L/len),radial=axialRatio-iso+damp/alpha;
    termK[m]=k*(iso+radial*x*x);termK[m+1]=k*radial*x*y;termK[m+2]=k*radial*x*z;termK[m+3]=k*(iso+radial*y*y);termK[m+4]=k*radial*y*z;termK[m+5]=k*(iso+radial*z*z);
   }else if(L===0){termK[m]=termK[m+3]=termK[m+5]=k;}
  }
  A.fill(0);this.rhs.fill(0);this.initial.fill(0);this.normals.fill(0);
  for(let i=0;i<n;i++){
   const begin=this.A.rows[i],end=this.A.rows[i+1],b=3*i,c=16*i,active=invMass[i]>0;
   for(let j=begin;j<end;j++){
    const dst=6*j,col=this.A.cols[j];if(!active){if(col===i)A[dst]=A[dst+3]=A[dst+5]=1;continue;}
    if(j!==begin&&invMass[col]===0)continue;const record=u[1]+2*j,first=u[record],last=first+u[record+1];
    for(let z=first;z<last;z++){const ref=u[2]+2*z,term=u[ref],scale=f[ref+1],at=6*term;A[dst]+=scale*termK[at];A[dst+1]+=scale*termK[at+1];A[dst+2]+=scale*termK[at+2];A[dst+3]+=scale*termK[at+3];A[dst+4]+=scale*termK[at+4];A[dst+5]+=scale*termK[at+5];}
   }
   if(!active)continue;
   const mass=1/invMass[i],diag=6*begin;A[diag]+=mass*(1/sigma);A[diag+3]+=mass*(1/sigma);A[diag+5]+=mass*(1/sigma);
   for(let k=0;k<3;k++){const predictor=this.history?(8/9)*h*velocity[b+k]+this.oldDelta[b+k]/3-(2/9)*h*this.oldVel[b+k]:h*velocity[b+k];this.rhs[b+k]=mass*((bdf?predictor/sigma:velocity[b+k]/h)+(k===1?-9.81:0));this.initial[b+k]=predictor;}
   const at=u[1]+2*begin,first=u[at],endRef=first+u[at+1];
   for(let z=first;z<endRef;z++){const term=3*u[u[2]+2*z],scale=f[u[7]+z];for(let k=0;k<3;k++)this.rhs[b+k]+=scale*termF[term+k];}
   const nx=contact[c],ny=contact[c+1],nz=contact[c+2],mu=contact[c+13],k=contact[c+11],q=1-mu;
   A[diag]+=k*(mu+q*nx*nx);A[diag+1]+=k*q*nx*ny;A[diag+2]+=k*q*nx*nz;A[diag+3]+=k*(mu+q*ny*ny);A[diag+4]+=k*q*ny*nz;A[diag+5]+=k*(mu+q*nz*nz);
   for(let a=0;a<3;a++)this.rhs[b+a]+=contact[c+8+a];
   if(contact[c+3]){this.normals.set(contact.subarray(c,c+4),4*i);const d=this.initial[b]*nx+this.initial[b+1]*ny+this.initial[b+2]*nz,target=(contact[c+4]-base[b])*nx+(contact[c+5]-base[b+1])*ny+(contact[c+6]-base[b+2])*nz;this.initial[b]+=(target-d)*nx;this.initial[b+1]+=(target-d)*ny;this.initial[b+2]+=(target-d)*nz;}
  }
 }
 snapshotMaterialState(){return this.native?this.native.view(23,this.top.terms).slice():this.materialState.slice();}
 restoreMaterialState(state){if(state)(this.native?this.native.view(23,this.top.terms):this.materialState).set(state);}
 solve(pos,prev,vel,linear,sim){
  if(this.lastH!==sim[0])this.history=false;this.lastH=sim[0];
  if(this.native)return this.result=this.native.solve(pos,prev,vel,linear,sim);
  const begin=performance.now();this.assemble(pos,prev,vel,linear,sim);this.pinchHandle?.assemble(this,this.A.values,this.rhs,this.base,this.invMass,sim[0],this.bdf);this.assemblyMs=performance.now()-begin;
  const policy=realPCGPolicy(this.group.simulation,{positionTolerance:this.positionTolerance||0});let totalMass=0;for(const w of this.invMass)if(w>0)totalMass+=1/w;const sigma=this.bdf?4*sim[0]*sim[0]/9:sim[0]*sim[0];const options={workspace:this.workspace,normals:this.normals,maxIterations:policy.maxIterations,relativeTolerance:policy.relativeTolerance,absoluteTolerance:Math.max(POLICY.absoluteTolerance,totalMass*policy.positionTolerance**2/sigma)};this.result=solveCPUBlockPCG(this.A,this.rhs,this.initial,options);
  const commitStart=performance.now();for(let i=0;i<this.n;i++)for(const local of this.top.physical.members[i]){const dst=4*(this.group.start+local),src=3*i;for(let c=0;c<3;c++)pos[dst+c]=this.base[src+c]+(this.invMass[i]>0?this.result.x[src+c]:0);}
                                                                     
  for(let i=0;i<this.n;i++){const c=16*i;if(!this.contact[c+3])continue;const ax=[0,0,0];for(let at=this.A.rows[i];at<this.A.rows[i+1];at++){const a=6*at,j=3*this.A.cols[at],v=this.A.values,x=this.result.x;ax[0]+=v[a]*x[j]+v[a+1]*x[j+1]+v[a+2]*x[j+2];ax[1]+=v[a+1]*x[j]+v[a+3]*x[j+1]+v[a+4]*x[j+2];ax[2]+=v[a+2]*x[j]+v[a+4]*x[j+1]+v[a+5]*x[j+2];}let reaction=0;for(let k=0;k<3;k++)reaction+=this.contact[c+k]*(this.rhs[3*i+k]-ax[k]);if(reaction>0){const j=16*(this.group.start+this.top.physical.members[i][0]);linear[j+3]=0;linear[j+15]=1;}}
  if(this.bdf){this.outputVelocity??=new Float32Array(this.group.count*4);for(let i=0;i<this.n;i++)for(const local of this.top.physical.members[i])for(let k=0;k<3;k++)this.outputVelocity[4*local+k]=this.invMass[i]>0?(1.5*this.result.x[3*i+k]-.5*this.oldDelta[3*i+k])/sim[0]:0;this.result.velocityReady=true;this.result.velocityLocal=this.outputVelocity;}this.oldVel.set(this.velocity);this.oldDelta.set(this.result.x);this.history=true;this.commitMs=performance.now()-commitStart;return this.result;
 }
}
