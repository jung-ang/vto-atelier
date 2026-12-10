                                                                       
                                                                              
export function applyNormalStrength(rgba,strength=1){
 strength=Number.isFinite(strength)?Math.max(0,strength):1;
 for(let i=0;i<rgba.length;i+=4){
  const x=(rgba[i]-128)/127*strength,y=(rgba[i+1]-128)/127*strength,z=Math.max(.001,rgba[i+2]/255*2-1);
  const length=Math.hypot(x,y,z);
  rgba[i]=Math.round(128+127*x/length);rgba[i+1]=Math.round(128+127*y/length);rgba[i+2]=Math.round(255*(z/length*.5+.5));
 }
 return rgba;
}
