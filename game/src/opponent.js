// Indigo's skip. It does not guess: every candidate shot — draws,
// guards, take-outs, hit-and-stay, freezes — is simulated on the real
// ice physics, the resulting house is scored, and the best position
// wins. Difficulty is how much error is added to the chosen shot and
// how many candidates get considered.
import { MATCH, SHEET, TEAM, THROW } from './config.js';
import { distToTee, stoneInHouse } from './sheet.js';
import { scoreHouse } from './match.js';
import { simulateShot } from './physics.js';
import { nextStoneForTeam } from './stones.js';

const SKILL = {
  club: { error: 0.085, speedError: 0.16, samples: 10 },
  skip: { error: 0.038, speedError: 0.07, samples: 16 },
  championship: { error: 0.016, speedError: 0.03, samples: 22 },
};
const other = (team) => (team === TEAM.AMBER ? TEAM.INDIGO : TEAM.AMBER);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const living = (stones, team) => stones.filter((s) => s.inPlay && s.team === team);

function closest(stones, team) {
  let best = null, bestDist = Infinity;
  for (const s of living(stones, team)) {
    const d = distToTee(s.x, s.y);
    if (d < bestDist) { bestDist = d; best = s; }
  }
  return best;
}

// Position value from the throwing side's chair: the score as it
// stands, how close each side's best stone sits, guards in front of
// the house, and a nudge for holding hammer late in the end.
function evaluate(stones, team, hammer, stonesLeft) {
  const scored = scoreHouse(stones);
  let value = 0;
  if (scored.team === team) value += 8 + scored.points * 3;
  else if (scored.team !== null) value -= 7 + scored.points * 3;
  const own = closest(stones, team), opp = closest(stones, other(team));
  if (own) value += Math.max(0, 2.4 - distToTee(own.x, own.y));
  if (opp) value -= Math.max(0, 2.1 - distToTee(opp.x, opp.y));
  value += living(stones, team).filter((s) => s.x < SHEET.teeX && !stoneInHouse(s)).length * 0.55;
  if (hammer === team && stonesLeft <= 2) value += 1.2;
  return value;
}

function candidates(match, stone) {
  const spin = THROW.spin;
  const shots = [
    { name: 'draw-tee', speed: 1.50, angle: 0, spin, sweep: 0.2 },
    { name: 'draw-four', speed: 1.47, angle: 0.016, spin, sweep: 0.25 },
    { name: 'draw-four-out', speed: 1.47, angle: -0.016, spin: -spin, sweep: 0.25 },
    { name: 'guard-centre', speed: 1.30, angle: 0, spin: spin * 0.7, sweep: 0.08 },
    { name: 'guard-left', speed: 1.31, angle: -0.028, spin: -spin * 0.6, sweep: 0.06 },
    { name: 'guard-right', speed: 1.31, angle: 0.028, spin: spin * 0.6, sweep: 0.06 },
    { name: 'takeout-firm', speed: 2.48, angle: 0, spin: spin * 0.25, sweep: 0 },
    { name: 'hit-roll', speed: 2.18, angle: 0.012, spin: spin * 0.4, sweep: 0.04 },
  ];
  for (const target of living(match.stones, other(match.throwing))) {
    const angle = Math.atan2(target.y, target.x - (SHEET.hogX - 1.15));
    shots.push({ name: 'takeout', speed: 2.52, angle, spin: spin * 0.2, sweep: 0 });
    shots.push({ name: 'hit-stay', speed: 2.12, angle, spin: spin * 0.35, sweep: 0.04 });
    shots.push({ name: 'freeze', speed: 1.54, angle: angle * 0.7, spin, sweep: 0.22 });
  }
  for (const own of living(match.stones, match.throwing)) {
    if (stoneInHouse(own)) {
      shots.push({ name: 'guard-own', speed: 1.30, angle: Math.atan2(own.y, 4), spin: spin * 0.5, sweep: 0.12 });
    }
  }
  return shots.map((shot) => ({ ...shot, stoneId: stone.id }));
}

export function chooseOpponentShot(match, random) {
  const stone = nextStoneForTeam(match.stones, match.throwing, match.thrown[match.throwing]);
  if (!stone) return { speed: 1.5, angle: 0, spin: THROW.spin, sweep: 0.2, stoneId: -1 };
  const skill = SKILL[match.difficulty] ?? SKILL.skip;
  const stonesLeft = MATCH.stonesPerTeam - match.thrown[match.throwing];
  let best = null, bestValue = -Infinity;
  for (const shot of candidates(match, stone).slice(0, skill.samples + 6)) {
    const value = evaluate(simulateShot(match.stones, shot, shot.sweep), match.throwing, match.hammer, stonesLeft);
    if (value > bestValue) { bestValue = value; best = shot; }
  }
  return {
    speed: clamp(best.speed + random.signed() * skill.speedError, THROW.minSpeed, THROW.maxSpeed),
    angle: best.angle + random.signed() * skill.error * 0.35,
    spin: best.spin, sweep: best.sweep, stoneId: stone.id, name: best.name,
  };
}

/** Sweep draws and freezes while they run; leave heavy take-outs alone. */
export function opponentSweepAmount(shot, stone) {
  if (!shot || !stone || !stone.moving) return 0;
  if (shot.speed > 2.05) return 0.04;
  return stone.x < SHEET.teeX - 1.4 ? shot.sweep : shot.sweep * 0.4;
}
