// Pebblehouse match rules: ends, hammer, turns, the free-guard zone,
// scoring and the win. Physics lives in physics.js; this module only
// decides whose stone it is, when an end is over, and who scored.
import { MATCH, TEAM, TEAM_NAME } from './config.js';
import { distToTee, stoneInFreeGuard, stoneInHouse } from './sheet.js';
import { anyStoneMoving, createStoneSet, nextStoneForTeam, resetStones } from './stones.js';
import { launchStone, stonesAreResting, stepWorld } from './physics.js';

export const PHASE_TITLE = 'title';
export const PHASE_AIM = 'aim';
export const PHASE_SLIDE = 'slide';
export const PHASE_SETTLE = 'settle';
export const PHASE_END = 'end';
export const PHASE_OVER = 'over';

const other = (team) => (team === TEAM.AMBER ? TEAM.INDIGO : TEAM.AMBER);

export function createMatch(options = {}) {
  return {
    endsToPlay: options.ends === 4 ? 4 : 8,
    difficulty: options.difficulty ?? 'skip',
    stones: createStoneSet(),
    phase: PHASE_TITLE, endIndex: 1, extraEnd: false,
    hammer: TEAM.INDIGO, throwing: TEAM.AMBER,
    thrown: [0, 0], score: [0, 0], endScores: [],
    banner: '', bannerTime: 0, lastEndText: '', winner: null,
    sweepAmount: 0, trail: [], snapshot: null, shotClock: 0,
  };
}

export function startMatch(match, hammerTeam) {
  match.endIndex = 1; match.extraEnd = false;
  match.hammer = hammerTeam;
  match.score = [0, 0]; match.endScores = []; match.winner = null;
  beginEnd(match);
}

export function beginEnd(match) {
  resetStones(match.stones);
  match.thrown = [0, 0];
  match.throwing = other(match.hammer); // hammer throws last, so the other side leads
  match.trail = []; match.sweepAmount = 0; match.snapshot = null;
  match.phase = PHASE_AIM;
  match.banner = `END ${match.endIndex}  ·  ${TEAM_NAME[match.hammer].toUpperCase()} HAS HAMMER`;
  match.bannerTime = 2.4;
}

export const stonesThrownThisEnd = (match) => match.thrown[0] + match.thrown[1];

export function currentStone(match) {
  return nextStoneForTeam(match.stones, match.throwing, match.thrown[match.throwing]);
}

export function throwCurrentStone(match, shot) {
  const stone = currentStone(match);
  if (!stone || match.phase !== PHASE_AIM) return null;
  // Snapshot for the free-guard rule: where every stone sat, and
  // whether it was a protected guard, before this delivery.
  match.snapshot = match.stones.map((s) => ({
    id: s.id, inPlay: s.inPlay, x: s.x, y: s.y, team: s.team,
    freeGuard: stoneInFreeGuard(s),
  }));
  launchStone(stone, shot.speed, shot.angle, shot.spin);
  match.thrown[match.throwing] += 1;
  match.phase = PHASE_SLIDE;
  match.sweepAmount = 0; match.shotClock = 0;
  return stone;
}

// Free-guard zone: among the first stones of an end, an opponent
// guard between hog and house may not be removed. If it was, every
// stone goes back and the delivered stone is taken out of play.
function restoreFreeGuard(match) {
  if (!match.snapshot || stonesThrownThisEnd(match) > MATCH.freeGuardStones) return;
  const violated = match.snapshot.some((before) =>
    before.freeGuard && before.team !== match.throwing && !match.stones[before.id].inPlay);
  if (!violated) return;
  for (const before of match.snapshot) {
    const now = match.stones[before.id];
    Object.assign(now, { inPlay: before.inPlay, x: before.x, y: before.y, vx: 0, vy: 0, moving: false });
  }
  const delivered = nextStoneForTeam(match.stones, match.throwing, match.thrown[match.throwing] - 1);
  if (delivered) { delivered.inPlay = false; delivered.moving = false; }
  match.banner = 'FREE GUARD ZONE  ·  STONES REPLACED';
  match.bannerTime = 2.2;
}

export function stepMatchSlide(match, dt) {
  if (match.phase !== PHASE_SLIDE && match.phase !== PHASE_SETTLE) return 0;
  match.shotClock += dt;
  const hits = stepWorld(match.stones, match.sweepAmount, dt);
  if (stonesAreResting(match.stones) || match.shotClock > 16) {
    for (const stone of match.stones) { stone.moving = false; stone.vx = 0; stone.vy = 0; }
    restoreFreeGuard(match);
    finishShot(match);
  }
  return hits;
}

function finishShot(match) {
  match.sweepAmount = 0;
  if (match.thrown[0] >= MATCH.stonesPerTeam && match.thrown[1] >= MATCH.stonesPerTeam) {
    scoreCompletedEnd(match);
    return;
  }
  match.throwing = other(match.throwing);
  match.phase = PHASE_AIM;
}

export function scoreCompletedEnd(match) {
  const result = scoreHouse(match.stones);
  match.endScores.push(result);
  if (result.team !== null) {
    match.score[result.team] += result.points;
    match.hammer = other(result.team); // scored-on side takes hammer
    match.lastEndText = `${TEAM_NAME[result.team]} scores ${result.points}`;
    match.banner = `${TEAM_NAME[result.team].toUpperCase()} SCORES ${result.points}`;
  } else {
    match.lastEndText = 'Blank end';
    match.banner = 'BLANK END  ·  HAMMER STAYS';
  }
  match.bannerTime = 3.2;
  match.phase = PHASE_END;
  const tied = match.score[0] === match.score[1];
  if (match.endIndex >= match.endsToPlay && !match.extraEnd && tied) match.extraEnd = true;
  if (match.endIndex >= match.endsToPlay && !tied) {
    match.winner = match.score[0] > match.score[1] ? TEAM.AMBER : TEAM.INDIGO;
  }
}

export function advanceAfterEnd(match) {
  if (match.phase !== PHASE_END) return;
  if (match.winner !== null) {
    match.phase = PHASE_OVER;
    match.banner = match.winner === TEAM.AMBER ? 'AMBER TAKES THE MATCH' : 'INDIGO TAKES THE RINK';
    match.bannerTime = 99;
    return;
  }
  match.endIndex += 1;
  beginEnd(match);
}

/** Only stones nearer the tee than every opponent stone score. */
export function scoreHouse(stones) {
  const inHouse = stones.filter((s) => s.inPlay && stoneInHouse(s));
  if (!inHouse.length) return { team: null, points: 0 };
  inHouse.sort((a, b) => distToTee(a.x, a.y) - distToTee(b.x, b.y));
  const winner = inHouse[0].team;
  let points = 0;
  for (const stone of inHouse) {
    if (stone.team !== winner) break;
    points += 1;
  }
  return { team: winner, points };
}

export function tickBanner(match, dt) {
  if (match.bannerTime > 0 && match.bannerTime < 90) {
    match.bannerTime -= dt;
    if (match.bannerTime <= 0) match.banner = '';
  }
}

export const matchIsSliding = (match) => match.phase === PHASE_SLIDE || anyStoneMoving(match.stones);
