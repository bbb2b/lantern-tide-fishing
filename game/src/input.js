// Keyboard and mouse, translated into game verbs. Holding is a state the
// mechanics read every frame; pressing is an event they react to once.

import { VIEW } from './config.js';

export function createInput(canvas, state, actions) {
  const held = { press: false, left: false, right: false };

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (VIEW.width / rect.width),
      y: (event.clientY - rect.top) * (VIEW.height / rect.height),
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const point = canvasPoint(event);
    state.aimX = point.x;
    state.aimY = point.y;
  });

  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);
    const point = canvasPoint(event);
    state.aimX = point.x;
    state.aimY = point.y;
    if (!held.press) actions.press();
    held.press = true;
  });

  function release() {
    if (held.press) actions.release();
    held.press = false;
  }
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'enter') {
      event.preventDefault();
      if (!held.press) actions.press();
      held.press = true;
    } else if (key === 'a' || key === 'arrowleft') held.left = true;
    else if (key === 'd' || key === 'arrowright') held.right = true;
    else if (key === '1' || key === '2' || key === '3') actions.spotKey(key);
    else if (key === 'b') actions.cycleBait();
    else if (key === 'q') actions.changeDepth(-1);
    else if (key === 'e') actions.changeDepth(1);
    else if (key === 'h') actions.toggleHelp();
    else if (key === 'm') actions.toggleMute();
    else if (key === 'escape') actions.toggleHelp(false);
  });

  window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'enter') release();
    else if (key === 'a' || key === 'arrowleft') held.left = false;
    else if (key === 'd' || key === 'arrowright') held.right = false;
  });

  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    actions.changeDepth(event.deltaY > 0 ? 1 : -1);
  }, { passive: false });

  return held;
}
