// Pebblehouse measures and palette. World units are metres, drawn
// from above: +x runs from the throwing end toward the far house,
// +y to the skip's right looking down the sheet. The house rings,
// hog line and stone size follow the real sheet, scaled to the rink
// the game can show on one screen.

export const STEP = 1 / 120; // fixed physics step, seconds

export const SHEET = {
  width: 4.75, halfWidth: 2.375,
  teeX: 0, backLineX: 1.829, hogX: -6.401, centreY: 0,
  houseOuter: 1.829, houseMid: 1.219, houseInner: 0.610, button: 0.152,
  stoneRadius: 0.145, hackX: -21.03,
};

// Ice behaviour, tuned so a draw released at the hog can sit on the
// tee, curl arrives late as the stone slows, and a swept stone
// visibly carries farther and straighter than an unswept one.
export const ICE = {
  friction: 0.148,
  curlAccel: 0.014, curlSlowBoost: 1.15, spinDecay: 0.045,
  sweepFrictionCut: 0.42, sweepCurlCut: 0.62,
  stopSpeed: 0.018, restitution: 0.86, collisionFriction: 0.12,
};

export const THROW = { minSpeed: 1.26, maxSpeed: 2.68, maxAngle: 0.085, spin: 1.35 };
export const MATCH = { stonesPerTeam: 8, freeGuardStones: 5 };
export const TEAM = { AMBER: 0, INDIGO: 1 };
export const TEAM_NAME = ['Amber', 'Indigo'];

// Lantern Rink at night: dark hall, pale pebble ice, red-white-blue
// house, amber against indigo, brass for the board's accents.
export const PALETTE = {
  hall: '#12181c', hallDeep: '#0c1114',
  ice: '#d7eef4', iceDeep: '#c5e4ee', iceLine: '#7aa8b8',
  board: '#3a2a1c', boardEdge: '#c4a46a',
  houseRed: '#c4453c', houseWhite: '#f4f7f8', houseBlue: '#2f6f9a', teeGold: '#d4b15a',
  amber: '#e0a03a', amberDark: '#8a5a14', indigo: '#4d6fd6', indigoDark: '#243a86',
  granite: '#8d8680', graniteDark: '#5c564f',
  trail: 'rgba(255,255,255,0.55)',
  hud: '#f3efe4', hudMuted: '#b7c0c4',
  panel: 'rgba(16,24,28,0.82)', banner: '#1c2a24',
};

export const FONT = 'Georgia, "Palatino Linotype", Palatino, "Times New Roman", serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const VIEW = { width: 1280, height: 720 };
