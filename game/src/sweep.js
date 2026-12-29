// Pebblehouse sweeping: brush work by mouse or keyboard that leaves
// a frost trail on the ice and, through physics.js, makes the running
// stone carry farther and curl less. The brush only counts near the
// stone, and harder pointer work sweeps harder.
import { SHEET } from './config.js';

export const createSweepState = () => ({
  active: false, amount: 0,
  brushX: SHEET.hogX, brushY: 0,
  lastMouseX: 0, lastMouseY: 0, keyboard: false,
});

export function updateSweep(sweep, input, stone, dt) {
  if (!stone || !stone.inPlay || !stone.moving) {
    sweep.active = false;
    sweep.amount = Math.max(0, sweep.amount - dt * 3);
    return sweep.amount;
  }
  const mouseSweep = input.mouseDown && input.mouseMoved;
  sweep.active = mouseSweep || input.sweepHeld;
  sweep.keyboard = input.sweepHeld && !mouseSweep;
  if (input.sweepHeld) {
    sweep.brushX = stone.x + 0.42;
    sweep.brushY = stone.y + input.sweepSide * 0.18;
  } else if (input.mouseOnIce) {
    sweep.brushX = input.iceX; sweep.brushY = input.iceY;
  } else {
    sweep.brushX = stone.x + 0.38; sweep.brushY = stone.y;
  }
  const nearStone = Math.hypot(sweep.brushX - stone.x, sweep.brushY - stone.y) < 1.15;
  const target = sweep.active && nearStone ? Math.min(1, 0.35 + input.sweepEnergy) : 0;
  const rate = target > sweep.amount ? 6 : 3.2;
  sweep.amount += (target - sweep.amount) * Math.min(1, rate * dt);
  return sweep.amount;
}

export function recordBrushTrail(trail, sweep, stone) {
  if (!stone || !stone.moving || sweep.amount < 0.18) return;
  const last = trail[trail.length - 1];
  if (last && Math.hypot(last.x - sweep.brushX, last.y - sweep.brushY) < 0.06) return;
  trail.push({
    x: sweep.brushX, y: sweep.brushY,
    w: 0.10 + sweep.amount * 0.10, a: 0.28 + sweep.amount * 0.45,
  });
  if (trail.length > 420) trail.shift();
}

export const decaySweepEnergy = (input, dt) => {
  input.sweepEnergy = Math.max(0, input.sweepEnergy - dt * 2.4);
};
