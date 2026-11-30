// Keyboard + mouse input. Keys are tracked by e.code so the layout is
// the physical key, and every press is also queued as an edge event so a
// tap is never lost between frames.
export const keysDown = new Set();
export const pressedQueue = []; // e.code values pressed since last poll

const PREVENT = new Set([
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space',
]);

export function installInput(canvas) {
  window.addEventListener('keydown', (e) => {
    if (PREVENT.has(e.code)) e.preventDefault();
    if (!e.repeat) pressedQueue.push(e.code);
    keysDown.add(e.code);
  });
  window.addEventListener('keyup', (e) => keysDown.delete(e.code));
  window.addEventListener('blur', () => keysDown.clear());
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}

export function consumePresses() {
  const out = pressedQueue.splice(0, pressedQueue.length);
  return out;
}

export function isDown(code) {
  return keysDown.has(code);
}

// Mouse clicks on the canvas, in canvas coordinates (the canvas is
// 1280x720 internally and scaled by CSS).
export const clicks = [];
export function installMouse(canvas) {
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    clicks.push({
      x: ((e.clientX - r.left) / r.width) * 1280,
      y: ((e.clientY - r.top) / r.height) * 720,
    });
  });
}

export function consumeClicks() {
  return clicks.splice(0, clicks.length);
}

// Per-player control state, read fresh every frame.
export function readPlayerInput(index) {
  if (index === 0) {
    return {
      left: isDown('KeyA'),
      right: isDown('KeyD'),
      jump: isDown('KeyW'),
      block: isDown('KeyS'),
      jab: isDown('KeyF'),
      heavy: isDown('KeyG'),
      kick: isDown('KeyH'),
      special: isDown('ShiftLeft') || isDown('ShiftRight') || isDown('KeyV'),
    };
  }
  return {
    left: isDown('ArrowLeft'),
    right: isDown('ArrowRight'),
    jump: isDown('ArrowUp'),
    block: isDown('ArrowDown'),
    jab: isDown('KeyK'),
    heavy: isDown('KeyL'),
    kick: isDown('Semicolon'),
    special: isDown('Enter') || isDown('Slash'),
  };
}
