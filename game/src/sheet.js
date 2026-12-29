// Sheet geometry: house rings, hog line, free-guard zone and out-of-play tests.
import { SHEET } from './config.js';

export function distToTee(x, y) {
  return Math.hypot(x - SHEET.teeX, y - SHEET.centreY);
}

/** A stone counts as in the house when any part of it covers the outer ring. */
export function stoneInHouse(stone) {
  return distToTee(stone.x, stone.y) <= SHEET.houseOuter + SHEET.stoneRadius;
}

/** Free-guard zone: between the hog line and the tee line, and not touching the house. */
export function stoneInFreeGuard(stone) {
  if (!stone.inPlay) return false;
  if (stone.x < SHEET.hogX || stone.x >= SHEET.teeX) return false;
  return !stoneInHouse(stone);
}

export function stoneOutOfPlay(stone) {
  if (stone.x - SHEET.stoneRadius > SHEET.backLineX) return true;
  if (Math.abs(stone.y) - SHEET.stoneRadius > SHEET.halfWidth) return true;
  return false;
}

export function stoneShortOfHog(stone) {
  return stone.x + SHEET.stoneRadius < SHEET.hogX;
}

export function clampAimAngle(angle) {
  const limit = 0.085;
  return Math.max(-limit, Math.min(limit, angle));
}
