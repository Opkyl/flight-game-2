// input.js — stick, throttle and mouse. Arrows or WASD to fly, Shift for
// full throttle, Space to haul her back, or just drag: the plane leans
// toward your hand.

import { clamp } from './painter.js';

export function createInput(canvas, onAction) {
  const keys = new Set();
  const state = { turn: 0, climb: 0, boost: false, brake: false, pointer: null, hover: null };

  const ACTIONS = {
    Enter: 'confirm', NumpadEnter: 'confirm', Escape: 'back',
    KeyP: 'pause', KeyM: 'mute', KeyR: 'restart',
    Digit1: 'mission0', Digit2: 'mission1', Digit3: 'mission2',
    ArrowLeft: 'left', ArrowRight: 'right', Tab: 'tab',
  };

  addEventListener('keydown', e => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) e.preventDefault();
    if (!e.repeat && ACTIONS[e.code]) onAction(ACTIONS[e.code], e.code);
    if (!e.repeat && e.code === 'Space') onAction('space', e.code);
    keys.add(e.code);
  });
  addEventListener('keyup', e => keys.delete(e.code));
  addEventListener('blur', () => { keys.clear(); state.pointer = null; });

  const toGame = e => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * 1280, y: (e.clientY - r.top) / r.height * 720 };
  };
  canvas.addEventListener('pointermove', e => {
    state.hover = toGame(e);
    if (state.pointer) state.pointer.now = state.hover;
  });
  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture?.(e.pointerId);
    const p = toGame(e);
    state.pointer = { start: p, now: p };
    onAction('click', p);
  });
  const release = () => { state.pointer = null; };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  // Fold every device into one set of controls, once a frame.
  state.poll = () => {
    const has = (...codes) => codes.some(c => keys.has(c));
    let turn = (has('ArrowRight', 'KeyD') ? 1 : 0) - (has('ArrowLeft', 'KeyA') ? 1 : 0);
    let climb = (has('ArrowUp', 'KeyW') ? 1 : 0) - (has('ArrowDown', 'KeyS') ? 1 : 0);
    if (state.pointer) {
      const dx = state.pointer.now.x - state.pointer.start.x;
      const dy = state.pointer.now.y - state.pointer.start.y;
      if (Math.abs(dx) > 6) turn = clamp(dx / 150, -1, 1);
      if (Math.abs(dy) > 6) climb = clamp(-dy / 130, -1, 1);
    }
    state.turn = turn;
    state.climb = climb;
    state.boost = has('ShiftLeft', 'ShiftRight', 'KeyE');
    state.brake = has('Space', 'KeyQ', 'ControlLeft');
    return state;
  };
  return state;
}
