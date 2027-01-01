import { EngineDevice, Targets, FrameUniformWriter, viewHeader, screenVtx } from '../src/index.js';

export async function runMinimalExample(canvas) {
  const engine = await EngineDevice.create(canvas, {
    measure: true,
    requireIndirectFirstInstance: false,
    onLost: () => engine.restore(),
  });

  const targets = new Targets(engine.device, canvas.width, canvas.height, {
    resources: engine.resources,
  });

  const writer = new FrameUniformWriter()
    .setScreen(canvas.width, canvas.height)
    .setClock(0, 0, 0, 0)
    .setPost(1.0, false, false, 0);

  const shaderCode = `${viewHeader}\n${screenVtx}\n@fragment fn pixel(i: Quad) -> @location(0) vec4f { return vec4f(i.uv, 0.25, 1.0); }`;
  const module = engine.createShaderModule('minimal/gradient', shaderCode);
  void module;
  void writer;

  return {
    engine,
    targets,
    dispose() {
      targets.dispose();
      engine.dispose();
    },
  };
}
