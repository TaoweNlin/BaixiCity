# @arcforge2/types

Level 0 contract package defining all 7 IoC/DI interfaces from [ARCHITECTURE.md §4](../../docs/ARCHITECTURE.md):

1. `EngineDevice` / `FrameTimer` / `EngineCapabilities`
2. `ResourceTracker` / `ResourceStats` / `ResourceKind`
3. `RenderGraph` / `PassNode` / `PassContext` / `CompiledGraph`
4. `MaterialRegistry` / `MaterialPlugin` / `MaterialDescriptor`
5. `WorldDataProvider` / `WaterPlaneSpec` / `SolarProjectionSpec` / `GIWorldInputs`
6. `WorkerPool` / `WasmRuntime` / `WasmKernelHandle`
7. `Profiler` / `DebugInspector`

Plus `FrameState`, `WeatherState`, `LensState`, `FrameSize`, default factories, and lightweight runtime validators. Zero dependencies.

## Usage

```js
import {
  DEBUG_VIEWS,
  createDefaultWeatherState,
  validatePassNode,
} from '@arcforge2/types';

const weather = createDefaultWeatherState({ rainIntensity: 0.3 });
const result = validatePassNode({ id: 'clear', kind: 'render', execute() {} });
console.log(DEBUG_VIEWS.ALBEDO, weather.rainIntensity, result.valid);
```
