import {buildClothAtlas} from './cloth-appearance.js';

const clamp=x=>Math.max(0,Math.min(1,x));
const gray=(pixels,i)=>(pixels[i]*.2126+pixels[i+1]*.7152+pixels[i+2]*.0722)/255;
const opacityTexture=m=>m.textures?.find(t=>t.type===99||/(?:^|[_ .-])(?:opacity|alpha)(?:[_ .-]|$)/i.test(t.name));

                                                                              
                                                                               
export function buildCPUClothMaterials(groups,count){
 groups=groups.map(g=>({...g,appearance:g.appearance?{...g.appearance,records:new Map([...g.appearance.records].map(([k,r])=>[k,{...r,decals:[...(r.decals||[]),...(r.zipperDecals||[])]}]))}:g.appearance}));
 const first=buildClothAtlas(groups,count),packed=first.packed;
 const hasBack=packed.panels.some(p=>p.record?.backMaterial);
 const table=new Float32Array(Math.max(1,packed.panels.length)*6*4);
 const layers=[];let transparent=false;
 for(let side=0;side<(hasBack?2:1);side++){
  const sided=groups.map(g=>({...g,appearance:g.appearance?{...g.appearance,records:new Map([...g.appearance.records].map(([slot,r])=>[slot,{...r,material:side?(r.backMaterial||r.material):r.material,decals:side?[]:r.decals}]))}:g.appearance}));
  const albedo=side?buildClothAtlas(sided,count):first;
  const albedoPixels=albedo.canvas.getContext('2d').getImageData(0,0,albedo.size,albedo.size).data;
  for(let i=3;i<albedoPixels.length;i+=4)if(albedoPixels[i]<255){transparent=true;break;}
  const normal=buildClothAtlas(sided,count,8192,4);
  const rough=buildClothAtlas(sided,count,8192,11);
  const needMetal=packed.panels.some(p=>(side?(p.record?.backMaterial||p.record?.material):p.record?.material)?.textures?.some(t=>t.type===12));
  const metal=needMetal?buildClothAtlas(sided,count,8192,12):null;
  const opacityGroups=sided.map(g=>({...g,appearance:g.appearance?{...g.appearance,records:new Map([...g.appearance.records].map(([k,r])=>[k,{...r,material:{...r.material,textures:opacityTexture(r.material)?[{...opacityTexture(r.material),type:99}]:[]}}]))}:g.appearance}));
  const needOpacity=packed.panels.some(p=>opacityTexture((side?p.record?.backMaterial:null)||p.record?.material||{}));
  const opacity=needOpacity?buildClothAtlas(opacityGroups,count,8192,99):null;
  const ctx=rough.canvas.getContext('2d'),finish=ctx.getImageData(0,0,rough.size,rough.size),metalPixels=metal?.canvas.getContext('2d').getImageData(0,0,rough.size,rough.size).data,opacityPixels=opacity?.canvas.getContext('2d').getImageData(0,0,rough.size,rough.size).data;
  for(let index=0;index<packed.panels.length;index++){
   const panel=packed.panels[index],m=(side?panel.record?.backMaterial:null)||panel.record?.material||{},color=m.color||[.72,.72,.72,1];
   const roughMap=m.textures?.find(t=>t.type===11),metalMap=m.textures?.find(t=>t.type===12),alphaMap=opacityTexture(m);
   const available=t=>t&&panel.images?.has(t.name);
   const base=4*(side*3*packed.panels.length+index);
   table.set([...color.slice(0,3),m.opacity??color[3]??1],base);
   table.set([m.surfaceRoughness??m.roughness??.65,m.reflection??m.specular??.075,m.metalness??0,m.alphaCutoff??.5],base+4*packed.panels.length);
   table.set([...(m.specularColor||[1,1,1]),m.opacityMode??0],base+8*packed.panels.length);
   const [x,y]=panel.tile;
   for(let row=y;row<y+packed.tile;row++)for(let col=x;col<x+packed.tile;col++){
    const i=4*(row*rough.size+col);
    let r=m.surfaceRoughness??m.roughness??.65;
    if(available(roughMap)){const value=gray(finish.data,i);r=clamp((roughMap.colorInverted?1-value:value)*(roughMap.intensity??1));}
    const metallic=available(metalMap)?clamp(gray(metalPixels,i)*(metalMap.intensity??1)):(m.metalness??0);
    const alpha=available(alphaMap)?clamp((alphaMap.alphaMode===1?opacityPixels[i+3]/255:gray(opacityPixels,i))*(alphaMap.intensity??1)):1;
    finish.data[i]=Math.round(255*Math.max(.04,r));finish.data[i+1]=Math.round(255*metallic);finish.data[i+2]=Math.round(255*alpha);finish.data[i+3]=255;
    if(alpha*(m.opacity??color[3]??1)<.999)transparent=true;
   }
  }
  ctx.putImageData(finish,0,0);layers.push(albedo.canvas,normal.canvas,rough.canvas);
 }
 if(!hasBack)table.copyWithin(3*packed.panels.length*4,0,3*packed.panels.length*4);
 return {layers,table,width:Math.max(1,packed.panels.length),grid:Math.round(first.size/packed.tile),size:first.size,hasBack,transparent,albedo:first};
}
