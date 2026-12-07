// Star Harvest — keyboard and mouse. Click a planet to plot a course, WASD
// or arrow keys to steer freely, SPACE to scan, P to pause, H for help.
export function createInput(canvas) {
  const input = {
    keys: new Set(),
    clickTarget: null, // {x, y, planetId} — where the ship should fly
    scanPressed: false,
    pausePressed: false,
    helpPressed: false,
    restartPressed: false,
    confirmPressed: false,
    onClick: null,
  };

  const KEYMAP = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
  };

  window.addEventListener('keydown', (event) => {
    if (event.code === 'Space') {
      if (!event.repeat) input.scanPressed = true;
      event.preventDefault();
      return;
    }
    if (event.code === 'KeyP' && !event.repeat) input.pausePressed = true;
    if (event.code === 'KeyH' && !event.repeat) input.helpPressed = true;
    if (event.code === 'KeyR' && !event.repeat) input.restartPressed = true;
    if (event.code === 'Enter' && !event.repeat) input.confirmPressed = true;
    const dir = KEYMAP[event.code];
    if (dir) {
      input.keys.add(dir);
      // Steering by keys cancels a click-to-fly order.
      input.clickTarget = null;
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    const dir = KEYMAP[event.code];
    if (dir) input.keys.delete(dir);
  });
  window.addEventListener('blur', () => input.keys.clear());

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    input.clickTarget = { x, y };
    if (input.onClick) input.onClick(x, y);
  });

  return input;
}

// The direction the keys are steering, as a unit vector (or null).
export function steerVector(input) {
  let x = 0;
  let y = 0;
  if (input.keys.has('left')) x -= 1;
  if (input.keys.has('right')) x += 1;
  if (input.keys.has('up')) y -= 1;
  if (input.keys.has('down')) y += 1;
  if (x === 0 && y === 0) return null;
  const len = Math.hypot(x, y);
  return { x: x / len, y: y / len };
}
