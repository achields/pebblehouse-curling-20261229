// Pebblehouse screenshot scenes, reached with ?shot=house|sweep|aim|title.
// Each is a real match state staged mid-end — Amber ahead 5-3 in the
// fourth, hammer with Amber — so the dossier pictures show the game
// as it is actually played: house, both colours, brush trail, board.
import { TEAM, THROW } from './config.js';
import { createMatch, PHASE_AIM, PHASE_SLIDE, PHASE_TITLE } from './match.js';
import { createAimState } from './aim.js';
import { createSweepState } from './sweep.js';
import { titleMenu } from './hud.js';

function place(stone, x, y, angle = 0.3) {
  Object.assign(stone, { inPlay: true, moving: false, x, y, vx: 0, vy: 0, angle });
}

const trailAlong = (points) => points.map(([x, y], i) => ({
  x, y, w: 0.16, a: 0.62 + (i / points.length) * 0.28,
}));

function dressedMatch() {
  const match = createMatch({ ends: 8, difficulty: 'skip' });
  Object.assign(match, {
    endIndex: 4, hammer: TEAM.AMBER, score: [5, 3], thrown: [3, 3],
    endScores: [
      { team: TEAM.AMBER, points: 2 },
      { team: TEAM.INDIGO, points: 1 },
      { team: TEAM.AMBER, points: 1 },
    ],
    lastEndText: 'Amber scores 1',
  });
  return match;
}

export function stageShot(name) {
  const menu = titleMenu(), aim = createAimState(), sweep = createSweepState();
  const match = dressedMatch();
  const scene = (camera) => ({ match, aim, sweep, menu, camera });

  if (name === 'title') {
    match.phase = PHASE_TITLE;
    place(match.stones[0], 0.18, 0.05);
    place(match.stones[8], 0.62, -0.42, 1.1);
    place(match.stones[1], -2.1, 0.2);
    return scene({ x0: -7.6, x1: 2.5, y0: -2.7, y1: 2.7 });
  }

  if (name === 'aim') {
    match.phase = PHASE_AIM; match.throwing = TEAM.AMBER;
    match.banner = 'END 4  ·  AMBER HAS HAMMER'; match.bannerTime = 9;
    Object.assign(aim, { angle: 0.012, power: 0.58, spin: THROW.spin });
    place(match.stones[0], 0.22, -0.08);
    place(match.stones[8], 0.55, 0.38, 0.8);
    place(match.stones[9], -1.85, 0.12, 0.2);
    place(match.stones[1], -2.35, -0.28, 1.4);
    return scene({ x0: -8.0, x1: 2.5, y0: -2.7, y1: 2.7 });
  }

  if (name === 'sweep') {
    match.phase = PHASE_SLIDE; match.throwing = TEAM.AMBER;
    match.banner = 'SWEEP  ·  HOLD THE LINE'; match.bannerTime = 9;
    Object.assign(match.stones[2], {
      inPlay: true, moving: true, x: -3.15, y: 0.18,
      vx: 1.35, vy: -0.04, spin: THROW.spin, angle: 0.8,
    });
    place(match.stones[0], 0.16, 0.04);
    place(match.stones[8], 0.48, -0.46, 1.2);
    place(match.stones[9], -2.05, 0.22);
    place(match.stones[1], 0.92, 0.7, 0.5);
    match.trail = trailAlong([[-6.3, 0.42], [-5.6, 0.38], [-4.9, 0.33], [-4.2, 0.28], [-3.5, 0.22], [-3.15, 0.18]]);
    Object.assign(sweep, { active: true, amount: 0.86, brushX: -2.72, brushY: 0.16 });
    match.sweepAmount = 0.86;
    return scene({ x0: -7.3, x1: 2.45, y0: -2.7, y1: 2.7 });
  }

  // Default: the house close-up, cover shot. Amber counting two, a
  // guard in front, the brush trail still frosted up the centre.
  match.phase = PHASE_AIM; match.throwing = TEAM.INDIGO;
  match.banner = 'AMBER SCORES 2'; match.bannerTime = 9;
  match.thrown = [4, 4];
  place(match.stones[0], 0.08, 0.04, 0.2);
  place(match.stones[1], 0.36, -0.28, 1.0);
  place(match.stones[2], -1.95, 0.18, 0.4);
  place(match.stones[3], 0.78, 0.62, 1.6);
  place(match.stones[8], 0.52, 0.22, 0.7);
  place(match.stones[9], -0.15, 0.95, 1.3);
  place(match.stones[10], -2.25, -0.32, 0.1);
  place(match.stones[11], 1.15, -0.55, 2.0);
  match.trail = trailAlong([[-5.8, -0.15], [-4.8, -0.08], [-3.8, -0.02], [-2.8, 0.04], [-1.8, 0.08], [-0.8, 0.1], [0.05, 0.06]]);
  return scene({ x0: -4.6, x1: 2.28, y0: -2.45, y1: 2.45 });
}
