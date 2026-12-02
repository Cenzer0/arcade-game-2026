// Keyboard and mouse input for NOVA SALVAGE, read as one plain object
// each frame: which thrust keys are held, where the mouse points in
// canvas pixels, whether the fire button was pressed this frame, and
// one-shot keys (pause, mute, restart) the loop consumes once.
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    up: false,
    down: false,
    left: false,
    right: false,
    boost: false,
    mouseX: 640,
    mouseY: 360,
    mouseDown: false,
    firePressed: false,
    pausePressed: false,
    mutePressed: false,
    confirmPressed: false,
  };

  const KEYMAP = {
    KeyW: 'up',
    ArrowUp: 'up',
    KeyS: 'down',
    ArrowDown: 'down',
    KeyA: 'left',
    ArrowLeft: 'left',
    KeyD: 'right',
    ArrowRight: 'right',
    ShiftLeft: 'boost',
    ShiftRight: 'boost',
    Space: 'fire',
  };

  function refreshHeld() {
    input.up = keys.has('up');
    input.down = keys.has('down');
    input.left = keys.has('left');
    input.right = keys.has('right');
    input.boost = keys.has('boost');
  }

  window.addEventListener('keydown', (e) => {
    const action = KEYMAP[e.code];
    if (action === 'fire') {
      if (!e.repeat) input.firePressed = true;
      e.preventDefault();
      return;
    }
    if (action) {
      keys.add(action);
      refreshHeld();
      e.preventDefault();
      return;
    }
    if (e.code === 'KeyP' && !e.repeat) input.pausePressed = true;
    if (e.code === 'KeyM' && !e.repeat) input.mutePressed = true;
    if ((e.code === 'Enter' || e.code === 'KeyR') && !e.repeat) input.confirmPressed = true;
  });
  window.addEventListener('keyup', (e) => {
    const action = KEYMAP[e.code];
    if (action && action !== 'fire') {
      keys.delete(action);
      refreshHeld();
    }
  });
  window.addEventListener('blur', () => {
    keys.clear();
    refreshHeld();
    input.mouseDown = false;
  });

  function trackMouse(e) {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((e.clientY - rect.top) / rect.height) * canvas.height;
  }
  canvas.addEventListener('mousemove', trackMouse);
  canvas.addEventListener('mousedown', (e) => {
    trackMouse(e);
    input.mouseDown = true;
    input.firePressed = true;
  });
  canvas.addEventListener('mouseup', () => {
    input.mouseDown = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  return input;
}

/** Clear the one-shot flags after the loop has read them. */
export function consumeOneShots(input) {
  input.firePressed = false;
  input.pausePressed = false;
  input.mutePressed = false;
  input.confirmPressed = false;
}
