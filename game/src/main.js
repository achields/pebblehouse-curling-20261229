// Pebblehouse boot and match loop: fixed-step physics, the player's
// aim and sweep, Indigo's skip, synthesised sound, and the ?shot=
// scenes the dossier screenshots are taken from.
import { STEP, TEAM } from './config.js';
import { createRandom } from './random.js';
import {
  PHASE_AIM, PHASE_END, PHASE_OVER, PHASE_SLIDE, PHASE_TITLE,
  advanceAfterEnd, createMatch, currentStone, startMatch,
  stepMatchSlide, throwCurrentStone, tickBanner,
} from './match.js';
import { createAimState, releaseThrow, updatePlayerAim } from './aim.js';
import { createSweepState, decaySweepEnergy, recordBrushTrail, updateSweep } from './sweep.js';
import { chooseOpponentShot, opponentSweepAmount } from './opponent.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer } from './render.js';
import { hitRect, titleMenu } from './hud.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('rink');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);
const random = createRandom(seed);
const announce = (message) => { status.textContent = message; };

// Screenshot scenes: stage a fixed position, paint twice so fonts and
// the ice texture settle, then flag readiness for the capture script.
function runShot(name) {
  const scene = stageShot(name);
  let painted = 0;
  const paint = () => {
    renderer.draw({ ...scene, muted: false });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  };
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  const audio = createAudio();
  const menu = titleMenu();
  const aim = createAimState();
  const sweep = createSweepState();
  let match = createMatch({ ends: menu.ends, difficulty: menu.difficulty });
  let mouseWasDown = false;
  let opponentShot = null, opponentDelay = 0;
  let accumulator = 0, last = performance.now(), paused = false;

  function freshMatch() {
    match = createMatch({ ends: menu.ends, difficulty: menu.difficulty });
    match.phase = PHASE_TITLE;
    announce('Pebblehouse. Choose a match and throw the first stone.');
  }

  function begin() {
    audio.unlock();
    match = createMatch({ ends: menu.ends, difficulty: menu.difficulty });
    const hammer = random() < 0.5 ? TEAM.AMBER : TEAM.INDIGO;
    startMatch(match, hammer);
    opponentShot = null;
    announce(`End 1. ${hammer === TEAM.AMBER ? 'Amber' : 'Indigo'} has hammer.`);
  }

  function handleMenus() {
    if (!input.takeFlag('clicked')) return;
    audio.unlock();
    if (match.phase === PHASE_TITLE) {
      const hit = (rect) => hitRect(rect, input.clickX, input.clickY);
      if (hit(menu.ends4)) menu.ends = 4;
      else if (hit(menu.ends8)) menu.ends = 8;
      else if (hit(menu.club)) menu.difficulty = 'club';
      else if (hit(menu.skip)) menu.difficulty = 'skip';
      else if (hit(menu.champ)) menu.difficulty = 'championship';
      else if (hit(menu.play)) begin();
    } else if (match.phase === PHASE_OVER) freshMatch();
    else if (match.phase === PHASE_END) advanceAfterEnd(match);
  }

  function handleFlags() {
    if (input.takeFlag('mute')) audio.setMuted(!audio.isMuted());
    if (input.takeFlag('restart')) freshMatch();
    if (input.takeFlag('pause') && match.phase !== PHASE_TITLE && match.phase !== PHASE_OVER) paused = !paused;
    if (input.takeFlag('confirm')) {
      if (match.phase === PHASE_TITLE) begin();
      else if (match.phase === PHASE_END) advanceAfterEnd(match);
      else if (match.phase === PHASE_OVER) freshMatch();
    }
  }

  // The stone just delivered, for sweeping and slide sound.
  function runningStone() {
    const index = match.thrown[match.throwing] - 1;
    const id = match.throwing === TEAM.AMBER ? index : 8 + index;
    return match.stones[id] ?? currentStone(match);
  }

  function stepPlay(dt) {
    tickBanner(match, dt);
    const ice = renderer.canvasToIce(input.mouseX, input.mouseY);
    input.setIcePointer(ice.onIce, ice.x, ice.y);

    if (match.phase === PHASE_AIM && match.throwing === TEAM.AMBER) {
      updatePlayerAim(aim, input, (x, y) => renderer.canvasToIce(x, y));
      const shotNow = releaseThrow(aim, mouseWasDown, input.mouseDown);
      if (shotNow) {
        throwCurrentStone(match, shotNow);
        audio.unlock();
        announce('Stone away. Sweep to hold the line.');
      }
    }
    if (match.phase === PHASE_AIM && match.throwing === TEAM.INDIGO) {
      opponentDelay += dt;
      if (!opponentShot && opponentDelay > 0.55) opponentShot = chooseOpponentShot(match, random);
      if (opponentShot && opponentDelay > 1.15) {
        throwCurrentStone(match, opponentShot);
        announce(`Indigo throws a ${opponentShot.name ?? 'shot'}.`);
        opponentDelay = 0;
      }
    } else if (match.phase === PHASE_AIM) {
      opponentDelay = 0; opponentShot = null;
    }

    if (match.phase === PHASE_SLIDE) {
      const stone = runningStone();
      if (match.throwing === TEAM.AMBER) {
        match.sweepAmount = updateSweep(sweep, input, stone, dt);
      } else {
        match.sweepAmount = opponentSweepAmount(opponentShot, stone);
        sweep.amount = match.sweepAmount;
        if (stone) { sweep.brushX = stone.x + 0.4; sweep.brushY = stone.y; }
      }
      recordBrushTrail(match.trail, sweep, stone);
      decaySweepEnergy(input, dt);
      audio.setSweep(match.sweepAmount);
      audio.setSlide(stone ? Math.hypot(stone.vx, stone.vy) : 0);
    } else {
      audio.setSweep(0); audio.setSlide(0);
    }
  }

  function stepPhysics() {
    if (match.phase !== PHASE_SLIDE) return;
    const hits = stepMatchSlide(match, STEP);
    if (hits > 0) audio.collision(hits);
    if (match.phase !== PHASE_SLIDE) {
      opponentShot = null; opponentDelay = 0;
      if (match.banner.includes('SCORES')) audio.chime();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleMenus();
    handleFlags();
    if (!paused && match.phase !== PHASE_TITLE && match.phase !== PHASE_OVER) {
      stepPlay(dt);
      accumulator += dt;
      while (accumulator >= STEP) { stepPhysics(); accumulator -= STEP; }
    } else {
      tickBanner(match, dt);
      accumulator = 0;
    }
    mouseWasDown = input.mouseDown;
    renderer.draw({ match, aim, sweep, menu, muted: audio.isMuted() });
  }

  announce('Pebblehouse. Choose a match and throw the first stone.');
  requestAnimationFrame(frame);
}

if (shotName) runShot(shotName);
else runGame();
