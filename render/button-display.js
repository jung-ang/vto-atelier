import {roomLightingGLSL,roomLightUniforms} from './room-lighting.js';
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>{const l=Math.hypot(...a);return l>1e-12?a.map(x=>x/l):[0,0,0];};

                                                                               
                                                                           
export function createButtonDisplay(gl){
 const compile=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
 const program=gl.createProgram();
 gl.attachShader(program,compile(gl.VERTEX_SHADER,`#version 300 es
 layout(location=0)in vec3 position;layout(location=1)in vec3 normal;layout(location=2)in vec3 base;layout(location=3)in vec3 finish;uniform mat4 matrix;out vec3 N;out vec3 P;out vec3 C;out vec3 M;
 void main(){gl_Position=matrix*vec4(position,1.);gl_Position.z=2.*gl_Position.z-gl_Position.w;N=normal;P=position;C=base;M=finish;}`));
 gl.attachShader(program,compile(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;in vec3 N;in vec3 P;in vec3 C;in vec3 M;uniform vec3 eye;out vec4 color;${roomLightingGLSL}
 void main(){vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);vec3 base=C;vec3 l=useRoomLighting?roomKey:normalize(vec3(-.4,.7,1.));vec3 h=normalize(l+normalize(eye-P));float power=clamp(2./pow(max(M.x,.04),4.)-2.,2.,512.);float highlight=pow(max(dot(n,h),0.),power)*M.y*.3;vec3 diffuse=useRoomLighting?shadeRoomLinear(base,n,roomFillWeight(P.y)):decodeSrgb(base)*(.5+.5*max(n.z,0.));color=vec4(encodeSrgb(diffuse+highlight*mix(vec3(1.),decodeSrgb(base),M.z)),1.);}`));
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 const setRoomLighting=roomLightUniforms(gl,program);
 const vao=gl.createVertexArray(),buffer=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 for(let i=0;i<4;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,48,i*12);}
 let buttons=[],data=new Float32Array(0),lastPositions=null,lastRevision=null;
 function setScene(atlas,indices){
  buttons=[];lastPositions=null;lastRevision=null;
  for(const panel of atlas.packed.panels){
   const record=panel.record;if(!record?.buttons?.length&&!record?.decorations?.length)continue;
   const rest=record.rest;
   const triangles=[];
   for(let i=0;i<indices.length;i+=3){const ids=Array.from(indices.subarray(i,i+3));if(ids.some(id=>id<panel.start||id>=panel.start+panel.count))continue;triangles.push(ids);}
   for(const button of [...(record.buttons||[]),...(record.decorations||[])]){
    let best=null;
    for(const ids of triangles){
     const r=ids.map(id=>[rest[2*(id-panel.start)],rest[2*(id-panel.start)+1]]),u=sub(r[1],r[0]),v=sub(r[2],r[0]),q=sub(button.anchor,r[0]),det=u[0]*v[1]-v[0]*u[1];
     if(Math.abs(det)<1e-10)continue;
     const b=(q[0]*v[1]-v[0]*q[1])/det,c=(u[0]*q[1]-q[0]*u[1])/det,w=[1-b-c,b,c],penalty=w.reduce((s,x)=>s+Math.max(0,-x),0);
     if(!best||penalty<best.penalty)best={ids,r,det,w,penalty};if(penalty<1e-6)break;
    }
    if(best&&best.penalty<.05)buttons.push({...button,...best});
   }
  }
  data=new Float32Array(buttons.reduce((s,b)=>s+b.indices.length*12,0));
 }
 function draw(positions,matrix,lighting,eye=[0,1,3],revision=positions){
  if(!buttons.length)return;let offset=0;
                                                                                        
  const changed=positions!==lastPositions||revision!==lastRevision;
  if(changed)for(const button of buttons){
   const xyz=button.ids.map(id=>Array.from(positions.subarray(4*id,4*id+3))),e1=sub(xyz[1],xyz[0]),e2=sub(xyz[2],xyz[0]),r1=sub(button.r[1],button.r[0]),r2=sub(button.r[2],button.r[0]);
   const du=e1.map((x,k)=>(x*r2[1]-e2[k]*r1[1])/button.det),dv=e1.map((x,k)=>(e2[k]*r1[0]-x*r2[0])/button.det);
   const t=unit(du.map((x,k)=>x*button.edge[0]+dv[k]*button.edge[1])),n=unit(cross(du,dv)).map(x=>x*button.side),b=cross(n,t);
   const center=[0,1,2].map(k=>xyz.reduce((s,v,i)=>s+v[k]*button.w[i],0));
   const vertices=new Float32Array(button.local.length),normals=new Float32Array(button.local.length);
   for(let i=0;i<vertices.length;i+=3)for(let k=0;k<3;k++)vertices[i+k]=center[k]+t[k]*button.local[i]+b[k]*button.local[i+1]+n[k]*button.local[i+2];
   for(let i=0;i<button.indices.length;i+=3){const ids=Array.from(button.indices.subarray(i,i+3)),p=ids.map(id=>Array.from(vertices.subarray(3*id,3*id+3))),normal=cross(sub(p[1],p[0]),sub(p[2],p[0]));for(const id of ids)for(let k=0;k<3;k++)normals[3*id+k]+=normal[k];}
   for(const id of button.indices){data.set(vertices.subarray(3*id,3*id+3),offset);data.set(unit(Array.from(normals.subarray(3*id,3*id+3))),offset+3);data.set(button.material?.color?.slice(0,3)||[.88,.87,.83],offset+6);data.set([button.material?.surfaceRoughness??button.material?.roughness??.65,button.material?.reflection??.1,button.material?.metalness??0],offset+9);offset+=12;}
  }
  gl.useProgram(program);gl.uniform3fv(gl.getUniformLocation(program,'eye'),eye);gl.uniformMatrix4fv(gl.getUniformLocation(program,'matrix'),false,matrix);setRoomLighting(lighting);
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);if(changed){gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);lastPositions=positions;lastRevision=revision;}gl.drawArrays(gl.TRIANGLES,0,data.length/12);
 }
 return {setScene,draw,get count(){return buttons.filter(b=>!b.kind).length;},get decorations(){return buttons.filter(b=>b.kind).length;},dispose(){gl.deleteBuffer(buffer);gl.deleteVertexArray(vao);gl.deleteProgram(program);}};
}
