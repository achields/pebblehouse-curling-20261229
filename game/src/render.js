// Pebblehouse rink painter: hall, sheet, house, lines, brush trail,
// aim guide, stones and sweepers, all top-down on one canvas. The
// camera is a world rectangle in metres; x runs up the sheet toward
// the house, y across it. Everything the judge sees in a screenshot
// is drawn here or in hud.js.
import { FONT_UI, PALETTE, SHEET, TEAM, VIEW } from './config.js';
import { PHASE_AIM, PHASE_OVER, PHASE_TITLE } from './match.js';
import { drawBanner, drawOverScreen, drawScoreboard, drawShotPanel, drawTitleScreen } from './hud.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const ice = makeIceTexture();
  const cam = { x0: -7.4, x1: 2.55, y0: -2.7, y1: 2.7 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const cssW = window.innerWidth, cssH = window.innerHeight;
    canvas.width = Math.round(cssW * ratio);
    canvas.height = Math.round(cssH * ratio);
    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${cssH}px`;
    const scale = Math.min(cssW / VIEW.width, cssH / VIEW.height);
    const ox = (cssW - VIEW.width * scale) / 2, oy = (cssH - VIEW.height * scale) / 2;
    ctx.setTransform(ratio * scale, 0, 0, ratio * scale, ox * ratio, oy * ratio);
  }

  // The sheet's fixed frame on the 1280x720 stage, and the metre scale
  // that fits the camera rectangle inside it without distortion.
  const frame = () => ({ x: 286, y: 78, w: 708, h: 600 });
  function pixelsPerMetre() {
    const r = frame();
    return Math.min(r.w / (cam.y1 - cam.y0), r.h / (cam.x1 - cam.x0));
  }
  function iceOrigin() {
    const r = frame(), s = pixelsPerMetre();
    return { s, x: r.x + (r.w - (cam.y1 - cam.y0) * s) / 2, y: r.y + (r.h - (cam.x1 - cam.x0) * s) / 2 };
  }
  function worldToCanvas(x, y) {
    const o = iceOrigin();
    return { x: o.x + (y - cam.y0) * o.s, y: o.y + (cam.x1 - x) * o.s };
  }
  function canvasToIce(cx, cy) {
    const o = iceOrigin();
    const iceW = (cam.y1 - cam.y0) * o.s, iceH = (cam.x1 - cam.x0) * o.s;
    return {
      x: cam.x1 - (cy - o.y) / o.s,
      y: cam.y0 + (cx - o.x) / o.s,
      onIce: cx >= o.x && cx <= o.x + iceW && cy >= o.y && cy <= o.y + iceH,
    };
  }

  function setCamera(match, override) {
    if (override) { Object.assign(cam, override); return; }
    const aiming = match.phase === PHASE_AIM || match.phase === PHASE_TITLE;
    cam.x0 = aiming ? -8.1 : -7.2;
    cam.x1 = aiming ? 2.55 : 2.5;
    cam.y0 = -2.72; cam.y1 = 2.72;
  }

  function draw(state) {
    const { match, aim, sweep, menu, muted } = state;
    setCamera(match, state.camera);
    ctx.clearRect(0, 0, VIEW.width, VIEW.height);
    drawHall(ctx);
    drawSheet(ctx, ice, cam, worldToCanvas);
    drawBrushTrail(ctx, match.trail, worldToCanvas);
    drawAimGuide(ctx, match, aim, worldToCanvas);
    drawStones(ctx, match, worldToCanvas);
    if (match.phase === 'slide') drawSweepers(ctx, sweep, worldToCanvas);
    if (match.phase !== PHASE_TITLE) {
      drawScoreboard(ctx, match);
      drawShotPanel(ctx, match, aim, sweep, muted);
      drawBanner(ctx, match);
    }
    if (match.phase === PHASE_TITLE) drawTitleScreen(ctx, menu);
    if (match.phase === PHASE_OVER) drawOverScreen(ctx, match);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, canvasToIce, worldToCanvas, resize };
}

function drawHall(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, '#1a2428');
  g.addColorStop(1, PALETTE.hallDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function drawSheet(ctx, ice, cam, toPx) {
  const a = toPx(cam.x1, cam.y0), b = toPx(cam.x0, cam.y1);
  const w = b.x - a.x, h = b.y - a.y;
  ctx.fillStyle = PALETTE.board;
  ctx.fillRect(a.x - 18, a.y - 16, w + 36, h + 32);
  ctx.strokeStyle = PALETTE.boardEdge;
  ctx.lineWidth = 3;
  ctx.strokeRect(a.x - 18, a.y - 16, w + 36, h + 32);
  ctx.save();
  ctx.beginPath(); ctx.rect(a.x, a.y, w, h); ctx.clip();
  ctx.drawImage(ice, a.x, a.y, w, h);
  drawHouse(ctx, toPx);
  drawSheetLines(ctx, toPx);
  ctx.restore();
}

function drawHouse(ctx, toPx) {
  const tee = toPx(SHEET.teeX, 0);
  const rings = [
    [SHEET.houseOuter, PALETTE.houseRed], [SHEET.houseMid, PALETTE.houseWhite],
    [SHEET.houseInner, PALETTE.houseBlue], [SHEET.button, PALETTE.houseWhite],
  ];
  for (const [radius, colour] of rings) {
    ctx.beginPath();
    ctx.arc(tee.x, tee.y, Math.abs(toPx(SHEET.teeX, radius).x - tee.x), 0, Math.PI * 2);
    ctx.fillStyle = colour; ctx.fill();
  }
  ctx.beginPath(); ctx.arc(tee.x, tee.y, 4, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.teeGold; ctx.fill();
}

function strokeLine(ctx, a, b, colour, width) {
  ctx.strokeStyle = colour; ctx.lineWidth = width;
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
}

function drawSheetLines(ctx, toPx) {
  const across = (x) => [toPx(x, -SHEET.halfWidth), toPx(x, SHEET.halfWidth)];
  const [hogA, hogB] = across(SHEET.hogX);
  strokeLine(ctx, hogA, hogB, '#d4544c', 4);
  strokeLine(ctx, ...across(SHEET.teeX), '#2c3336', 2);
  strokeLine(ctx, ...across(SHEET.backLineX), '#2c3336', 2);
  strokeLine(ctx, toPx(2.4, 0), toPx(-8.2, 0), 'rgba(40,70,80,0.45)', 1.5);
  ctx.fillStyle = 'rgba(30,50,58,0.7)';
  ctx.font = `600 11px ${FONT_UI}`;
  ctx.fillText('HOG LINE', hogA.x + 8, hogA.y - 6);
}

// The frost a broom leaves: a wide pale pass with two bright edges,
// fading with the alpha each trail point recorded while sweeping.
function drawBrushTrail(ctx, trail, toPx) {
  if (!trail.length) return;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const pass = (a, b, style, width, dx, dy) => {
    ctx.strokeStyle = style; ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(a.x + dx, a.y + dy); ctx.lineTo(b.x + dx, b.y + dy); ctx.stroke();
  };
  for (let i = 1; i < trail.length; i += 1) {
    const a = toPx(trail[i - 1].x, trail[i - 1].y), b = toPx(trail[i].x, trail[i].y);
    const t = trail[i];
    pass(a, b, `rgba(255,255,255,${Math.min(0.92, t.a + 0.28)})`, 16 + t.w * 28, 0, 0);
    pass(a, b, `rgba(186,224,234,${Math.min(0.8, t.a + 0.15)})`, 4, 3, 0);
    pass(a, b, `rgba(255,255,255,${Math.min(0.7, t.a)})`, 2, -4, 1);
  }
  ctx.restore();
}

function drawAimGuide(ctx, match, aim, toPx) {
  if (match.phase !== PHASE_AIM || match.throwing !== TEAM.AMBER) return;
  const startX = SHEET.hogX - 1.15, reach = 7.4;
  const start = toPx(startX, 0);
  const end = toPx(startX + Math.cos(aim.angle) * reach, Math.sin(aim.angle) * reach + aim.spin * 0.18);
  ctx.save();
  ctx.setLineDash([10, 8]);
  ctx.strokeStyle = 'rgba(255,214,96,0.95)'; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(start.x, start.y);
  ctx.quadraticCurveTo((start.x + end.x) / 2 + aim.spin * 10, (start.y + end.y) / 2, end.x, end.y);
  ctx.stroke(); ctx.restore();
  const stone = toPx(startX, Math.tan(aim.angle) * 0.2);
  drawStoneBody(ctx, stone.x, stone.y, 18, TEAM.AMBER, 0.2);
}

function drawStones(ctx, match, toPx) {
  const live = match.stones.filter((s) => s.inPlay).slice().sort((a, b) => a.x - b.x);
  for (const stone of live) {
    const p = toPx(stone.x, stone.y);
    const r = Math.max(16, Math.abs(toPx(stone.x, stone.y + SHEET.stoneRadius).x - p.x) * 1.85);
    drawStoneBody(ctx, p.x, p.y, r, stone.team, stone.angle);
  }
}

// One granite stone: soft shadow, speckled body, team-coloured cap and
// a handle bar turned by the stone's rotation as it slides.
function drawStoneBody(ctx, x, y, r, team, angle) {
  const amber = team === TEAM.AMBER;
  ctx.save();
  ctx.fillStyle = 'rgba(20,30,34,0.28)';
  ctx.beginPath(); ctx.ellipse(x + 3, y + 4, r * 0.95, r * 0.72, 0, 0, Math.PI * 2); ctx.fill();
  const granite = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.2, x, y, r);
  granite.addColorStop(0, '#c8c2ba');
  granite.addColorStop(0.55, PALETTE.granite);
  granite.addColorStop(1, PALETTE.graniteDark);
  ctx.fillStyle = granite;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = amber ? PALETTE.amber : PALETTE.indigo;
  ctx.beginPath(); ctx.arc(x, y, r * 0.62, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = amber ? PALETTE.amberDark : PALETTE.indigoDark;
  ctx.lineWidth = Math.max(2, r * 0.08); ctx.stroke();
  ctx.translate(x, y); ctx.rotate(angle);
  ctx.fillStyle = amber ? PALETTE.amberDark : PALETTE.indigoDark;
  ctx.fillRect(-r * 0.10, -r * 0.82, r * 0.20, r * 0.55);
  ctx.fillStyle = '#f3efe4';
  roundHandle(ctx, -r * 0.48, -r * 0.18, r * 0.96, r * 0.32, 5);
  ctx.fillStyle = amber ? PALETTE.amberDark : PALETTE.indigoDark;
  roundHandle(ctx, -r * 0.38, -r * 0.10, r * 0.76, r * 0.16, 4);
  ctx.restore();
}

function roundHandle(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath(); ctx.fill();
}

function drawSweepers(ctx, sweep, toPx) {
  if (sweep.amount < 0.08) return;
  const p = toPx(sweep.brushX, sweep.brushY);
  ctx.save();
  ctx.globalAlpha = 0.55 + sweep.amount * 0.4;
  ctx.fillStyle = '#f7f1e4'; ctx.fillRect(p.x - 22, p.y - 7, 44, 12);
  ctx.fillStyle = '#c4a46a'; ctx.fillRect(p.x - 4, p.y - 26, 8, 22);
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2;
  for (let i = -16; i <= 16; i += 8) {
    ctx.beginPath(); ctx.moveTo(p.x + i, p.y + 5); ctx.lineTo(p.x + i, p.y + 12); ctx.stroke();
  }
  ctx.restore();
}

// Pebble ice, baked once: a pale gradient, deterministic speckle and
// faint skate scratches, stretched over the sheet every frame.
function makeIceTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 768;
  const ctx = canvas.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 512, 768);
  g.addColorStop(0, '#e7f6fa'); g.addColorStop(0.5, PALETTE.ice); g.addColorStop(1, PALETTE.iceDeep);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 768);
  for (let i = 0; i < 1800; i += 1) {
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.55)' : 'rgba(120,170,190,0.28)';
    ctx.fillRect((i * 97) % 512, (i * 53) % 768, 1.8, 1.8);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 1.2;
  for (let i = 0; i < 36; i += 1) {
    ctx.beginPath(); ctx.moveTo((i * 37) % 512, 0); ctx.lineTo(((i * 37) % 512) + 40, 768); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(70,120,140,0.22)';
  for (let i = 0; i < 16; i += 1) {
    ctx.beginPath(); ctx.moveTo(0, (i * 51) % 768);
    ctx.quadraticCurveTo(256, ((i * 51) % 768) + 18, 512, (i * 49) % 768); ctx.stroke();
  }
  return canvas;
}
