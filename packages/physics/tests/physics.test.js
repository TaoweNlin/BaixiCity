import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import {
  Space,
  raySphere,
  ClothSheet,
  ClothShell,
  ActiveBody,
  ActiveBodyDriver,
  ActivePilot,
  createActiveBodyProfile,
  createRestPose,
  PHYSICS_CAPABILITIES,
} from '../src/index.js';

function makeClothGrid(cols, rows, spacing = 0.08, topY = 1.2) {
  const rest = new Float64Array(cols * rows * 3);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = (r * cols + c) * 3;
      rest[i] = (c - (cols - 1) * 0.5) * spacing;
      rest[i + 1] = topY - r * spacing;
      rest[i + 2] = 0;
    }
  }
  return rest;
}

test('Space analytic ray, sphere, capsule query, and swept movement', () => {
  const space = new Space({
    floor: 0,
    radius: 12,
    boxes: [
      { id: 'wall', x: 4, y: 0, z: 0, w: 1, h: 2.5, d: 6 },
      { id: 'rot', x: 0, y: 0, z: 5, w: 2, h: 2, d: 1, yaw: Math.PI / 4 },
      { id: 'ceil', x: -4, y: 1.5, z: 0, w: 3, h: 0.5, d: 3 },
    ],
  });

  const hit = space.ray({ x: 0, y: 1, z: 0 }, { x: 1, y: 0, z: 0 });
  assert.ok(hit);
  assert.equal(hit.body.id, 'wall');
  assert.ok(Math.abs(hit.t - 3.5) < 1e-6);
  assert.ok(Math.abs(hit.normal.x + 1) < 1e-6);

  const castHit = space.cast({ x: 0, y: 1, z: 0 }, { x: 6, y: 1, z: 0 });
  assert.ok(castHit);
  assert.equal(castHit.body.id, 'wall');

  const floorHit = space.ray({ x: 0, y: 2, z: 0 }, { x: 0, y: -1, z: 0 });
  assert.ok(floorHit);
  assert.equal(floorHit.body, null);
  assert.ok(Math.abs(floorHit.t - 2) < 1e-6);

  const sHit = raySphere({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }, { x: 0, y: 0, z: 3, radius: 0.5 });
  assert.ok(sHit);
  assert.ok(Math.abs(sHit.t - 2.5) < 1e-6);

  const capHits = space.queryCapsule(3.3, 0, 0, { radius: 0.4, height: 1.8 });
  assert.equal(capHits.length, 1);
  assert.equal(capHits[0].body.id, 'wall');
  assert.ok(capHits[0].depth > 0.19);

  // Swept move cannot tunnel through thin wall
  const actor = { x: 0, y: 0, z: 0, radius: 0.34 };
  const move = space.move(actor, { x: 8, y: 0, z: 0 });
  assert.equal(move.blocked, true);
  assert.equal(move.grounded, true);
  assert.ok(actor.x <= 3.5 - 0.34 + 1e-5);

  // Ceiling clamp
  const climber = { x: -4, y: 0, z: 0, radius: 0.3 };
  const ceilMove = space.move(climber, { x: 0, y: 2, z: 0 }, { height: 1.2 });
  assert.equal(ceilMove.ceiling, true);
  assert.ok(climber.y <= 0.3 + 1e-5);

  // Custom groundHeight
  const sloped = new Space({ groundHeight: (x) => Math.max(0, x * 0.25) });
  const hiker = { x: 0, y: 0, z: 0, radius: 0.3 };
  const hRes = sloped.move(hiker, { x: 4, y: 0, z: 0 });
  assert.equal(hRes.grounded, true);
  assert.ok(Math.abs(hiker.y - 1.0) < 1e-5);

  space.dispose();
  sloped.dispose();
  assert.equal(space.boxes.length, 0);
});

test('ClothSheet XPBD convergence, pinning, capsule collision, and dispose', () => {
  const cols = 6;
  const rows = 6;
  const rest = makeClothGrid(cols, rows, 0.08, 1.4);
  const cloth = new ClothSheet({
    cols,
    rows,
    rest,
    material: 'canvas',
    pin: 0.05,
    iterations: 4,
    frequency: 120,
    strainLimit: 0.05,
    selfDistance: 0.02,
  });

  const collider = { a: { x: 0, y: 1.0, z: 0.06 }, b: { x: 0, y: 1.2, z: 0.06 }, radius: 0.08 };
  for (let i = 0; i < 60; i++) {
    const out = cloth.step(1 / 60, rest, { wind: [0.6, 0, 2.5], colliders: [collider], floor: 0 });
    for (let j = 0; j < out.length; j++) assert.ok(Number.isFinite(out[j]));
  }
  const st = cloth.stats();
  assert.equal(st.vertices, cols * rows);
  assert.ok(st.steps >= 100);
  assert.ok(st.pinned < 1e-6, `pinned drift too large: ${st.pinned}`);
  assert.ok(st.extension < 0.08, `cloth over-stretched: ${st.extension}`);
  assert.ok(st.excursion > 0.01);

  cloth.dispose();
  const afterDispose = cloth.step(1 / 60, rest);
  assert.equal(afterDispose.length, cols * rows * 3);
});

test('ClothShell angular heightfield update, push, bridge, and dispose', () => {
  const sectors = 16;
  const rings = 3;
  const verts = [];
  const idx = [];
  for (let r = 0; r < rings; r++) {
    const y = 0.65 + r * 0.15;
    const rad = 0.2 + r * 0.05;
    for (let s = 0; s < sectors; s++) {
      const a = (s / sectors) * Math.PI * 2;
      verts.push(Math.cos(a) * rad, y, Math.sin(a) * rad);
    }
  }
  for (let r = 0; r < rings - 1; r++) {
    for (let s = 0; s < sectors; s++) {
      const n = (s + 1) % sectors;
      const i0 = r * sectors + s;
      const i1 = r * sectors + n;
      const i2 = (r + 1) * sectors + s;
      const i3 = (r + 1) * sectors + n;
      idx.push(i0, i1, i2, i1, i3, i2);
    }
  }
  const shell = new ClothShell(idx, rings * sectors, { cx: 0, cz: 0, bottom: 0.6, bands: 48, sectors: 32, step: 0.01 });
  shell.update(verts);
  const measured = shell.radius(0.25, 0.8, 0);
  assert.ok(measured > 0.18 && measured < 0.35);

  const outer = new Float32Array([0.05, 0.8, 0.0, 0.06, 0.8, 0.02]);
  const hits = shell.push(outer, 0, 2, 0.01);
  assert.ok(hits > 0);
  assert.ok(Math.hypot(outer[0], outer[2]) > 0.2);

  shell.bridge(outer, [0, 1, 0], 0, 0.005);
  assert.ok(Number.isFinite(outer[0]));

  shell.dispose();
  assert.equal(shell.radius(0.25, 0.8, 0), 0);
});

test('ActiveBody 17-node XPBD preserves bone lengths <1e-3 under impulse, knockdown, and recovery', () => {
  for (const scale of [0.95, 1.15]) {
    const profile = createActiveBodyProfile({ id: `test-${scale}`, scale });
    const groundY = 0.25;
    const body = new ActiveBody({ profile, groundHeight: () => groundY });
    const rest = createRestPose(profile);

    const actor = {
      id: `u-${scale}`,
      kind: 'standard',
      x: 0,
      y: groundY,
      z: 0,
      yaw: 0,
      size: 1,
      hp: 100,
      act: 'hurt',
      life: 1,
      broken: 10,
      blows: [{ seq: 1, at: 0.9, angle: 0.4, amplitude: 1.5, heavy: true, slash: 1 }],
    };

    // Phase 1: Impact while standing
    let pose = rest;
    for (let i = 0; i < 30; i++) {
      actor.life += 1 / 60;
      pose = body.step(actor, rest, 1 / 60);
      assert.ok(Number.isFinite(pose.base.y));
      assert.ok(body.maxPoseBoneError(pose) < 1e-3, `impact bone err=${body.maxPoseBoneError(pose)}`);
    }
    assert.ok(body.applied >= 1);

    // Phase 2: Knockdown (free fall)
    actor.hp = 0;
    actor.act = 'ko';
    for (let i = 0; i < 90; i++) {
      actor.life += 1 / 60;
      actor.downTime = i / 60;
      pose = body.step(actor, rest, 1 / 60);
      assert.ok(Number.isFinite(pose.head.y));
      assert.ok(body.maxPoseBoneError(pose) < 1e-3, `fall bone err=${body.maxPoseBoneError(pose)}`);
    }
    assert.equal(body.free, true);
    // Floor contact respected
    for (const node of body.b) {
      assert.ok(node.p.y >= groundY + node.r - 1e-4, `node penetrated floor: ${node.p.y} < ${groundY + node.r}`);
    }

    // Phase 3: Recovery
    actor.hp = 50;
    actor.act = 'idle';
    actor.broken = 0;
    body.recover(0.4);
    for (let i = 0; i < 60; i++) {
      actor.life += 1 / 60;
      pose = body.step(actor, rest, 1 / 60);
      assert.ok(Number.isFinite(pose.base.y));
      assert.ok(body.maxPoseBoneError(pose) < 1e-3, `recovery bone err=${body.maxPoseBoneError(pose)}`);
    }
    assert.equal(body.free, false);

    body.dispose();
  }
});

test('ActiveBodyDriver interpolation and ActivePilot residual solve', () => {
  const profile = createActiveBodyProfile({ scale: 1 });
  const rest = createRestPose(profile);
  const driver = new ActiveBodyDriver({ sample: () => rest }, { profile, groundHeight: () => 0 });
  const actor = { id: 'd1', x: 0, y: 0, z: 0, yaw: 0, size: 1, hp: 100, act: 'hurt', life: 1, broken: 6, seq: 1, t: 0 };
  driver.advance(actor, 1, 0);
  actor.life += 1 / 60;
  driver.advance(actor, 2, 1 / 60);
  const disp = driver.display(actor, 0.5);
  assert.ok(disp.pose);
  assert.ok(driver.body.maxPoseBoneError(disp.pose) < 1e-3);
  driver.dispose();

  const pilot = new ActivePilot({ thigh: profile.bones.thigh, shin: profile.bones.shin });
  const pPose = createRestPose(profile);
  const handTargets = [
    { point: pPose.a.hand.clone(), pole: new Vector3(0, 0, -1), away: 0.5, close: 1 },
    { point: pPose.o.hand.clone(), pole: new Vector3(0, 0, -1), away: 0.5, close: 1 },
  ];
  pilot.solve(pPose, handTargets, 1 / 60, {
    enabled: true,
    yaw: 0,
    vx: 2,
    vy: 0,
    vz: 1,
    ground: true,
    strike: { x: 1, z: 0, speed: 5 },
    near: [],
  });
  assert.ok(pilot.live);
  assert.ok(pilot.stagger > 0);
  assert.ok(Number.isFinite(pPose.chest.y));
  pilot.dispose();
});

test('PHYSICS_CAPABILITIES honestly reports future-plan features', () => {
  assert.equal(PHYSICS_CAPABILITIES.general3DRigidBody, 'future-plan');
  assert.equal(PHYSICS_CAPABILITIES.continuousCollisionDetection, 'future-plan');
  assert.equal(PHYSICS_CAPABILITIES.activeRagdoll17, 'implemented');
});
