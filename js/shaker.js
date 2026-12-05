// Caffeine shakes for one hand: an irregular tremor (a spring kicked by noise, so it never settles into
// a clean wobble) plus sudden jerks that come more often and hit harder the more you've had.
// Offsets are in cm. `jerk` is the size of the jerk that happened this frame (0 if none).
export class Shaker {
  constructor({ scale = 1, tremorHz = 7 } = {}) {
    this.scale = scale; this.tremorHz = tremorHz;
    this.x = 0; this.y = 0; this.vx = 0; this.vy = 0;     // fast tremor
    this.wx = 0; this.wy = 0;                             // slow wander
    this.jerk = 0; this.jerkX = 0; this.jerkY = 0;
  }

  // j: jitter level (0 = steady; 1 = about one bottle-a-minute habit; up to ~3 when it gets bad)
  // erratic: how much of the shake is sudden jerks rather than steady tremor
  update(dt, j, erratic = 1) {
    this.jerk = 0;
    j = Math.max(0, j);
    const s = this.scale;
    // fast tremor speeds up and gets uneven as it gets worse
    const w = 2 * Math.PI * (this.tremorHz + 3 * j) * (0.8 + Math.random() * 0.4), zeta = 0.25;
    const std = 0.07 * j * s;                                   // cm of steady tremor
    const sig = std * Math.sqrt(4 * zeta * w * w * w);
    const n = Math.ceil(dt / (1 / 120));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      this.vx += (-w * w * this.x - 2 * zeta * w * this.vx) * h + sig * Math.sqrt(h) * gauss();
      this.vy += (-w * w * this.y - 2 * zeta * w * this.vy) * h + sig * Math.sqrt(h) * gauss();
      this.x += this.vx * h; this.y += this.vy * h;
    }
    // slow wander of the whole hand
    const ws = 0.12 * j * s;
    this.wx += -1.5 * this.wx * dt + ws * Math.sqrt(3 * dt) * gauss();
    this.wy += -1.5 * this.wy * dt + ws * Math.sqrt(3 * dt) * gauss();
    // jerks: rare at first, then several a second
    const rate = j > 0 ? erratic * 0.9 * Math.pow(j, 1.6) : 0;
    if (Math.random() < rate * dt) {
      const a = Math.random() * Math.PI * 2;
      const mag = (0.35 + Math.random() * 0.9) * j * s;          // cm/s of sudden flick, scaled below
      this.jerkX = Math.cos(a); this.jerkY = Math.sin(a) * 0.8;
      this.vx += this.jerkX * mag * w * 0.9;
      this.vy += this.jerkY * mag * w * 0.9;
      this.jerk = mag;
    }
    return this;
  }

  // a one-off knock (a burp, say), in cm
  bump(mag) {
    const a = Math.random() * Math.PI * 2, w = 2 * Math.PI * this.tremorHz;
    this.vx += Math.cos(a) * mag * this.scale * w; this.vy += Math.sin(a) * mag * this.scale * w * 0.8;
  }

  get ox() { return this.x + this.wx; }
  get oy() { return this.y + this.wy; }
}

function gauss() { let n = 0; for (let i = 0; i < 4; i++) n += Math.random() - 0.5; return n * 1.73; }
