// input.js — keyboard and mouse state for LUMEN DRIFT.
// One object owns every key and click the game cares about, so the
// update loop never touches a DOM event directly. Keys are tracked by
// their `code` (KeyW, ArrowUp, Space, ...) so layouts do not matter.

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  let mouseX = 0;
  let mouseY = 0;
  let mouseClicked = false;

  function onKeyDown(event) {
    // Space and arrows scroll the page; the game owns them instead.
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault();
    }
    if (!keys.has(event.code)) pressed.add(event.code);
    keys.add(event.code);
  }

  function onKeyUp(event) {
    keys.delete(event.code);
  }

  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouseX = event.clientX - rect.left;
    mouseY = event.clientY - rect.top;
  }

  function onMouseDown(event) {
    onMouseMove(event);
    mouseClicked = true;
    pressed.add('MouseDash');
  }

  function onBlur() {
    keys.clear();
    pressed.clear();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('blur', onBlur);

  return {
    // True while the key is held down.
    isDown(code) {
      return keys.has(code);
    },

    // True only on the frame the key went down (or the mouse was clicked).
    wasPressed(code) {
      return pressed.has(code);
    },

    // The movement vector from WASD / arrow keys, normalized.
    moveVector() {
      let x = 0;
      let y = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
      if (x !== 0 && y !== 0) {
        const inv = 1 / Math.hypot(x, y);
        x *= inv;
        y *= inv;
      }
      return { x, y };
    },

    dashRequested() {
      return pressed.has('Space') || pressed.has('MouseDash');
    },

    mousePosition() {
      return { x: mouseX, y: mouseY };
    },

    mouseWasClicked() {
      return mouseClicked;
    },

    // Call once per frame, after the update step has read the input.
    endFrame() {
      pressed.clear();
      mouseClicked = false;
    },
  };
}
