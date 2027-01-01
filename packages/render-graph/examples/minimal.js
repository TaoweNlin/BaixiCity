import { RenderGraph, DebugInspector } from '../src/index.js';

export function buildMinimalGraph(engine) {
  const graph = new RenderGraph(engine);

  graph
    .addPass({
      id: 'scene-color',
      kind: 'render',
      creates: {
        hdr: { width: (s) => s.width, height: (s) => s.height, format: 'rgba16float' },
      },
      execute() {},
    })
    .addPass({
      id: 'present',
      kind: 'render',
      reads: ['hdr'],
      sideEffect: true,
      execute() {},
    });

  const compiled = graph.compile({ width: 1280, height: 720 });
  const inspector = new DebugInspector(graph);

  return {
    graph,
    compiled,
    inspector,
    dispose() {
      graph.dispose();
    },
  };
}
