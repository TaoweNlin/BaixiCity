import {
  createMaterialRegistry,
  createWgslAssembler,
  assembleWorldProgram,
  assembleGBufferOutput,
  assembleClearOutput,
  recipes,
  createArchPlugins,
  createFoliagePlugin,
  createEcologyPlugin,
  createCharacterMaterialPlugin,
  createFountainPlugin,
  createLandPlugin,
  createVehiclePlugin,
} from '../src/index.js';

const assembler = createWgslAssembler();
const registry = createMaterialRegistry({ assembler });

for (const plugin of [
  ...createArchPlugins(),
  createCharacterMaterialPlugin(),
  createFoliagePlugin(),
  createEcologyPlugin(),
  createFountainPlugin(),
  createLandPlugin(),
  createVehiclePlugin(),
]) {
  registry.register(plugin);
}

const sampleDesc = registry.resolve(
  { userData: {} },
  { name: 'glass.laminated', userData: { surface: 'glass' }, transparent: true },
);

const world = assembleWorldProgram(assembler, 0, true);
const gbuf = assembleGBufferOutput(assembler, true);
const clear = assembleClearOutput(assembler);

console.log(
  `[materials:minimal] recipes=${recipes.length} plugins=${registry.list().length} ` +
  `resolved=${sampleDesc.id} worldBytes=${world.length} gbufBytes=${gbuf.length} clearBytes=${clear.length}`,
);

registry.dispose();
