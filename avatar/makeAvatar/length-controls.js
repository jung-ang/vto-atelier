import {forward, jointAt, poseFittingLimbs} from './anny-pack.js';
import {FAVORITE_FEATURES, applyFavoriteFeatures} from './favorite-features.js';
import {scaleToHeight, v2Scale} from './korean.js';

const keys = ['shoulders', 'armLength', 'neckLength'];
const routes = keys.map(key => FAVORITE_FEATURES.find(feature => feature.key === key).changes);
const tolerance = .02;
const step = .02;
const ticks = 30;
const zero = [0, 0, 0];
const toTick = value => Math.max(-ticks, Math.min(ticks, Math.round(value / step)));
const fromTick = tick => tick / (1 / step);
const difference = (target, values) => target.map((value, index) => value - values[index]);
const largestError = residual => Math.max(...residual.map(Math.abs));

function jointLengths(pack, joints) {
  const distance = (first, second) => {
    const start = jointAt(pack, joints, first);
    const end = jointAt(pack, joints, second);
    return Math.hypot(end[0] - start[0], end[1] - start[1], end[2] - start[2]);
  };
  const arm = side => distance(`upperarm01.${side}`, `lowerarm01.${side}`) + distance(`lowerarm01.${side}`, `wrist.${side}`);
  return [distance('upperarm01.L', 'upperarm01.R'), (arm('L') + arm('R')) / 2, distance('neck01', 'head')];
}

function solveLinear(columns, residual) {
  const rows = residual.map((value, row) => [...columns.map(column => column[row]), value]);
  for (let col = 0; col < rows.length; col++) {
    let pivot = col;
    for (let row = col + 1; row < rows.length; row++) {
      if (Math.abs(rows[row][col]) > Math.abs(rows[pivot][col])) pivot = row;
    }
    if (Math.abs(rows[pivot][col]) < 1e-6) return null;
    [rows[col], rows[pivot]] = [rows[pivot], rows[col]];
    const divisor = rows[col][col];
    for (let entry = col; entry <= rows.length; entry++) rows[col][entry] /= divisor;
    for (let row = 0; row < rows.length; row++) {
      if (row === col) continue;
      const multiplier = rows[row][col];
      for (let entry = col; entry <= rows.length; entry++) rows[row][entry] -= multiplier * rows[col][entry];
    }
  }
  return rows.map(row => row.at(-1));
}

function sameAdjustments(a, b) {
  return Object.keys(a).length === Object.keys(b).length && Object.entries(a).every(([key, value]) => b[key] === value);
}

export function createLengthControls(pack, limbs) {
  const available = new Set(pack.changes);
  let profile;
  let accepted;

  function evaluate(base, degrees, height) {
    const local = {...base.local};
    routes.forEach((changes, index) => changes.forEach(key => {
      local[key] = Math.max(-1, Math.min(1, (local[key] ?? 0) + degrees[index]));
    }));
    const raw = forward(pack, base.phenotypes, local);
    const scale = v2Scale(pack, raw, height);
    return {raw, scale, degrees, values: jointLengths(pack, raw.joints).map(length => length * scale * 100)};
  }

  function derivatives(sample, state, delta) {
    return state.degrees.map((value, index) => {
      const levels = state.degrees.slice();
      levels[index] = value + (value > .8 ? -delta : delta);
      const measured = sample(levels).values;
      return measured.map((length, column) => (length - state.values[column]) / (levels[index] - value));
    });
  }

  function initializeProfile(id, args, height) {
    const sample = levels => evaluate(args, levels, height);
    const baseline = sample(zero);
    profile = {id, height, args, sample, baseline, jacobian: derivatives(sample, baseline, .25), targets: keys.map(() => new Map())};
    accepted = null;
  }

  function targetLength(index, level) {
    const cache = profile.targets[index];
    if (!cache.has(level)) {
      const degrees = zero.slice();
      degrees[index] = level;
      const source = level ? profile.sample(degrees) : profile.baseline;
      cache.set(level, Math.round(source.values[index] * 10) / 10);
    }
    return cache.get(level);
  }

  let requestedLengths = {};

  function fit(adjustments, initial = null) {
    const input = keys.map(key => adjustments[key] ?? 0);
    const target = input.map((value, index) => requestedLengths[keys[index]] ?? targetLength(index, value));
    const shape = {...adjustments};
    for (const key of keys) delete shape[key];
    const base = applyFavoriteFeatures(profile.args, shape, available);
    const sample = levels => evaluate(base, levels, profile.height);
    let state = sample(initial ?? input);

    for (let iteration = 0; iteration < 5; iteration++) {
      const residual = difference(target, state.values);
      const error = largestError(residual);
      if (error <= tolerance) return {...state, target, adjustments};
      const jacobian = iteration < 3 ? profile.jacobian : derivatives(sample, state, .04);
      const correction = solveLinear(jacobian, residual);
      if (!correction) return null;
      const levels = state.degrees.map((value, index) => Math.max(-1, Math.min(1, value + correction[index])));
      const next = sample(levels);
      if (largestError(difference(target, next.values)) < error) state = next;
    }
    return largestError(difference(target, state.values)) <= tolerance ? {...state, target, adjustments} : null;
  }

  function fitToLimit(adjustments, changedFeature) {
    if (!changedFeature) return accepted ?? fit({});
    const currentTick = toTick(accepted?.adjustments[changedFeature] ?? 0);
    const requestedTick = toTick(adjustments[changedFeature] ?? 0);
    const withTick = tick => {
      const result = {...adjustments};
      if (tick) result[changedFeature] = fromTick(tick);
      else delete result[changedFeature];
      return result;
    };
    const start = withTick(currentTick);
    let best = accepted && sameAdjustments(start, accepted.adjustments) ? accepted : fit(start, accepted?.degrees);
    if (!best) return accepted ?? fit({});
    const direction = Math.sign(requestedTick - currentTick);
    let lower = 0;
    let upper = Math.abs(requestedTick - currentTick);
    while (upper - lower > 1) {
      const middle = Math.floor((lower + upper) / 2);
      const candidate = fit(withTick(currentTick + direction * middle), best.degrees);
      if (candidate) {
        best = candidate;
        lower = middle;
      } else upper = middle;
    }
    return best;
  }

  return function adjustLengths(id, args, requested, height, changedFeature, targets = {}) {
    for (const [key, value] of Object.entries(targets)) if (!keys.includes(key) || !Number.isFinite(value) || value <= 0) throw Error('Invalid length target');
    requestedLengths = targets;
    id += JSON.stringify(targets);
    if (profile?.id !== id) initializeProfile(id, args, height);
    const adjustments = Object.fromEntries(Object.entries(requested ?? {}).filter(([, value]) => value !== 0));
    if (!accepted || !sameAdjustments(adjustments, accepted.adjustments)) {
      const initial = accepted?.degrees.map((value, index) => value + (adjustments[keys[index]] ?? 0) - (accepted.adjustments[keys[index]] ?? 0));
      accepted = fit(adjustments, initial) ?? fitToLimit(adjustments, changedFeature);
    }
    if (!accepted) throw Error('No feasible avatar dimensions');
    const body = scaleToHeight(poseFittingLimbs(pack, accepted.raw, limbs), height, accepted.scale);
    const actual = jointLengths(pack, body.joints).map(value => value * 100);
    return {body, lengths: Object.fromEntries(keys.map((key, index) => [key, actual[index]])),
      adjustments: accepted.adjustments, limited: !sameAdjustments(adjustments, accepted.adjustments)};
  };
}
