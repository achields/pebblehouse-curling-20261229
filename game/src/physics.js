// Pebblehouse stone physics: slide, late curl, sweeping and
// granite-on-granite collisions. Sweeping cuts friction so the stone
// carries farther, and cuts curl so the line straightens — the two
// things a real broom does, in the proportions the config sets.
import { ICE, SHEET, STEP } from './config.js';
import { stoneOutOfPlay, stoneShortOfHog } from './sheet.js';

export function launchStone(stone, speed, angle, spin) {
  Object.assign(stone, {
    inPlay: true, moving: true,
    x: SHEET.hogX - 1.15, y: Math.tan(angle) * 1.15,
    vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
    spin, angle: 0,
  });
}

export function stepStoneSlide(stone, sweepAmount, dt) {
  if (!stone.inPlay || !stone.moving) return;
  const speed = Math.hypot(stone.vx, stone.vy);
  if (speed < ICE.stopSpeed) { stone.vx = 0; stone.vy = 0; stone.moving = false; return; }
  const sweep = Math.max(0, Math.min(1, sweepAmount));
  const nx = stone.vx / speed, ny = stone.vy / speed;
  // Friction along the line of travel, eased by sweeping.
  const friction = ICE.friction * (1 - sweep * ICE.sweepFrictionCut);
  stone.vx -= nx * friction * dt;
  stone.vy -= ny * friction * dt;
  // Curl across the line, growing as the stone slows, eased by sweeping.
  const slowBoost = ICE.curlSlowBoost / (speed + 0.35);
  const curl = ICE.curlAccel * stone.spin * (1 - sweep * ICE.sweepCurlCut) * (0.55 + slowBoost * 0.45);
  stone.vx += -ny * curl * dt;
  stone.vy += nx * curl * dt;
  stone.x += stone.vx * dt;
  stone.y += stone.vy * dt;
  stone.angle += stone.spin * dt * 2.4;
  stone.spin *= Math.exp(-ICE.spinDecay * dt);
  if (stoneOutOfPlay(stone)) {
    stone.inPlay = false; stone.moving = false; stone.vx = 0; stone.vy = 0;
  }
}

// Equal-mass elastic collisions with a little tangential friction and
// spin exchange, so take-outs roll the struck stone off line.
export function resolveStoneCollisions(stones) {
  const minDist = SHEET.stoneRadius * 2;
  let hits = 0;
  for (let i = 0; i < stones.length; i += 1) {
    const a = stones[i];
    if (!a.inPlay) continue;
    for (let j = i + 1; j < stones.length; j += 1) {
      const b = stones[j];
      if (!b.inPlay) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 0 || dist >= minDist) continue;
      const nx = dx / dist, ny = dy / dist;
      const overlap = (minDist - dist) / 2;
      a.x -= nx * overlap; a.y -= ny * overlap;
      b.x += nx * overlap; b.y += ny * overlap;
      const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
      const closing = rvx * nx + rvy * ny;
      if (closing >= 0) continue;
      const impulse = (-(1 + ICE.restitution) * closing) / 2;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      const tangent = (rvx * -ny + rvy * nx) * ICE.collisionFriction;
      a.vx += tangent * -ny; a.vy += tangent * nx;
      b.vx -= tangent * -ny; b.vy -= tangent * nx;
      const spinSwap = (a.spin - b.spin) * 0.18;
      a.spin -= spinSwap; b.spin += spinSwap;
      a.moving = true; b.moving = true;
      hits += 1;
    }
  }
  return hits;
}

export function settleOutOfPlay(stones) {
  for (const stone of stones) {
    if (stone.inPlay && (stoneOutOfPlay(stone) || (!stone.moving && stoneShortOfHog(stone)))) {
      stone.inPlay = false; stone.moving = false;
    }
  }
}

export function stepWorld(stones, sweepAmount, dt = STEP) {
  for (const stone of stones) stepStoneSlide(stone, stone.moving ? sweepAmount : 0, dt);
  const hits = resolveStoneCollisions(stones);
  settleOutOfPlay(stones);
  return hits;
}

export const stonesAreResting = (stones) => !stones.some((s) => s.inPlay && s.moving);

/** Fast-forward a shot on a copy of the stones, for the opponent skip. */
export function simulateShot(stones, shot, sweepAmount, maxSeconds = 14) {
  const copy = stones.map((stone) => ({ ...stone }));
  const thrown = copy.find((stone) => stone.id === shot.stoneId);
  if (!thrown) return copy;
  launchStone(thrown, shot.speed, shot.angle, shot.spin);
  for (let i = 0; i < Math.ceil(maxSeconds / STEP); i += 1) {
    stepWorld(copy, sweepAmount, STEP);
    if (stonesAreResting(copy)) break;
  }
  return copy;
}
