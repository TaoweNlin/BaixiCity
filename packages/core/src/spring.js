// Closed-form spring update. Angular and linear channels use the same
// integrator and remain stable across variable render frame intervals.
export class Spring {
  constructor(frequency = 6, damping = 0.72, value = 0) {
    if (!(frequency > 0 && damping >= 0 && Number.isFinite(frequency + damping + value))) {
      throw new RangeError('Invalid spring parameters');
    }
    this.frequency = frequency;
    this.damping = damping;
    this.reset(value);
  }

  reset(v = 0) {
    this.value = v;
    this.velocity = 0;
  }

  kick(impulse) {
    this.velocity += impulse;
  }

  advance(dt, target = 0) {
    if (!(dt >= 0 && Number.isFinite(dt + target))) {
      throw new RangeError('Invalid spring dt or target');
    }
    const x = this.value - target;
    const v = this.velocity;
    const omega = 2 * Math.PI * this.frequency;
    const k = this.damping * omega;
    const m = k * k - omega * omega;
    let c;
    let s;
    if (Math.abs(m) < 1e-8) {
      c = Math.exp(-k * dt);
      s = c * dt;
    } else if (m < 0) {
      const h = Math.sqrt(-m);
      const e = Math.exp(-k * dt);
      c = e * Math.cos(h * dt);
      s = (e * Math.sin(h * dt)) / h;
    } else {
      const h = Math.sqrt(m);
      const u = Math.exp((-k + h) * dt);
      const w = Math.exp((-k - h) * dt);
      c = (u + w) * 0.5;
      s = (u - w) / (2 * h);
    }
    this.value = target + x * c + (v + k * x) * s;
    this.velocity = v * c - (k * v + omega * omega * x) * s;
    return this.value;
  }
}
