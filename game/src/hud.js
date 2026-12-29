// Pebblehouse club board: the left panel carries end, hammer, score,
// stones left and the end-by-end card; the right panel carries the
// shot being played (weight, curl, sweep). Title and result screens
// sit over the sheet. All of it is drawn, none of it is DOM.
import { FONT, FONT_UI, MATCH, PALETTE, TEAM, TEAM_NAME, VIEW } from './config.js';
import { weightLabel } from './aim.js';

const teamColour = (team) => (team === TEAM.AMBER ? PALETTE.amber : PALETTE.indigo);

function panel(ctx, x) {
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, 16, 250, 688, 14); ctx.fill();
}
function label(ctx, text, x, y, colour = PALETTE.hudMuted, font = `600 12px ${FONT_UI}`) {
  ctx.fillStyle = colour; ctx.font = font; ctx.fillText(text, x, y);
}

export function drawScoreboard(ctx, match) {
  ctx.save();
  panel(ctx, 18);
  label(ctx, 'LANTERN RINK', 36, 44, PALETTE.teeGold, `700 13px ${FONT_UI}`);
  label(ctx, 'Pebblehouse', 36, 76, PALETTE.hud, `700 28px ${FONT}`);
  label(ctx, match.extraEnd ? 'EXTRA END' : `END  ${match.endIndex}  OF  ${match.endsToPlay}`, 36, 108, PALETTE.hudMuted, `600 13px ${FONT_UI}`);
  drawTeamRow(ctx, match, TEAM.AMBER, 132);
  drawTeamRow(ctx, match, TEAM.INDIGO, 214);
  label(ctx, 'STONES LEFT', 36, 300);
  drawStonePips(ctx, match, TEAM.AMBER, 36, 314);
  drawStonePips(ctx, match, TEAM.INDIGO, 36, 338);
  label(ctx, 'ENDS', 36, 378);
  drawEndCard(ctx, match);
  const turn = match.phase === 'slide' ? `${TEAM_NAME[match.throwing]} stone running`
    : match.phase === 'aim' ? `${TEAM_NAME[match.throwing]} to throw`
      : match.lastEndText || 'Match';
  label(ctx, '', 36, 560, PALETTE.hud, `600 13px ${FONT_UI}`);
  wrapText(ctx, turn, 36, 560, 210, 18);
  label(ctx, 'M mute   R restart', 36, 680, PALETTE.hudMuted, `12px ${FONT_UI}`);
  ctx.restore();
}

function drawTeamRow(ctx, match, team, y) {
  ctx.fillStyle = teamColour(team);
  ctx.beginPath(); ctx.arc(50, y + 18, 12, 0, Math.PI * 2); ctx.fill();
  label(ctx, TEAM_NAME[team].toUpperCase(), 72, y + 16, PALETTE.hud, `700 20px ${FONT}`);
  label(ctx, String(match.score[team]), 210, y + 28, PALETTE.hud, `700 28px ${FONT_UI}`);
  if (match.hammer === team) label(ctx, 'HAMMER', 72, y + 36, PALETTE.teeGold, `700 12px ${FONT_UI}`);
}

function drawStonePips(ctx, match, team, x, y) {
  const left = MATCH.stonesPerTeam - match.thrown[team];
  for (let i = 0; i < MATCH.stonesPerTeam; i += 1) {
    ctx.beginPath(); ctx.arc(x + 10 + i * 22, y, 7, 0, Math.PI * 2);
    ctx.fillStyle = i < left ? teamColour(team) : '#2a3538'; ctx.fill();
  }
}

// The end card: one column per end, the scoring side's points in its
// colour, a blank end as a muted zero.
function drawEndCard(ctx, match) {
  const cols = Math.min(8, match.endsToPlay);
  for (let i = 0; i < cols; i += 1) {
    const x = 36 + i * 26, y = 396;
    ctx.strokeStyle = '#3d4c50'; ctx.strokeRect(x, y, 22, 44);
    label(ctx, String(i + 1), x + 7, y + 12, PALETTE.hudMuted, `10px ${FONT_UI}`);
    const scored = match.endScores[i];
    if (scored && scored.team !== null) {
      label(ctx, String(scored.points), x + 7, y + 34, teamColour(scored.team), `700 14px ${FONT_UI}`);
    } else if (scored) {
      label(ctx, '0', x + 7, y + 34, PALETTE.hudMuted, `10px ${FONT_UI}`);
    }
  }
}

export function drawShotPanel(ctx, match, aim, sweep, muted) {
  ctx.save();
  panel(ctx, 1012);
  label(ctx, 'THE SHOT', 1032, 48, PALETTE.teeGold, `700 13px ${FONT_UI}`);
  label(ctx, weightLabel(aim.power), 1032, 84, PALETTE.hud, `700 26px ${FONT}`);
  label(ctx, 'WEIGHT', 1032, 118, PALETTE.hudMuted, `12px ${FONT_UI}`);
  drawMeter(ctx, 1032, 128, 210, 14, aim.power, PALETTE.teeGold);
  label(ctx, aim.spin >= 0 ? 'CURL   OUT-TURN' : 'CURL   IN-TURN', 1032, 172, PALETTE.hudMuted, `12px ${FONT_UI}`);
  label(ctx, 'Q / E  or  arrows', 1032, 194, PALETTE.hud, `13px ${FONT_UI}`);
  label(ctx, 'SWEEP', 1032, 230, PALETTE.hudMuted, `12px ${FONT_UI}`);
  drawMeter(ctx, 1032, 240, 210, 14, sweep.amount, '#dfeef2');
  const lines = [
    'Drag back from the hog', 'to set line and weight.', 'Release to throw.', '',
    'Hold mouse or Space', 'and brush the ice.', 'Sweeping holds the stone',
    'straighter and longer.', '', muted ? 'Sound muted' : 'Sound on',
  ];
  ctx.fillStyle = PALETTE.hud; ctx.font = `13px ${FONT_UI}`;
  lines.forEach((line, i) => ctx.fillText(line, 1032, 286 + i * 20));
  ctx.restore();
}

function drawMeter(ctx, x, y, w, h, value, colour) {
  ctx.fillStyle = '#243034';
  roundRect(ctx, x, y, w, h, 6); ctx.fill();
  ctx.fillStyle = colour;
  roundRect(ctx, x, y, Math.max(8, w * Math.max(0, Math.min(1, value))), h, 6); ctx.fill();
}

export function drawBanner(ctx, match) {
  if (!match.banner) return;
  ctx.save();
  ctx.fillStyle = 'rgba(18,28,24,0.88)';
  roundRect(ctx, 340, 8, 600, 44, 10); ctx.fill();
  ctx.strokeStyle = PALETTE.teeGold; ctx.lineWidth = 1.5;
  roundRect(ctx, 340, 8, 600, 44, 10); ctx.stroke();
  ctx.fillStyle = PALETTE.hud; ctx.font = `700 20px ${FONT}`; ctx.textAlign = 'center';
  ctx.fillText(match.banner, 640, 37);
  ctx.restore();
}

export function drawTitleScreen(ctx, menu) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,16,18,0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  label(ctx, 'LANTERN RINK  ·  PEBBLEHOUSE CLUB', 640, 150, PALETTE.teeGold, `700 16px ${FONT_UI}`);
  ctx.textAlign = 'center';
  label(ctx, 'Pebblehouse', 640, 220, PALETTE.hud, `700 72px ${FONT}`);
  ctx.textAlign = 'center';
  label(ctx, 'A curling match of draws, guards and last-stone hammer.', 640, 262, PALETTE.hudMuted, `20px ${FONT}`);
  drawMenuButton(ctx, menu.ends4, menu.ends === 4, '4 ENDS');
  drawMenuButton(ctx, menu.ends8, menu.ends === 8, '8 ENDS');
  drawMenuButton(ctx, menu.club, menu.difficulty === 'club', 'CLUB');
  drawMenuButton(ctx, menu.skip, menu.difficulty === 'skip', 'SKIP');
  drawMenuButton(ctx, menu.champ, menu.difficulty === 'championship', 'CHAMPION');
  drawMenuButton(ctx, menu.play, true, 'THROW FIRST STONE');
  ctx.textAlign = 'center';
  label(ctx, 'Mouse to aim and sweep   ·   Q / E curl   ·   Space brush   ·   M mute', 640, 620, PALETTE.hudMuted, `14px ${FONT_UI}`);
  ctx.restore();
}

export function drawOverScreen(ctx, match) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,16,18,0.7)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  label(ctx, 'LANTERN RINK', 640, 230, PALETTE.teeGold, `700 16px ${FONT_UI}`);
  ctx.textAlign = 'center';
  label(ctx, match.winner === TEAM.AMBER ? 'Amber takes the match' : 'Indigo takes the rink', 640, 300, PALETTE.hud, `700 48px ${FONT}`);
  ctx.textAlign = 'center';
  label(ctx, `${match.score[0]}   —   ${match.score[1]}`, 640, 352, PALETTE.hud, `28px ${FONT_UI}`);
  ctx.textAlign = 'center';
  label(ctx, 'Click or press R to return to the club door', 640, 410, PALETTE.hudMuted, `18px ${FONT_UI}`);
  ctx.restore();
}

function drawMenuButton(ctx, rect, active, text) {
  ctx.fillStyle = active ? '#2a4036' : 'rgba(20,30,32,0.9)';
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10); ctx.fill();
  ctx.strokeStyle = active ? PALETTE.teeGold : '#4a5a58'; ctx.lineWidth = 2;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10); ctx.stroke();
  ctx.fillStyle = PALETTE.hud; ctx.font = `700 16px ${FONT_UI}`; ctx.textAlign = 'center';
  ctx.fillText(text, rect.x + rect.w / 2, rect.y + 32);
}

export function hitRect(rect, x, y) {
  return x >= rect.x && y >= rect.y && x <= rect.x + rect.w && y <= rect.y + rect.h;
}

export function titleMenu() {
  return {
    ends: 8, difficulty: 'skip',
    ends4: { x: 390, y: 310, w: 150, h: 48 }, ends8: { x: 560, y: 310, w: 150, h: 48 },
    club: { x: 730, y: 310, w: 150, h: 48 }, skip: { x: 390, y: 376, w: 150, h: 48 },
    champ: { x: 560, y: 376, w: 150, h: 48 }, play: { x: 730, y: 376, w: 150, h: 48 },
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, x, y, width, lineHeight) {
  let row = '', yy = y;
  for (const word of text.split(' ')) {
    const next = row ? `${row} ${word}` : word;
    if (ctx.measureText(next).width > width) { ctx.fillText(row, x, yy); row = word; yy += lineHeight; }
    else row = next;
  }
  if (row) ctx.fillText(row, x, yy);
}
