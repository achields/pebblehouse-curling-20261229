// Pebblehouse controls. Mouse aims and sets weight by dragging back,
// Q/E choose the turn, holding the mouse or Space brushes the ice
// (pointer movement feeds sweep energy), A/D steer the broom, and
// M/R/P/Enter handle mute, restart, pause and confirm. One-shot
// actions are flags the match loop takes and clears.
export function createInput(canvas) {
  const input = {
    mouseX: 0, mouseY: 0, mouseDown: false, mouseMoved: false,
    mouseOnIce: false, iceX: 0, iceY: 0,
    sweepHeld: false, sweepSide: 0, sweepEnergy: 0, curl: 1,
    confirm: false, mute: false, restart: false, pause: false,
    clickX: 0, clickY: 0, clicked: false, keys: new Set(),
  };

  const stagePoint = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  };

  canvas.addEventListener('pointerdown', (event) => {
    canvas.setPointerCapture(event.pointerId);
    const p = stagePoint(event);
    Object.assign(input, { mouseX: p.x, mouseY: p.y, mouseDown: true, clicked: true, clickX: p.x, clickY: p.y });
  });
  canvas.addEventListener('pointermove', (event) => {
    const p = stagePoint(event);
    const dx = p.x - input.mouseX, dy = p.y - input.mouseY;
    input.mouseX = p.x; input.mouseY = p.y;
    input.mouseMoved = Math.hypot(dx, dy) > 0.4;
    if (input.mouseDown || input.sweepHeld) {
      input.sweepEnergy = Math.min(1, input.sweepEnergy + Math.hypot(dx, dy) / 48);
    }
  });
  canvas.addEventListener('pointerup', () => { input.mouseDown = false; input.mouseMoved = false; });
  canvas.addEventListener('pointerleave', () => { input.mouseMoved = false; });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    input.keys.add(event.code);
    switch (event.code) {
      case 'Space': event.preventDefault(); input.sweepHeld = true; input.confirm = true; break;
      case 'KeyQ': case 'ArrowLeft': input.curl = -1; break;
      case 'KeyE': case 'ArrowRight': input.curl = 1; break;
      case 'KeyA': input.sweepSide = -1; break;
      case 'KeyD': input.sweepSide = 1; break;
      case 'KeyM': input.mute = true; break;
      case 'KeyR': input.restart = true; break;
      case 'Escape': case 'KeyP': input.pause = true; break;
      case 'Enter': input.confirm = true; break;
      default: break;
    }
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.code);
    if (event.code === 'Space') input.sweepHeld = false;
    if (event.code === 'KeyA' && input.sweepSide < 0) input.sweepSide = 0;
    if (event.code === 'KeyD' && input.sweepSide > 0) input.sweepSide = 0;
  });

  input.takeFlag = (name) => { const v = input[name]; input[name] = false; return v; };
  input.setIcePointer = (onIce, iceX, iceY) => {
    input.mouseOnIce = onIce; input.iceX = iceX; input.iceY = iceY;
  };
  return input;
}
