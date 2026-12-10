 
 
 
 
export const TORSO_MODE = 9;
export const TORSO_RANGE = 30;
 
const stops = [
  [0,  [1,.91,.56], 0], [1/30, [1,.87,.42], .40], [4/30, [1,.65,.20], .70],
  [1/3,[.97,.29,.10], .82], [2/3,[.79,.075,.22], .88], [1,[.45,.055,.42], .90]
];
export const torsoGradient = 'linear-gradient(90deg,'+stops.map(([at,rgb,opacity])=>
  'rgb('+rgb.map(c=>Math.round(255*c)).join(' ')+' / '+opacity+') '+(100*at)+'%').join(',')+')';

export function torsoPaint(percent, range=TORSO_RANGE) {
  if (!Number.isFinite(percent) || percent<=0) return {color:stops[0][1],value:0};
  const t=Math.min(1,percent/Math.max(1,range));
  let j=1;
  while (j<stops.length-1 && t>stops[j][0]) j++;
  const [lo,c0,a0]=stops[j-1], [hi,c1,a1]=stops[j];
  const f=(t-lo)/(hi-lo);
  return {color:[c0[0]+(c1[0]-c0[0])*f,c0[1]+(c1[1]-c0[1])*f,c0[2]+(c1[2]-c0[2])*f],
    value:a0+(a1-a0)*f};
}

export function prepareTorsoStrain(mesh) {
  const n=mesh.r.length/4, included=new Uint8Array(n);
  for (const group of mesh.groups?.length ? mesh.groups : [{start:0,count:n}]) {
    if (group.slot === 'lower') continue;
    const panels = group.materialPanels || [];
    const hasBody = panels.some(panel => /^body/i.test(panel.fitRegion || ''));
    if (!hasBody) {
      included.fill(2, group.start, group.start + group.count);
      for (const panel of panels) {
        if (/^(arm|head|neck|wrist|leg|ankle)/i.test(panel.fitRegion || '')) {
          included.fill(0, group.start + panel.start, group.start + panel.start + panel.count);
        }
      }
    } else {
      for (const panel of panels) {
        if (/^body/i.test(panel.fitRegion || '')) {
          included.fill(1, group.start + panel.start, group.start + panel.start + panel.count);
        }
      }
    }
  }
  const triangles = [];
  const r = mesh.r;
  for (let i=0;i<mesh.idx.length;i+=3) {
    const a=mesh.idx[i], b=mesh.idx[i+1], c=mesh.idx[i+2];
    if (!included[a] || !included[b] || !included[c]) continue;
    const u = 4*a, v = 4*b, w = 4*c;
    let aa = 0, ab = 0, bb = 0;
    for (let k = 0; k < 3; k++) {
      const e = r[v+k]-r[u+k], f = r[w+k]-r[u+k];
      aa += e*e;
      ab += e*f;
      bb += f*f;
    }
    const area=.5*Math.sqrt(Math.max(0,aa*bb-ab*ab));
    if(area>5e-13)triangles.push({a,b,c,area,aa,ab,bb,unlabelled:included[a]===2});
  }
  return {triangles,n,weighted:new Float64Array(n),area:new Float64Array(n),values:new Float32Array(n)};
}

export function evaluateTorsoStrain(field, p, up=[0,1,0], frame=null) {
  const {weighted, area, values} = field;
  weighted.fill(0);
  area.fill(0);
  for (const t of field.triangles) {
    const a=4*t.a, b=4*t.b, c=4*t.c;
    if(t.unlabelled){
      if(!frame)continue;
      const x=(p[a]+p[b]+p[c])/3-frame.origin[0], y=(p[a+1]+p[b+1]+p[c+1])/3-frame.origin[1];
      const z=(p[a+2]+p[b+2]+p[c+2])/3-frame.origin[2];
      const h=x*up[0]+y*up[1]+z*up[2], side=x*frame.right[0]+y*frame.right[1]+z*frame.right[2];
      if(h < -.3*frame.chest || h > 1.35*frame.chest || Math.abs(side)>frame.halfWidth)continue;
    }
    const ex=p[b]-p[a], ey=p[b+1]-p[a+1], ez=p[b+2]-p[a+2];
    const fx=p[c]-p[a], fy=p[c+1]-p[a+1], fz=p[c+2]-p[a+2];
    const h1=ex*up[0]+ey*up[1]+ez*up[2], h2=fx*up[0]+fy*up[1]+fz*up[2];
    const dx=h2*ex-h1*fx, dy=h2*ey-h1*fy, dz=h2*ez-h1*fz;
    const horizontal2=dx*dx+dy*dy+dz*dz;
    const normalUp=(ey*fz-ez*fy)*up[0]+(ez*fx-ex*fz)*up[1]+(ex*fy-ey*fx)*up[2];
     
     
    const normal2=horizontal2+normalUp*normalUp;
    const rest2=h2*h2*t.aa-2*h2*h1*t.ab+h1*h1*t.bb;
    if (!(normal2>0 && horizontal2>1e-8*normal2 && rest2>0)) continue;
    const percent=100*(Math.sqrt(horizontal2/rest2)-1);
    if (!Number.isFinite(percent)) continue;
    const weight=t.area*Math.sqrt(horizontal2/normal2);
    const contribution=weight*percent;
    weighted[t.a]+=contribution; weighted[t.b]+=contribution; weighted[t.c]+=contribution;
    area[t.a]+=weight; area[t.b]+=weight; area[t.c]+=weight;
  }
  for (let i=0; i<values.length; i++) values[i]=area[i]>0 ? weighted[i]/area[i] : NaN;
  return values;
}

export function sampleTorsoStrain(values, index, display) {
  if (!display) return values[index];
  let sum=0, total=0;
  for (let k=3*index; k<3*index+3; k++) {
    const value=values[display.ids[k]], weight=display.weights[k];
    if (!Number.isFinite(value) || !(weight>0)) continue;
    sum+=value*weight;
    total+=weight;
  }
  return total>0 ? sum/total : NaN;
}
