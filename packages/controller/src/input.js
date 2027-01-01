import { Scope, clamp } from '@arcforge2/core';

export function stick(x, z, dead = 0.14) {
  const n = Math.hypot(x, z);
  if (n <= dead || !n) return [0, 0];
  const f = clamp((n - dead) / (1 - dead), 0, 1) / n;
  return [x * f, z * f];
}

export function relativeMove(x, z, face, speed = 1) {
  const f = Math.max(1, Math.hypot(x, z) / Math.max(0.00001, speed));
  const sn = Math.sin(face);
  const cs = Math.cos(face);
  return {
    x: (z * sn - x * cs) / f,
    z: (z * cs + x * sn) / f,
    face,
  };
}

/**
 * Union across devices. Releasing one binding does not cancel another.
 * A press and release between simulation ticks are both observable once.
 */
export class Buttons {
  constructor() {
    this.inputs = new Map();
    this.held = 0;
    this.down = 0;
    this.up = 0;
  }

  set(source, bits) {
    const prev = this.held;
    if (bits) this.inputs.set(source, bits);
    else this.inputs.delete(source);
    this.held = 0;
    for (const mask of this.inputs.values()) this.held |= mask;
    this.down |= this.held & ~prev;
    this.up |= prev & ~this.held;
  }

  read() {
    const sample = { held: this.held, press: this.down, release: this.up };
    this.down = 0;
    this.up = 0;
    return sample;
  }

  reset() {
    this.inputs.clear();
    this.held = 0;
    this.down = 0;
    this.up = 0;
  }
}

/**
 * Bind action names to KeyboardEvent.code, Mouse0.., Pad0.. or touch controls.
 * The same packet works for a live device, an AI controller or a replay.
 *
 * Safety contract: `allowPointerLock` defaults to `false`.
 * Pointer Lock is NEVER requested unless explicitly opted in.
 */
export class Input extends Buttons {
  constructor({
    bindings = {},
    enabled = () => true,
    onBlur = () => {},
    onDevice = () => {},
    sensitivity = 1,
    allowPointerLock = false,
  } = {}) {
    super();
    this.scope = new Scope();
    this.enabled = enabled;
    this.onBlur = onBlur;
    this.onDevice = onDevice;
    this.device = 'keyboard';
    this.sensitivity = sensitivity;
    this.allowPointerLock = Boolean(allowPointerLock);
    this.lockOnClick = false;
    this.locked = false;
    this.touchMove = [0, 0];
    this.padMove = [0, 0];
    this.padLook = [0, 0];
    this.dx = 0;
    this.dy = 0;
    this.actions = {};
    this.map = {};
    const names = Object.keys(bindings);
    if (names.length > 31) throw new RangeError('Maximum 31 actions per mapping');
    for (const [i, name] of names.entries()) {
      const bit = 1 << i;
      this.actions[name] = bit;
      for (const key of [bindings[name]].flat()) {
        this.map[key] = (this.map[key] || 0) | bit;
      }
    }
  }

  deviceUsed(type) {
    if (this.device !== type) {
      this.device = type;
      this.onDevice(type);
    }
  }

  key(code, pressed, type = 'keyboard') {
    const bits = this.map[code];
    if (!bits) return;
    if (pressed && !this.enabled()) return;
    if (pressed && !this.inputs.has(code)) this.deviceUsed(type);
    this.set(code, pressed ? bits : 0);
  }

  look(dx, dy, device = 'keyboard') {
    if (!this.enabled() || !(dx || dy)) return;
    this.deviceUsed(device);
    this.dx += dx;
    this.dy += dy;
  }

  attach(
    canvas,
    {
      stickZone,
      knob,
      buttons = [],
      allowPointerLock = this.allowPointerLock,
      lock = false,
      win = globalThis.window,
      doc = globalThis.document,
    } = {},
  ) {
    if (this.canvas) throw new Error('Input already attached');
    this.canvas = canvas;
    this._doc = doc;
    this.allowPointerLock = Boolean(allowPointerLock);
    this.lockOnClick = this.allowPointerLock && Boolean(lock);

    const on = this.scope.listen.bind(this.scope);
    const blur = () => {
      this.reset();
      this.onBlur();
    };

    if (win) {
      on(win, 'blur', blur);
      on(win, 'keydown', (e) => {
        const ownControl = e.code === 'ControlLeft' || e.code === 'ControlRight';
        if (
          (e.ctrlKey && !ownControl) ||
          e.metaKey ||
          e.altKey ||
          !this.enabled() ||
          !this.map[e.code] ||
          e.target?.matches?.('input,textarea,select,[contenteditable=true]')
        ) {
          return;
        }
        e.preventDefault?.();
        if (!e.repeat) this.key(e.code, true);
      });
      on(win, 'keyup', (e) => this.key(e.code, false));
      on(
        win,
        'mouseup',
        (e) => {
          if (!e.sourceCapabilities?.firesTouchEvents) this.key('Mouse' + e.button, false);
        },
        true,
      );
      on(win, 'pointercancel', (e) => {
        if (e.pointerType === 'mouse') this.releaseMouse();
      });
      on(win, 'mousemove', (e) => {
        if (e.sourceCapabilities?.firesTouchEvents) return;
        if (this.locked || e.target === canvas) this.look(e.movementX || 0, e.movementY || 0);
      });
    }

    if (doc) {
      on(doc, 'visibilitychange', () => {
        if (doc.hidden) blur();
      });
      on(doc, 'pointerlockchange', () => {
        const was = this.locked;
        this.locked = doc.pointerLockElement === canvas;
        if (was && !this.locked && this.enabled()) blur();
      });
    }

    on(canvas, 'contextmenu', (e) => e.preventDefault?.());
    on(canvas, 'mousedown', (e) => {
      if (!this.enabled() || e.sourceCapabilities?.firesTouchEvents) return;
      this.key('Mouse' + e.button, true);
      if (this.allowPointerLock && this.lockOnClick && !this.locked) this.lock();
    });
    on(canvas, 'pointerdown', (e) => {
      if (e.pointerType !== 'touch' || !this.enabled()) return;
      e.preventDefault?.();
      this.deviceUsed('touch');
      canvas.setPointerCapture?.(e.pointerId);
      if (!this.drag) this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    });
    on(canvas, 'pointermove', (e) => {
      if (e.pointerType !== 'touch') return;
      const drag = this.drag;
      if (drag?.id !== e.pointerId) return;
      this.look((e.clientX - drag.x) * 2.4, (e.clientY - drag.y) * 2.4, 'touch');
      drag.x = e.clientX;
      drag.y = e.clientY;
    });
    on(canvas, 'lostpointercapture', (e) => {
      if (this.drag?.id === e.pointerId) this.drag = null;
    });

    if (stickZone) {
      this.knob = knob;
      const drag = (e) => {
        if (this.touchId !== e.pointerId) return;
        const r = stickZone.getBoundingClientRect();
        const size = r.width * 0.39;
        const x = (e.clientX - r.left - r.width * 0.5) / size;
        const z = (r.top + r.height * 0.5 - e.clientY) / size;
        this.touchMove = stick(x, z, 0.09);
        if (knob) {
          knob.style.transform = `translate(${this.touchMove[0] * size}px,${-this.touchMove[1] * size}px)`;
        }
      };
      on(stickZone, 'pointerdown', (e) => {
        if (!this.enabled()) return;
        e.preventDefault?.();
        this.deviceUsed('touch');
        this.touchId = e.pointerId;
        stickZone.setPointerCapture?.(e.pointerId);
        drag(e);
      });
      on(stickZone, 'pointermove', drag);
      on(stickZone, 'lostpointercapture', (e) => {
        if (this.touchId !== e.pointerId) return;
        this.touchId = null;
        this.touchMove = [0, 0];
        if (knob) knob.style.transform = '';
      });
    }

    for (const el of buttons) {
      const mask = this.actions[el.dataset.action];
      if (!mask) throw new Error('Unbound touch action ' + el.dataset.action);
      on(el, 'pointerdown', (e) => {
        if (!this.enabled()) return;
        e.preventDefault?.();
        el.setPointerCapture?.(e.pointerId);
        this.deviceUsed('touch');
        if (el.hasAttribute('data-toggle')) {
          const key = 'Toggle' + el.dataset.action;
          const down = !this.inputs.has(key);
          this.set(key, down ? mask : 0);
          el.classList.toggle('down', down);
        } else {
          this.set('Touch' + e.pointerId, mask);
          el.classList.add('down');
          if (el.hasAttribute('data-drag-look')) {
            this.buttonLook = { id: e.pointerId, x: e.clientX, y: e.clientY };
          }
        }
      });
      on(el, 'pointermove', (e) => {
        const d = this.buttonLook;
        if (d?.id !== e.pointerId) return;
        this.look((e.clientX - d.x) * 2.4, (e.clientY - d.y) * 2.4, 'touch');
        d.x = e.clientX;
        d.y = e.clientY;
      });
      on(el, 'lostpointercapture', (e) => {
        if (this.buttonLook?.id === e.pointerId) this.buttonLook = null;
        if (!el.hasAttribute('data-toggle')) {
          this.set('Touch' + e.pointerId, 0);
          el.classList.remove('down');
        }
      });
      on(el, 'contextmenu', (e) => e.preventDefault?.());
    }

    this.buttons = buttons;
    if (globalThis.matchMedia?.('(pointer:coarse)')?.matches) this.deviceUsed('touch');
    return this;
  }

  releaseMouse() {
    for (const name of [...this.inputs.keys()]) {
      if (name.startsWith('Mouse')) this.set(name, 0);
    }
  }

  /**
   * Request Pointer Lock only when `allowPointerLock` was explicitly opted in.
   */
  lock() {
    if (!this.allowPointerLock) return false;
    if (!this.canvas || this.locked || this.device === 'touch' || this.device === 'pad' || !this.enabled()) {
      return false;
    }
    try {
      this.canvas.requestPointerLock?.()?.catch?.(() => {});
      return true;
    } catch {
      return false;
    }
  }

  unlock() {
    const doc = this._doc ?? globalThis.document;
    if (this.canvas && doc && doc.pointerLockElement === this.canvas) {
      doc.exitPointerLock?.();
    }
    this.locked = false;
  }

  latchPad(pad = globalThis.navigator?.getGamepads?.()?.find((g) => g?.connected)) {
    this.menuHeld = pad?.buttons.map((b) => b.pressed || b.value > 0.33) ?? [];
  }

  poll(pad = globalThis.navigator?.getGamepads?.()?.find((g) => g?.connected)) {
    if (!this.enabled()) return;
    this.pad = pad;
    this.padMove = pad ? stick(pad.axes[0] || 0, -(pad.axes[1] || 0), 0.16) : [0, 0];
    this.padLook = pad ? stick(pad.axes[2] || 0, pad.axes[3] || 0, 0.14) : [0, 0];
    if (this.padMove.some(Boolean) || this.padLook.some(Boolean)) this.deviceUsed('pad');
    for (let i = 0; i < Math.max(this.padCount || 0, pad?.buttons.length || 0); i++) {
      const b = pad?.buttons[i];
      const held = !!b && (b.pressed || b.value > 0.33);
      if (this.menuHeld?.[i]) {
        if (!held) this.menuHeld[i] = false;
        continue;
      }
      this.key('Pad' + i, held, 'pad');
    }
    this.padCount = pad?.buttons.length || 0;
  }

  rumble(strength = 0.4, ms = 75) {
    if (this.device === 'pad') {
      try {
        this.pad?.vibrationActuator
          ?.playEffect('dual-rumble', {
            duration: ms,
            strongMagnitude: strength * 0.52,
            weakMagnitude: strength,
          })
          ?.catch?.(() => {});
      } catch {
        // Ignore unsupported rumble errors.
      }
    }
  }

  sample(dt = 1 / 60) {
    const data = this.read();
    const a = this.actions;
    const active = (name) => Number(!!(data.held & (a[name] || 0)));
    const x = active('right') - active('left') + this.touchMove[0] + this.padMove[0];
    const z = active('forward') - active('back') + this.touchMove[1] + this.padMove[1];
    const len = Math.max(1, Math.hypot(x, z));
    const dx = this.dx + (this.padLook[0] * 1100 + (active('lookRight') - active('lookLeft')) * 800) * dt;
    const dy = this.dy + (this.padLook[1] * 850 + (active('lookDown') - active('lookUp')) * 560) * dt;
    this.dx = 0;
    this.dy = 0;
    return {
      ...data,
      x: x / len,
      z: z / len,
      dx: dx * this.sensitivity,
      dy: dy * this.sensitivity,
    };
  }

  reset() {
    super.reset();
    this.touchMove = [0, 0];
    this.padMove = [0, 0];
    this.padLook = [0, 0];
    this.buttonLook = null;
    this.drag = null;
    this.touchId = null;
    this.dx = 0;
    this.dy = 0;
    if (this.knob) this.knob.style.transform = '';
    for (const b of this.buttons || []) b.classList.remove('down');
  }

  dispose() {
    this.scope.dispose();
    this.reset();
    this.unlock();
    this.canvas = null;
    this._doc = null;
    this.buttons = null;
    this.knob = null;
    this.pad = null;
  }
}
