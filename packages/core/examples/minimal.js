import { FixedClock, SceneDocument, Spring, createStore, orderSystems } from '../src/index.js';

const clock = new FixedClock({ hz: 60 });
const spring = new Spring(4, 0.7, 0);
const steps = clock.advance(0.05, (dt) => {
  spring.advance(dt, 1);
});

const store = createStore('demo', 1);
store.write('score', 42);

const ordered = orderSystems([
  { id: 'render', requires: ['sim'] },
  { id: 'sim' },
]);

const doc = new SceneDocument({ nodes: [{ id: 'root', x: 0 }] });
doc.change((d) => { d.nodes[0].x = 5; });
doc.undo();

console.log({ steps, springValue: spring.value.toFixed(4), score: store.read('score'), ordered: ordered.map((s) => s.id), nodeX: doc.value.nodes[0].x });
