import convention from '../avatar/makeAvatar/data/dispatch-convention.json' with {type:'json'};

const defaults = new Map(convention.male.dispatches.map(record => {
  const scale = [0, 1, 2].map(axis => Math.hypot(...record.matrix.slice(4 * axis, 4 * axis + 3)));
  return [record.name, {...record, dx:record.dx * scale[0], dz:record.dz * scale[2], height:record.height * scale[1]}];
}));

export function authoredCoordinates(range, profile) {
  const line=(value,domain,interval)=>interval[0]+(interval[1]-interval[0])*(value*1000-domain[0])/(domain[1]-domain[0]);
  const rows=range.wrapRows;
  function wrapTurn(u,v) {
    if(!rows)return line(u,range.uMM,range.turns);
    const height=v*1000;
    const upper=rows.findIndex(row=>row.vMM>height);
    if(upper===0)return line(u,rows[0].uMM,rows[0].turns);
    if(upper<0)return line(u,rows.at(-1).uMM,rows.at(-1).turns);
    const lowerRow=rows[upper-1], upperRow=rows[upper];
    const weight=(height-lowerRow.vMM)/(upperRow.vMM-lowerRow.vMM);
    const mix=(low,high)=>low.map((value,index)=>value+(high[index]-value)*weight);
    return line(u,mix(lowerRow.uMM,upperRow.uMM),mix(lowerRow.turns,upperRow.turns));
  }
  const arc=(u,v=0)=>{
    const travel=-wrapTurn(u,v), full=Math.floor(travel);
    const q=(travel-full)*(profile.arc.length-1), k=Math.min(Math.floor(q),profile.arc.length-2);
    return -(full*profile.L+profile.arc[k]+(q-k)*(profile.arc[k+1]-profile.arc[k]));
  };
  return {arc, level:v=>line(v,range.vMM,range.levels)};
}

 
 
export function dispatchCoverage(panel, target, targetProfile, targetHeight, width, protect, profile, onArc) {
  const source = panel.referenceDispatch ?? defaults.get(target.name);
  if (!source) return null;
  const offset = panel.arrangement.offset;
  if (!(source.dx + 2 * offset > 0 && source.dz + 2 * offset > 0 && source.height > 0)) return null;
  const reference = profile(source, source.dx + 2 * offset, source.dz + 2 * offset);
  const sourceWrap = panel.placementWrapScale || (protect && panel.arrangement.mode === 1
    ? Math.max(1, width / (.98 * reference.L)) : 1);
  const circumference = reference.L * sourceWrap;
  const arcRatio = targetProfile.L / circumference;
  const heightRatio = targetHeight / (source.height * .001);
  const sameAngles = source.policy === 0 && target.policy === 0;
  function transferArc(s) {
    if (!sameAngles) return s * arcRatio;
    const turns = Math.trunc(s / circumference), remainder = s % circumference;
    if (!remainder) return turns * targetProfile.L;
    const {k, t} = onArc(reference, remainder / sourceWrap);
    const along = targetProfile.arc[k] + t * (targetProfile.arc[k + 1] - targetProfile.arc[k]);
    return turns * targetProfile.L + (remainder > 0 ? targetProfile.L - along : -along);
  }
  return {transferArc, circumference, arcRatio, heightRatio, sourceWrap};
}
