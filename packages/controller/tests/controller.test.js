import test from 'node:test';
import assert from 'node:assert/strict';
import {
  Buttons,
  Input,
  stick,
  relativeMove,
  ShoulderCamera,
  ChaseCamera,
  basis,
  traceAim,
  createMoveLibrary,
  hit,
  frameAt,
  displacement,
  swept,
  inCancelWindow,
  ComboPlayer,
  createParryRules,
  uiRoot,
  createControllerSystem,
} from '../src/index.js';

function createEventTarget() {
  const listeners = new Map();
  return {
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      listeners.get(type)?.delete(fn);
    },
    dispatch(type, event = {}) {
      for (const fn of [...(listeners.get(type) || [])]) fn(event);
    },
    listenerCount(type) {
      return listeners.get(type)?.size ?? 0;
    },
  };
}

test('Buttons bitmask union and press/release edge latching', () => {
  const b = new Buttons();
  b.set('KeyW', 1);
  b.set('ArrowUp', 1);
  b.set('KeyW', 0);
  const s1 = b.read();
  assert.equal(s1.held, 1, 'ArrowUp keeps bit held after KeyW release');
  assert.equal(s1.press, 1);
  assert.equal(s1.release, 0);

  // Press and release between ticks are both observable once
  b.set('KeyJ', 2);
  b.set('KeyJ', 0);
  const s2 = b.read();
  assert.equal(s2.held, 1);
  assert.equal(s2.press, 2);
  assert.equal(s2.release, 2);
});

test('stick deadzone and relativeMove math', () => {
  assert.deepEqual(stick(0.05, 0.05, 0.14), [0, 0]);
  const [sx, sz] = stick(1, 0, 0.2);
  assert.ok(Math.abs(sx - 1) < 1e-6 && Math.abs(sz) < 1e-6);

  const mv = relativeMove(0, 1, Math.PI / 2, 1);
  assert.ok(Math.abs(mv.x - 1) < 1e-6 && Math.abs(mv.z) < 1e-6);
});

test('Input defaults to allowPointerLock: false and never requests Pointer Lock unless opted in', () => {
  let lockCalls = 0;
  const canvas = {
    ...createEventTarget(),
    requestPointerLock() {
      lockCalls++;
      return Promise.resolve();
    },
    setPointerCapture() {},
  };
  const win = createEventTarget();
  const doc = { ...createEventTarget(), hidden: false, pointerLockElement: null, exitPointerLock() {} };

  const input = new Input({
    bindings: { forward: 'KeyW', fire: 'Mouse0' },
  });
  assert.equal(input.allowPointerLock, false);
  // Even passing lock: true without allowPointerLock: true must NOT lock
  input.attach(canvas, { lock: true, win, doc });
  assert.equal(input.lockOnClick, false);
  canvas.dispatch('mousedown', { button: 0 });
  assert.equal(input.lock(), false);
  assert.equal(lockCalls, 0);

  const sample = input.sample();
  assert.equal(sample.held, input.actions.fire);
  assert.equal(win.listenerCount('keydown'), 1);

  input.dispose();
  assert.equal(win.listenerCount('keydown'), 0);
  assert.equal(canvas.listenerCount('mousedown'), 0);

  // Explicit opt-in allows Pointer Lock
  const optIn = new Input({ bindings: { fire: 'Mouse0' }, allowPointerLock: true });
  optIn.attach(canvas, { lock: true, win, doc });
  canvas.dispatch('mousedown', { button: 0 });
  assert.equal(lockCalls, 1);
  optIn.dispose();
});

test('ShoulderCamera obstacle avoidance, predictive clearance, spring impulses, interpolation, and traceAim', () => {
  const cam = new ShoulderCamera({ yaw: 0, pitch: 0, distance: 3.5, offset: 0.7 });
  const openProbe = { cast: () => null, ray: () => null, hasUpcomingBoxes: false };

  cam.update(openProbe, { x: 0, y: 0, z: 0 }, 1 / 60);
  const openArm = cam.arm;
  assert.ok(openArm > 3.0);

  // Immediate contraction against wall hit
  const wallProbe = {
    cast: (_a, _b) => ({ t: 1.2, point: { x: 0, y: 1.48, z: -1.2 }, normal: { x: 0, y: 0, z: 1 } }),
    ray: () => ({ t: 1.2, point: { x: 0, y: 1.48, z: -1.2 }, normal: { x: 0, y: 0, z: 1 }, body: 'wall' }),
    hasUpcomingBoxes: true,
  };
  cam.update(wallProbe, { x: 0, y: 0, z: 0, vx: 0, vz: 3 }, 1 / 60);
  assert.ok(cam.arm <= 1.2, `Expected immediate arm pull-in, got ${cam.arm}`);

  // Spring impulse & shoulder swap
  cam.swap();
  cam.impulse(1);
  cam.land(5);
  cam.update(openProbe, { x: 0, y: 0, z: 0 }, 1 / 60);
  assert.ok(Number.isFinite(cam.position.x + cam.position.y + cam.position.z));
  const mid = cam.sample(0.5);
  assert.ok(Number.isFinite(mid.arm) && Number.isFinite(mid.lens));

  // traceAim corner parallax obstruction check
  const { forward } = basis(0, 0);
  const target = { x: 0, y: 1.5, z: 10, radius: 0.5, active: true };
  const aimClear = traceAim(openProbe, { position: { x: 0, y: 1.5, z: 0 }, forward }, { x: 0, y: 1.5, z: 1 }, [target]);
  assert.equal(aimClear.blocked, false);
  assert.equal(aimClear.target, target);

  const cornerBlocked = {
    ray: () => null,
    cast: () => ({ t: 2, point: { x: 0, y: 1.5, z: 3 }, normal: { x: 0, y: 0, z: -1 }, body: 'pillar' }),
  };
  const aimBlocked = traceAim(cornerBlocked, { position: { x: 0, y: 1.5, z: 0 }, forward }, { x: 0.7, y: 1.5, z: 1 }, [target]);
  assert.equal(aimBlocked.blocked, true);
  assert.equal(aimBlocked.target, null);
  assert.equal(aimBlocked.selected, target);
  assert.equal(aimBlocked.cover, 'pillar');

  cam.dispose();
  assert.equal(cam.position, null);
});

test('ChaseCamera orbit, 13-direction avoidance sweep, floor clearance, and dispose', () => {
  let lookedAt = null;
  const mockCam = {
    fov: 54,
    aspect: 16 / 9,
    far: 1000,
    position: { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } },
    lookAt(x, y, z) { lookedAt = { x, y, z }; },
    rotateZ() {},
    updateProjectionMatrix() {},
  };

  // Block directly behind camera (z < 0 when yaw=0), leave pitch-up / sides open
  const avoidProbe = {
    cast(a, b) {
      const len = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
      if (Math.abs(b.x - a.x) < 0.5 && b.y < 2.2) {
        return { t: Math.min(0.4, len), point: { x: a.x, y: a.y, z: a.z - 0.4 }, normal: { x: 0, y: 0, z: 1 } };
      }
      return null;
    },
    sampleFloor: () => 0,
  };

  const chase = new ChaseCamera(mockCam, avoidProbe, { initialYaw: 0, initialLength: 4 });
  chase.read(1 / 60, { dx: 0, dy: 0, dz: 0, manual: true }, { status: 'free' });
  const res = chase.aim(1 / 60, { x: 0, y: 0, z: 0, yaw: 0, speed: 0, grounded: true, status: 'free' });
  assert.ok(res.arm > 0.5, 'Avoidance sweep should find an alternate angle with more clearance');
  assert.ok(res.position.y >= 0.21, 'Floor clearance must be enforced');
  assert.ok(lookedAt !== null);

  // Wing-span framing fit
  chase.view.wing = [{ x: -3, y: 2, z: 0 }, { x: 3, y: 2, z: 0 }];
  const airRes = chase.aim(1 / 60, { x: 0, y: 2, z: 0, yaw: 0, speed: 20, status: 'air', air: { mode: 'glide' } });
  assert.ok(airRes.arm > 4, 'Glide wing framing should pull back to fit wingspan');

  chase.dispose();
  assert.equal(chase.view.wing, null);
});

test('Combat library, timeline, cancel windows, hitstop, swept hit dedup, and parry rules', () => {
  const lib = createMoveLibrary();
  lib.move(
    'slash1',
    'Slash 1',
    20,
    'slash_a',
    [[0, 0], [10, 0.5], [20, 1]],
    [[2, 10, 1.2]],
    [hit(4, 9, 2.6, 140, 20, 8), hit(12, 16, 2.6, 140, 25, 10)],
    {
      link: 'slash2',
      chain: 11,
      block: 10,
      warning: true,
      flashLead: 10,
      cancelWindows: [{ name: 'evade', start: 8, end: 18 }],
    },
  );
  lib.move(
    'slash2',
    'Slash 2',
    18,
    'slash_b',
    [[0, 0], [18, 1]],
    [[2, 8, 1.0]],
    [hit(5, 10, 2.8, 160, 30, 12)],
  );
  const moves = lib.finish();

  assert.equal(frameAt(moves.slash1, 5), 0.25);
  assert.ok(displacement(moves.slash1, 5) > 0);
  assert.equal(inCancelWindow(moves.slash1, 9, 'evade'), true);
  assert.equal(inCancelWindow(moves.slash1, 3, 'evade'), false);
  assert.equal(swept({ x: 0, y: 0, z: 0, yaw: 0, size: 1 }, { x: 0, y: 0, z: 1.5, radius: 0.4 }, moves.slash1.windows[0], 6), true);
  assert.equal(swept({ x: 0, y: 0, z: 0, yaw: 0, size: 1 }, { x: 0, y: 0, z: -2.0, radius: 0.4 }, moves.slash1.windows[0], 6), false);

  const player = new ComboPlayer(moves, 'slash1');
  const actor = { x: 0, y: 0, z: 0, yaw: 0, size: 1 };
  const target = { id: 'e1', x: 0, y: 0, z: 1.5, radius: 0.4 };
  const hits = [];

  player.press(6);
  for (let i = 0; i < 18; i++) {
    player.advance(actor, [target], (ev) => {
      hits.push(ev);
      if (hits.length === 1) player.hitstop(2);
    });
  }
  // Target should be hit exactly once per window (window 0 and window 1)
  assert.equal(hits.length, 2);
  assert.equal(hits[0].index, 0);
  assert.equal(hits[1].index, 1);

  // Chain cancel into slash2
  player.press(6);
  player.advance(actor, [target]);
  assert.equal(player.current.id, 'slash2');

  // Parry rules
  const parry = createParryRules(moves);
  const enemy = { id: 'e1', seq: 1, act: 'slash1', t: 2, hp: 100, size: 1, x: 0, y: 0, z: 2, yaw: Math.PI };
  const hero = { id: 'p1', hp: 100, radius: 0.4, x: 0, y: 0, z: 0, stamina: 50, guardCD: 0, act: null, t: 0 };
  const cue = parry.incoming({ units: [enemy] }, hero);
  assert.ok(cue && cue.near && cue.ix === 0);
  assert.equal(parry.canArm(hero, cue), true);

  player.dispose();
  assert.equal(player.current, null);
});

test('createControllerSystem and uiRoot lifecycle', () => {
  const sys = createControllerSystem({
    bindings: { forward: 'KeyW' },
    cameraMode: 'shoulder',
  });
  assert.equal(sys.input.allowPointerLock, false);
  sys.dispose();

  // Minimal DOM mock for uiRoot
  const origDoc = globalThis.document;
  try {
    let removed = false;
    const labelEl = { textContent: '' };
    const rootEl = {
      querySelector: (sel) => (sel === '[data-ref="score"]' ? labelEl : null),
      querySelectorAll: () => [labelEl],
      remove: () => { removed = true; },
    };
    const hostEl = { appended: null, append(el) { this.appended = el; } };
    globalThis.document = {
      createElement: () => ({
        innerHTML: '',
        content: { children: [rootEl], firstElementChild: rootEl },
      }),
    };
    const ui = uiRoot('<div><span data-ref="score">0</span></div>', hostEl);
    ui.text('score', 42);
    assert.equal(labelEl.textContent, '42');
    ui.dispose();
    assert.equal(removed, true);
  } finally {
    globalThis.document = origDoc;
  }
});
