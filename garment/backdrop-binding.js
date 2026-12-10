 
 
export function makeSeatBinding(rig) {
 const nodes = rig?.nodes;
 if (!nodes) return null;
 const counterpart = new Map();
 const slots = new Map(Array.from(rig.ids, (id, index) => [id, index]));
 const names = new Map(nodes.map(joint => [joint.name.toLowerCase(), joint]));
 let leftHip, rightHip;
 for (const [name, left] of names) {
  if (!/^left[_ ]?(thigh|upleg)/.test(name)) continue;
  const right = names.get(name.replace('left', 'right'));
  if (!right || !slots.has(left.id) || !slots.has(right.id)) continue;
  const pair = [slots.get(left.id), slots.get(right.id)];
  for (const bone of pair) counterpart.set(bone, pair);
  if (!leftHip || left.p[1] > leftHip[1]) {leftHip = left.p; rightHip = right.p;}
 }
 if (!leftHip || leftHip[0] === rightHip[0]) return null;
 const span = leftHip[0] - rightHip[0];
 const clamp = t => Math.max(0, Math.min(1, t));
 return function bind(packed, x, y, crotch) {
  if (!Number.isFinite(crotch)) return packed;
  const lateral = clamp((x - rightHip[0]) / span);
  const tube = clamp((crotch - y) / (Math.abs(span) / 2));
  const left = lateral + tube * (Number(lateral >= .5) - lateral);
  const weights = new Map();
  const add = (bone, w) => {if (w > 0) weights.set(bone, (weights.get(bone) || 0) + w);};
  let changed = false;
  for (let slot = 0; slot < 4; slot++) {
   const bone = (packed[0] >>> (8 * slot)) & 255, w = (packed[1] >>> (8 * slot)) & 255;
   if (!w) continue;
   const pair = counterpart.get(bone);
   if (pair) {
    add(pair[0], w * left); add(pair[1], w * (1 - left));
    changed ||= bone === pair[0] ? left < 1 : left > 0;
   } else add(bone, w);
  }
  if (!changed) return packed;
  const sorted = [...weights].sort((a, b) => b[1] - a[1]).slice(0, 4);
  const total = sorted.reduce((sum, entry) => sum + entry[1], 0);
  const out = new Uint32Array(2);
  let cumulative = 0, previous = 0;
  for (const [slot, [bone, weight]] of sorted.entries()) {
   cumulative += weight;
   const rounded = Math.round(255 * cumulative / total);
   out[0] |= bone << (8 * slot); out[1] |= (rounded - previous) << (8 * slot);
   previous = rounded;
  }
  return out;
 };
}
