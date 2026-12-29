// The sixteen stones of a match: eight Amber, eight Indigo, pooled and reused each end.
import { MATCH, SHEET, TEAM } from './config.js';

export function createStone(id, team) {
  return {
    id,
    team,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    spin: 0,
    angle: 0,
    inPlay: false,
    moving: false,
  };
}

export function createStoneSet() {
  const stones = [];
  for (let i = 0; i < MATCH.stonesPerTeam; i += 1) stones.push(createStone(i, TEAM.AMBER));
  for (let i = 0; i < MATCH.stonesPerTeam; i += 1) stones.push(createStone(MATCH.stonesPerTeam + i, TEAM.INDIGO));
  return stones;
}

export function resetStones(stones) {
  for (const stone of stones) {
    stone.inPlay = false;
    stone.moving = false;
    stone.vx = 0;
    stone.vy = 0;
    stone.spin = 0;
    stone.angle = 0;
    stone.x = SHEET.hackX;
    stone.y = 0;
  }
}

export function nextStoneForTeam(stones, team, thrownCount) {
  const idBase = team === TEAM.AMBER ? 0 : MATCH.stonesPerTeam;
  return stones[idBase + thrownCount] ?? null;
}

export function cloneStones(stones) {
  return stones.map((stone) => ({ ...stone }));
}

export function anyStoneMoving(stones) {
  for (const stone of stones) {
    if (stone.inPlay && stone.moving) return true;
  }
  return false;
}
