import {placeAttachedPanel} from './attachment-placement.js';

                                                                               
                                                                             
export function placeSewnAttachments(positions, entries, seams, unresolved, attached) {
 const neighbours = new Map();
 for (const [a, b] of seams) {
  if (a.slot === b.slot) continue;
  for (const [child, parent] of [[a.slot, b.slot], [b.slot, a.slot]]) {
   if (!neighbours.has(child)) neighbours.set(child, new Set());
   neighbours.get(child).add(parent);
  }
 }
 let count = 0;
 for (let pass = 0; pass < entries.size && unresolved.size; pass++) {
  let changed = false;
  for (const slot of [...unresolved]) {
   const child = entries.get(slot);
   const parents = [...(neighbours.get(slot) || [])]
    .filter(parent => !unresolved.has(parent))
    .map(parent => entries.get(parent))
    .filter(parent => parent?.panel.savedPositions);
   if (!child?.panel.savedPositions || !parents.length) continue;
   const placed = placeAttachedPanel(child.panel, parents, positions);
   if (!placed || placed.length !== child.panel.n ||
       placed.some(point => !point.every(Number.isFinite))) continue;
   for (let vertex = 0; vertex < placed.length; vertex++) {
    for (let axis = 0; axis < 3; axis++) {
     positions[4 * (child.start + vertex) + axis] = placed[vertex][axis];
    }
   }
   attached.push({panel: slot, parents: parents.map(parent => parent.panel.slot), method: 'sewn-saved-3d'});
   unresolved.delete(slot);
   changed = true;
   count++;
  }
  if (!changed) break;
 }
 return count;
}
