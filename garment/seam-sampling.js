export const SEAM_SAMPLE_VERSION = 2;

const vertexKey = (slot, id) => slot + ':' + id;
const pairKey = (a, b) => Math.min(a, b) + ':' + Math.max(a, b);

function segmentError(rest, id, a, b) {
  const x = rest[2 * id] - rest[2 * a], y = rest[2 * id + 1] - rest[2 * a + 1];
  const dx = rest[2 * b] - rest[2 * a], dy = rest[2 * b + 1] - rest[2 * a + 1];
  const t = Math.max(0, Math.min(1, (x * dx + y * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - t * dx, y - t * dy);
}

export function sampleSeams(source, spacing = 20) {
  if (!(spacing > 0 && Number.isFinite(spacing))) throw Error('Invalid seam spacing');
  const panels = new Map(source.panels.map(panel => [panel.slot, panel]));
  const relations = new Map(), partners = new Map(), neighbors = new Map();
  for (const seam of source.seams) {
    if (!Array.isArray(seam) || seam.length !== 2 || seam[0].ids.length !== seam[1].ids.length) throw Error('Invalid paired seam');
    const [a, b] = seam, pair = pairKey(a.slot, b.slot);
    for (const side of seam) {
      const panel = panels.get(side.slot);
      if (!panel || side.ids.some(id => !Number.isInteger(id) || id < 0 || id >= panel.n)) throw Error('Invalid seam vertex');
      for (const [i, id] of side.ids.entries()) {
        const key = vertexKey(side.slot, id);
        if (!relations.has(key)) relations.set(key, new Set());
        relations.get(key).add(pair);
        const nkey = pair + '/' + key;
        if (!neighbors.has(nkey)) neighbors.set(nkey, new Set());
        if (i) neighbors.get(nkey).add(side.ids[i - 1]);
        if (i + 1 < side.ids.length) neighbors.get(nkey).add(side.ids[i + 1]);
      }
    }
    for (let i = 0; i < a.ids.length; i++) for (const [left, right] of [[a, b], [b, a]]) {
      const key = vertexKey(left.slot, left.ids[i]);
      if (!partners.has(key)) partners.set(key, new Set());
      partners.get(key).add(vertexKey(right.slot, right.ids[i]));
    }
  }
  const groups = new Map();
  const seams = source.seams.map(seam => {
    const [a, b] = seam, count = a.ids.length, self = a.slot === b.slot;
    const key = pairKey(a.slot, b.slot);
    if (!groups.has(key)) groups.set(key, {pair:key, self, source:0, kept:0, records:0});
    const stats = groups.get(key);
    stats.source += count;
    stats.records++;
    if (count < (self ? 6 : 4)) {stats.kept += count; return seam;}
    const sides = seam.map(side => ({...side, rest:panels.get(side.slot).rest}));
    const mandatory = new Set([0, count - 1]);
    for (const side of sides) {
      const occurrences = new Map();
      side.ids.forEach((id, i) => {
        const vkey = vertexKey(side.slot, id);
        if (relations.get(vkey).size > 1 || partners.get(vkey).size > 1 || neighbors.get(key + '/' + vkey).size > 2) mandatory.add(i);
        if (!occurrences.has(id)) occurrences.set(id, []);
        occurrences.get(id).push(i);
      });
      for (const ids of occurrences.values()) if (ids.length > 1) for (const index of ids) mandatory.add(index);
    }
    if (self) {
      const left = new Set(a.ids), right = new Set(b.ids);
      for (let i = 0; i < count; i++) if (right.has(a.ids[i]) || left.has(b.ids[i])) mandatory.add(i);
    }
    const distances = sides.map(side => {
      const arc = new Float64Array(count);
      for (let i = 1; i < count; i++) arc[i] = arc[i - 1] + Math.hypot(side.rest[2 * side.ids[i]] - side.rest[2 * side.ids[i - 1]], side.rest[2 * side.ids[i] + 1] - side.rest[2 * side.ids[i - 1] + 1]);
      return arc;
    });
    const keep = new Set(mandatory), anchors = [...mandatory].sort((x, y) => x - y);
    const pending = anchors.slice(1).map((end, i) => [anchors[i], end]);
    while (pending.length) {
      const [start, end] = pending.pop();
      if (end - start < 2) continue;
      let split = -1, worst = 0;
      const lengths = distances.map(arc => arc[end] - arc[start]);
      for (let i = start + 1; i < end; i++) {
        const phase = distances.reduce((sum, arc, side) => sum + (lengths[side] ? (arc[i] - arc[start]) / lengths[side] : (i - start) / (end - start)), 0) * .5;
        for (const side of sides) {
          const x = (1 - phase) * side.rest[2 * side.ids[start]] + phase * side.rest[2 * side.ids[end]];
          const y = (1 - phase) * side.rest[2 * side.ids[start] + 1] + phase * side.rest[2 * side.ids[end] + 1];
          const error = Math.hypot(side.rest[2 * side.ids[i]] - x, side.rest[2 * side.ids[i] + 1] - y);
          if (error > worst) {worst = error; split = i;}
        }
      }
      const limit = self ? spacing * .5 : spacing;
      if (worst <= Math.min(.5, spacing * .025) && Math.max(...lengths) <= limit * 1.25) continue;
      if (worst <= Math.min(.5, spacing * .025)) {
        const side = lengths[0] >= lengths[1] ? 0 : 1;
        const midpoint = (distances[side][start] + distances[side][end]) * .5;
        let best = Infinity;
        for (let i = start + 1; i < end; i++) {
          const error = Math.abs(distances[side][i] - midpoint);
          if (error < best) {best = error; split = i;}
        }
      }
      if (split <= start || split >= end) throw Error('Invalid seam subdivision');
      keep.add(split);
      pending.push([start, split], [split, end]);
    }
    const indices = [...keep].sort((x, y) => x - y);
    if (self && indices.length < 3) return (stats.kept += count, seam);
    if (a.ids[0] === a.ids[count - 1] || b.ids[0] === b.ids[count - 1]) {
      if (indices.length < 4) return (stats.kept += count, seam);
    }
    stats.kept += indices.length;
    return seam.map(side => ({...side, ids:indices.map(i => side.ids[i])}));
  });
  const pairs = [...groups.values()];
  return {seams, stats:{version:SEAM_SAMPLE_VERSION, spacing, source:pairs.reduce((n, p) => n + p.source, 0), kept:pairs.reduce((n, p) => n + p.kept, 0), pairs}};
}

function walkRemovedSeamPoints(source, results, visit) {
  const panels = new Map(source.panels.map(panel => [panel.slot, panel]));
  for (const seam of source.seams) {
    const sides = seam.map(side => ({...side, rest:panels.get(side.slot).rest, result:results.get(side.slot)}));
    const count = sides[0].ids.length;
    const arcs = sides.map(side => {
      const arc = new Float64Array(count);
      for (let i = 1; i < count; i++) arc[i] = arc[i - 1] + Math.hypot(side.rest[2 * side.ids[i]] - side.rest[2 * side.ids[i - 1]], side.rest[2 * side.ids[i] + 1] - side.rest[2 * side.ids[i - 1] + 1]);
      return arc;
    });
    let start = 0;
    while (start + 1 < count) {
      if (sides.some(side => side.result.map[side.ids[start]] < 0)) throw Error('Missing seam interval anchor');
      let end = start + 1;
      while (end < count && sides.some(side => side.result.map[side.ids[end]] < 0)) end++;
      if (end === count) throw Error('Missing seam endpoint');
      for (let i = start + 1; i < end; i++) {
        const phase = arcs.reduce((sum, arc) => sum + (arc[end] > arc[start] ? (arc[i] - arc[start]) / (arc[end] - arc[start]) : (i - start) / (end - start)), 0) * .5;
        let error = 0;
        for (const side of sides) {
          const x = (1 - phase) * side.rest[2 * side.ids[start]] + phase * side.rest[2 * side.ids[end]];
          const y = (1 - phase) * side.rest[2 * side.ids[start] + 1] + phase * side.rest[2 * side.ids[end] + 1];
          error = Math.max(error, Math.hypot(side.rest[2 * side.ids[i]] - x, side.rest[2 * side.ids[i] + 1] - y));
        }
        visit(sides, i, start, end, phase, error);
      }
      start = end;
    }
  }
}

export function seamRetentionPromotions(source, results, spacing) {
  const promote = new Map();
  const mark = (slot, id) => {if (!promote.has(slot)) promote.set(slot, new Set()); promote.get(slot).add(id);};
  for (const seam of source.seams) for (let i = 0; i < seam[0].ids.length; i++) {
    const retained = seam.map(side => results.get(side.slot).map[side.ids[i]] >= 0);
    if (retained[0] !== retained[1]) for (const side of seam) mark(side.slot, side.ids[i]);
  }
  if (promote.size) return promote;
  walkRemovedSeamPoints(source, results, (sides, i, start, end, phase, error) => {
    if (error > Math.min(.5, spacing * .025)) for (const side of sides) mark(side.slot, side.ids[i]);
  });
  return promote;
}

export function weldDisplaySeams(source, display) {
  const count = display.ids.length / 3, parent = Uint32Array.from({length:count}, (_, i) => i), starts = new Map();
  let offset = 0;
  for (const panel of source.panels) {starts.set(panel.slot, offset); offset += panel.n;}
  if (offset !== count) throw Error('Display seam layout mismatch');
  const root = id => {while (parent[id] !== id) {parent[id] = parent[parent[id]]; id = parent[id];} return id;};
  for (const [a, b] of source.seams) for (let i = 0; i < a.ids.length; i++) {
    const left = root(starts.get(a.slot) + a.ids[i]), right = root(starts.get(b.slot) + b.ids[i]);
    if (left !== right) parent[Math.max(left, right)] = Math.min(left, right);
  }
  let shared = 0;
  for (let id = 0; id < count; id++) {
    const representative = root(id);
    if (representative === id) continue;
    for (const key of ['ids', 'weights', 'offsets']) if (display[key]) display[key].copyWithin(3 * id, 3 * representative, 3 * representative + 3);
    shared++;
  }
  return shared;
}

export function boundaryProtection(panel, protectedVertices, preserveAll = false) {
  const edges = new Map(), neighbors = Array.from({length:panel.n}, () => new Set());
  for (let i = 0; i < panel.idx.length; i += 3) for (let j = 0; j < 3; j++) {
    const a = panel.idx[i + j], b = panel.idx[i + (j + 1) % 3], key = Math.min(a, b) * panel.n + Math.max(a, b);
    edges.set(key, (edges.get(key) || 0) + 1);
  }
  const boundary = new Uint8Array(panel.n);
  for (const [key, count] of edges) if (count !== 2) {
    const a = Math.floor(key / panel.n), b = key % panel.n;
    boundary[a] = boundary[b] = 1;
    neighbors[a].add(b);
    neighbors[b].add(a);
    if (count !== 1) protectedVertices[a] = protectedVertices[b] = 1;
  }
  for (let id = 0; id < panel.n; id++) if (boundary[id]) {
    const adjacent = [...neighbors[id]];
    if (preserveAll || adjacent.length !== 2 || segmentError(panel.rest, id, ...adjacent) > 1e-4) protectedVertices[id] = 1;
  }
  return boundary;
}
