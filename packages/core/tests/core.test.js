import test from 'node:test';
import assert from 'node:assert/strict';
import {
  Events,
  FixedClock,
  SceneDocument,
  Scope,
  Spring,
  aim,
  clamp,
  createGame,
  createMemoryStorage,
  createStore,
  damp,
  dist,
  lerp,
  mixAngle,
  orderSystems,
  rng,
  smoothstep,
  turn,
  uniqueIds,
  valueIn,
  wrap,
} from '../src/index.js';

test('FixedClock steps deterministically and clamps runaway delta', () => {
  const clock = new FixedClock({ hz: 60, maxSteps: 4, maxDelta: 0.1 });
  let ticks = 0;
  const steps = clock.advance(0.5, (_dt, tick) => {
    ticks = tick;
  });
  assert.equal(steps, 4);
  assert.equal(ticks, 4);
  assert.ok(clock.dropped > 0.4);
  assert.ok(clock.alpha >= 0 && clock.alpha < 1);
});

test('Events supports on, once, unsubscribe, and clear', () => {
  const bus = new Events();
  const seen = [];
  const off = bus.on('hit', (v) => seen.push(`on:${v}`));
  bus.once('hit', (v) => seen.push(`once:${v}`));
  bus.emit('hit', 1);
  bus.emit('hit', 2);
  off();
  bus.emit('hit', 3);
  assert.deepEqual(seen, ['on:1', 'once:1', 'on:2']);
  bus.clear();
});

test('Scope disposes LIFO and is idempotent', () => {
  const order = [];
  const scope = new Scope();
  scope.defer(() => order.push('first'));
  scope.use({ dispose: () => order.push('second') });
  scope.dispose();
  scope.dispose();
  assert.deepEqual(order, ['second', 'first']);
  assert.throws(() => scope.defer(() => {}), /disposed/);
});

test('createStore uses injected storage adapter without touching globals', () => {
  const storage = createMemoryStorage();
  const store = createStore('game', 2, storage);
  assert.equal(store.write('best', { score: 99 }), true);
  assert.deepEqual(store.read('best'), { score: 99 });
  assert.equal(storage.getItem('af2:game:2:best'), '{"score":99}');
  assert.equal(store.remove('best'), true);
  assert.equal(store.read('best', 'fallback'), 'fallback');

  const nullStore = createStore('mem', 1, null);
  assert.equal(nullStore.write('k', 7), false);
  assert.equal(nullStore.read('k'), 7);
});

test('orderSystems sorts dependencies and rejects cycles', () => {
  const ordered = orderSystems([
    { id: 'render', requires: ['physics'] },
    { id: 'physics', requires: ['input'] },
    { id: 'input' },
  ]);
  assert.deepEqual(ordered.map((s) => s.id), ['input', 'physics', 'render']);
  assert.throws(
    () => orderSystems([{ id: 'a', requires: ['b'] }, { id: 'b', requires: ['a'] }]),
    /Circular dependency/,
  );
});

test('math helpers and deterministic rng', () => {
  assert.equal(clamp(5, 0, 3), 3);
  assert.equal(lerp(10, 20, 0.25), 12.5);
  assert.ok(Math.abs(wrap(Math.PI * 3) + Math.PI) < 1e-12 || Math.abs(wrap(Math.PI * 3) - Math.PI) < 1e-12);
  assert.equal(dist({ x: 0, z: 0 }, { x: 3, z: 4 }), 5);
  assert.ok(Math.abs(aim({ x: 0, z: 0 }, { x: 1, z: 0 }) - Math.PI / 2) < 1e-12);
  assert.ok(turn(0, Math.PI / 2, 0.2) === 0.2);
  assert.ok(mixAngle(0, Math.PI / 2, 0.5) > 0);
  assert.ok(damp(10, 0.1) > 0 && damp(10, 0.1) < 1);
  assert.equal(smoothstep(0, 1, 0.5), 0.5);

  const a = rng(1234);
  const b = rng(1234);
  assert.equal(a.next(), b.next());
  assert.equal(a.next(), b.next());
});

test('Spring converges stably across variable dt', () => {
  const s = new Spring(5, 0.8, 0);
  for (let i = 0; i < 60; i++) s.advance(1 / 60, 10);
  assert.ok(Math.abs(s.value - 10) < 0.05);
  s.kick(5);
  assert.ok(s.velocity > 4);
});

test('createGame runs system lifecycle and disposes cleanly', () => {
  const log = [];
  const game = createGame({
    id: 'test-game',
    state: { ticks: 0 },
    systems: [
      {
        id: 'sim',
        setup() {
          log.push('setup:sim');
          return () => log.push('cleanup:sim');
        },
        fixed(ctx) {
          ctx.state.ticks++;
        },
        render() {
          log.push('render');
        },
      },
    ],
  });
  game.advance(1 / 60);
  assert.equal(game.state.ticks, 1);
  game.pause(true);
  game.advance(1 / 60);
  assert.equal(game.state.ticks, 1);
  game.dispose();
  assert.ok(log.includes('setup:sim'));
  assert.ok(log.includes('cleanup:sim'));
});

test('SceneDocument supports transactions, undo/redo, and English validators', () => {
  const doc = new SceneDocument(
    { count: 1, items: [{ id: 'a' }] },
    (v) => {
      valueIn(v.count, 0, 10, 'count');
      uniqueIds(v.items);
      return v;
    },
  );
  doc.begin();
  doc.change((d) => { d.count = 2; });
  doc.change((d) => { d.count = 3; });
  doc.commit();
  assert.equal(doc.value.count, 3);
  assert.equal(doc.history.length, 1);
  assert.equal(doc.undo(), true);
  assert.equal(doc.value.count, 1);
  assert.equal(doc.redo(), true);
  assert.equal(doc.value.count, 3);

  assert.throws(() => doc.change((d) => { d.count = 99; }), /must be between/);
  assert.throws(() => doc.change((d) => { d.items.push({ id: 'a' }); }), /Invalid or duplicate/);
});
