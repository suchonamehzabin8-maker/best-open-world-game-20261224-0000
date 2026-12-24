// input.js — keyboard and mouse, translated into intentions.
// main.js asks "which way does the bearer want to walk?" and never
// touches a key code itself.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set();       // keys that went down this frame
    this.mouse = { x: 0, y: 0, down: false, clicked: false, wheel: 0 };
    this.anyGesture = false;

    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      if (!e.repeat) this.pressed.add(k);
      this.keys.add(k);
      this.anyGesture = true;
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener('blur', () => this.keys.clear());

    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = e.clientX - r.left;
      this.mouse.y = e.clientY - r.top;
    });
    canvas.addEventListener('mousedown', (e) => {
      this.mouse.down = true;
      this.mouse.clicked = true;
      this.anyGesture = true;
      const r = canvas.getBoundingClientRect();
      this.mouse.x = e.clientX - r.left;
      this.mouse.y = e.clientY - r.top;
    });
    window.addEventListener('mouseup', () => { this.mouse.down = false; });
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.mouse.wheel += Math.sign(e.deltaY);
    }, { passive: false });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  down(...names) { return names.some((n) => this.keys.has(n)); }
  justPressed(...names) { return names.some((n) => this.pressed.has(n)); }

  // Desired walk direction from WASD / arrows, normalized, or null.
  moveVector() {
    let x = 0, y = 0;
    if (this.down('a', 'arrowleft')) x -= 1;
    if (this.down('d', 'arrowright')) x += 1;
    if (this.down('w', 'arrowup')) y -= 1;
    if (this.down('s', 'arrowdown')) y += 1;
    if (!x && !y) return null;
    const len = Math.hypot(x, y);
    return { x: x / len, y: y / len };
  }

  get sprinting() { return this.down('shift'); }

  // Call at the end of each frame so justPressed means "this frame".
  endFrame() {
    this.pressed.clear();
    this.mouse.clicked = false;
    this.mouse.wheel = 0;
  }
}

// Human-readable control list, shown on the title screen, the pause
// panel and the README. One source, three audiences.
export const CONTROLS = [
  ['W A S D / Arrows', 'Walk the vale'],
  ['Shift', 'Run (stamina)'],
  ['E', 'Talk, light, gather'],
  ['F', 'Board / leave boat & wind-cart'],
  ['M', 'Map of Lanternmere (click a lit shrine to travel)'],
  ['J', 'Journal — task, lanterns, discoveries'],
  ['Q', 'Eat an apple'],
  ['Space', 'Hop'],
  ['Mouse', 'Click ground to set a waypoint · wheel zooms'],
  ['Esc / P', 'Pause'],
  ['N', 'Sound on / off'],
];
