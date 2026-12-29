// Pebblehouse delivery: the mouse sets the line, dragging back from
// the hog sets the weight, Q/E choose the turn, and releasing the
// mouse lets the stone go. Power maps to speed in two stretches so
// the draw weights a skip lives on get the finer half of the pull.
import { SHEET, THROW } from './config.js';
import { clampAimAngle } from './sheet.js';

export const createAimState = () => ({
  angle: 0, power: 0.55, charging: false, spin: THROW.spin, preview: [],
});

export function updatePlayerAim(aim, input, canvasToIce) {
  const ice = canvasToIce(input.mouseX, input.mouseY);
  const originX = SHEET.hogX - 1.15;
  aim.angle = clampAimAngle(Math.atan2(ice.y, ice.x - originX));
  aim.spin = input.curl * THROW.spin;
  if (input.mouseDown && !aim.charging) { aim.charging = true; aim.power = 0.18; }
  if (aim.charging && input.mouseDown) {
    const pull = Math.max(0, originX - ice.x);
    aim.power = Math.max(0.12, Math.min(1, pull / 3.4));
  }
}

export function releaseThrow(aim, wasDown, mouseDown) {
  if (aim.charging && wasDown && !mouseDown) {
    aim.charging = false;
    return { speed: speedFromPower(aim.power), angle: aim.angle, spin: aim.spin };
  }
  if (!mouseDown) aim.charging = false;
  return null;
}

/** Guard weight low, tee-line draw mid-pull, take-out at full stretch. */
export function speedFromPower(power) {
  const p = Math.max(0, Math.min(1, power));
  return p < 0.5
    ? 1.27 + (p / 0.5) * (1.51 - 1.27)
    : 1.51 + ((p - 0.5) / 0.5) * (THROW.maxSpeed - 1.51);
}

export function weightLabel(power) {
  if (power < 0.34) return 'GUARD';
  if (power < 0.62) return 'DRAW';
  if (power < 0.82) return 'CONTROL';
  return 'TAKEOUT';
}
