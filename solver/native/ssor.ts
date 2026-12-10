                                                                             
                                                                            
let rows=new Int32Array(0),cols=new Int32Array(0),mapping=new Int32Array(0);
let values=new Float64Array(0),forward=new Float64Array(0),backward=new Float64Array(0);
let stamps=new Int32Array(0),scratch=new Int32Array(0);
let groups:i32=0,blocks:i32=0;
export function buildSSOR(n:i32,ng:i32,top:usize,eqRows:usize,eqMembers:usize,eqMap:usize):void{
 if(rows.length==0){
  const ro=top+<usize>(4*load<i32>(top)),count=load<i32>(ro+<usize>(4*n));
  rows=new Int32Array(n+1);cols=new Int32Array(count);mapping=new Int32Array(count);values=new Float64Array(6*count);
  forward=new Float64Array(3*n);backward=new Float64Array(3*n);stamps=new Int32Array(n);scratch=new Int32Array(n);
 }
 groups=ng;stamps.fill(0);const ro=top+<usize>(4*load<i32>(top)),co=top+<usize>(4*load<i32>(top+24));let total=0;
 for(let g=0;g<ng;g++){
  rows[g]=total;let count=0;
  const begin=load<i32>(eqRows+<usize>(4*g)),end=load<i32>(eqRows+<usize>(4*(g+1)));
  for(let j=begin;j<end;j++){const i=load<i32>(eqMembers+<usize>(4*j));
   for(let at=load<i32>(ro+<usize>(4*i));at<load<i32>(ro+<usize>(4*(i+1)));at++){
    const col=load<i32>(eqMap+<usize>(4*load<i32>(co+<usize>(4*at))));if(stamps[col]==g+1)continue;stamps[col]=g+1;scratch[count++]=col;
   }
  }
                                                                            
  for(let k=1;k<count;k++){const v=scratch[k];let j=k;while(j>0&&scratch[j-1]>v){scratch[j]=scratch[j-1];j--;}scratch[j]=v;}
  for(let j=0;j<count;j++)cols[total++]=scratch[j];rows[g+1]=total;
  for(let j=begin;j<end;j++){const i=load<i32>(eqMembers+<usize>(4*j));
   for(let at=load<i32>(ro+<usize>(4*i));at<load<i32>(ro+<usize>(4*(i+1)));at++){
    const col=load<i32>(eqMap+<usize>(4*load<i32>(co+<usize>(4*at))));let lo=rows[g],hi=total;while(lo<hi){const mid=(lo+hi)>>1;if(cols[mid]<col)lo=mid+1;else hi=mid;}mapping[at]=lo;
   }
  }
 }
 blocks=total;
}
export function updateSSOR(matrix:usize,nb:i32):void{
 values.fill(0,0,blocks*6);for(let at=0;at<nb;at++){const dest=6*mapping[at],src=matrix+<usize>(48*at);for(let k=0;k<6;k++)values[dest+k]+=load<f64>(src+<usize>(8*k));}
}
export function applySSOR(input:usize,output:usize,simd:bool,eqRows:usize,eqMembers:usize,pinned:usize,inverse:usize):void{
 const stride:usize=simd?16:24;
 for(let i=0;i<groups;i++){
  const b=3*i;if(load<u8>(pinned+<usize>i)!=0){forward[b]=forward[b+1]=forward[b+2]=0;continue;}let X=0.,Y=0.,Z=0.;
  for(let j=load<i32>(eqRows+<usize>(4*i));j<load<i32>(eqRows+<usize>(4*(i+1)));j++){const at=input+stride*<usize>load<i32>(eqMembers+<usize>(4*j));X+=simd?<f64>load<f32>(at):load<f64>(at);Y+=simd?<f64>load<f32>(at+4):load<f64>(at+8);Z+=simd?<f64>load<f32>(at+8):load<f64>(at+16);}
  for(let j=rows[i];j<rows[i+1]&&cols[j]<i;j++){const a=6*j,k=3*cols[j],x=forward[k],y=forward[k+1],z=forward[k+2];X-=values[a]*x+values[a+1]*y+values[a+2]*z;Y-=values[a+1]*x+values[a+3]*y+values[a+4]*z;Z-=values[a+2]*x+values[a+4]*y+values[a+5]*z;}
  const d=inverse+<usize>(48*i);forward[b]=load<f64>(d)*X+load<f64>(d+8)*Y+load<f64>(d+16)*Z;forward[b+1]=load<f64>(d+8)*X+load<f64>(d+24)*Y+load<f64>(d+32)*Z;forward[b+2]=load<f64>(d+16)*X+load<f64>(d+32)*Y+load<f64>(d+40)*Z;
 }
 for(let i=groups-1;i>=0;i--){const b=3*i;if(load<u8>(pinned+<usize>i)!=0){backward[b]=backward[b+1]=backward[b+2]=0;continue;}let X=0.,Y=0.,Z=0.;
  for(let j=rows[i+1]-1;j>=rows[i]&&cols[j]>i;j--){const a=6*j,k=3*cols[j],x=backward[k],y=backward[k+1],z=backward[k+2];X+=values[a]*x+values[a+1]*y+values[a+2]*z;Y+=values[a+1]*x+values[a+3]*y+values[a+4]*z;Z+=values[a+2]*x+values[a+4]*y+values[a+5]*z;}
  const d=inverse+<usize>(48*i);backward[b]=forward[b]-(load<f64>(d)*X+load<f64>(d+8)*Y+load<f64>(d+16)*Z);backward[b+1]=forward[b+1]-(load<f64>(d+8)*X+load<f64>(d+24)*Y+load<f64>(d+32)*Z);backward[b+2]=forward[b+2]-(load<f64>(d+16)*X+load<f64>(d+32)*Y+load<f64>(d+40)*Z);
 }
 for(let i=0;i<groups;i++)for(let j=load<i32>(eqRows+<usize>(4*i));j<load<i32>(eqRows+<usize>(4*(i+1)));j++){const at=output+stride*<usize>load<i32>(eqMembers+<usize>(4*j)),b=3*i;if(simd){store<f32>(at,<f32>backward[b]);store<f32>(at+4,<f32>backward[b+1]);store<f32>(at+8,<f32>backward[b+2]);store<f32>(at+12,0);}else{store<f64>(at,backward[b]);store<f64>(at+8,backward[b+1]);store<f64>(at+16,backward[b+2]);}}
}
