const quietSeconds = .2;
const minimumQuietFrames = 6;
const rmsSpeedLimit = .06;
const localSpeedLimit = .12;
const movingFractionLimit = .04;

function isQuietFrame(positions, previous, groups, duration) {
  const rmsDistanceSquared = (rmsSpeedLimit * duration) ** 2;
  const localDistanceSquared = (localSpeedLimit * duration) ** 2;
  let hasActiveCloth = false;
  for (const {start, count, frozen, kinematic} of groups) {
    if (frozen || kinematic) continue;
    let active = 0;
    let moving = 0;
    let distanceSquared = 0;
    for (let index = start * 4; index < (start + count) * 4; index += 4) {
      if (!(positions[index + 3] > 0)) continue;
      const dx = positions[index] - previous[index];
      const dy = positions[index + 1] - previous[index + 1];
      const dz = positions[index + 2] - previous[index + 2];
      const deltaSquared = dx * dx + dy * dy + dz * dz;
      if (!Number.isFinite(deltaSquared)) return false;
      active++;
      distanceSquared += deltaSquared;
      if (deltaSquared > localDistanceSquared) moving++;
    }
    if (!active) continue;
    hasActiveCloth = true;
    if (distanceSquared > active * rmsDistanceSquared || moving > Math.max(1, active * movingFractionLimit)) return false;
  }
  return hasActiveCloth;
}

export function createFitSettlement() {
  let previous = null;
  let lastAccepted = 0;
  let lastPhysicalTime = 0;
  let stableSeconds = 0;
  let stableFrames = 0;

  function reset() {
    previous = null;
    lastAccepted = 0;
    lastPhysicalTime = 0;
    stableSeconds = 0;
    stableFrames = 0;
  }

  function observe(positions, groups, time) {
    const {accepted, physicalTime, frameTime, metrics} = time ?? {};
    const stretch = metrics?.rawMaxRatio ?? metrics?.maxRatio ?? 0;
    const penetration = metrics?.penetration ?? 0;
    if (!positions?.length || !groups?.length || !Number.isInteger(accepted) || accepted < 1 ||
        !Number.isFinite(physicalTime) || physicalTime <= 0 || !Number.isFinite(frameTime) || frameTime <= 0 ||
        !Number.isFinite(metrics?.speed) || !Number.isFinite(metrics?.displacement) || metrics.bad ||
        metrics.bodyAudit === false || !Number.isFinite(penetration) || penetration > .05 ||
        !Number.isFinite(stretch) || stretch > 20) {
      reset();
      return false;
    }
    if (previous === positions || accepted === lastAccepted) return false;
    const duration = physicalTime - lastPhysicalTime;
    const consecutive = previous?.length === positions.length && accepted === lastAccepted + 1 && Math.abs(duration - frameTime) < 1e-6;
    if (consecutive && isQuietFrame(positions, previous, groups, duration)) {
      stableSeconds += duration;
      stableFrames++;
    } else {
      stableSeconds = 0;
      stableFrames = 0;
    }
    previous = positions;
    lastAccepted = accepted;
    lastPhysicalTime = physicalTime;
    return stableFrames >= minimumQuietFrames && stableSeconds >= quietSeconds - 1e-6;
  }

  return {observe, reset};
}
