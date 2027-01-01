export interface CompilerMeshInput {
  positions: Float32Array;
  indices?: Uint32Array | Uint16Array | null;
  normals?: Float32Array | null;
  uv?: Float32Array | null;
  hasUV?: boolean;
  materials?: Uint32Array | Uint16Array | Uint8Array | null;
  locks?: ArrayBufferView | null;
}

export interface CompiledMeshLevel {
  positions: Float32Array;
  indices: Uint32Array;
  normals: Float32Array;
  uv: Float32Array;
  hasUV: boolean;
  materials: Uint32Array;
  locks: Uint8Array;
  sourceVertices: Uint32Array;
  sourceFaces: Uint32Array;
  remap: Uint32Array;
  triangles: number;
  ratio: number;
  error: number;
  maxOffset: number;
  tangents?: Float32Array;
  cage?: Float32Array;
  sourcePairs?: Uint32Array;
}

export interface MeshCompilerOptions {
  ratios?: number[];
  error?: number;
  cage?: number;
  maxOffset?: number;
  hardAngle?: number;
  maxTurn?: number;
  subdivide?: 0 | 1;
  maxBulge?: number;
}

export interface MeshCompilerStats {
  simd: boolean;
  vertices: number;
  triangles: number;
  inputTriangles: number;
  outputTriangles: number;
  maxError: number;
  maxOffset: number;
  protected: number;
  rounds: number;
  collapses: number;
  welded: number;
  attempts: number;
  rejected: number;
  workspaceBytes: number;
  memoryBytes: number;
  setupMs: number;
  qemMs: number;
  elapsedMs: number;
}

export interface MeshCompileResult {
  levels: CompiledMeshLevel[];
  high: CompiledMeshLevel;
  stats: MeshCompilerStats;
}

export interface MeshFramesResult {
  normals: Float32Array;
  tangents: Float32Array;
  cage: Float32Array;
  workspaceBytes: number;
}

export interface WasmKernelSource {
  get?(id: string): { exports: Record<string, unknown>; memory?: WebAssembly.Memory } | undefined;
  exports?: Record<string, unknown>;
  instance?: WebAssembly.Instance;
}

export interface MeshCompiler {
  compile(mesh: CompilerMeshInput, options?: MeshCompilerOptions): MeshCompileResult;
  highSurface(mesh: CompilerMeshInput, options?: MeshCompilerOptions): CompiledMeshLevel;
  computeFrames(mesh: CompilerMeshInput, distance?: number): MeshFramesResult;
  dispose(): void;
}

export function createMeshCompiler(
  wasmSource: WasmKernelSource | WebAssembly.Module | BufferSource,
): Promise<MeshCompiler>;

export function subdivision(mesh: CompiledMeshLevel, bulge: number): CompiledMeshLevel;

export interface CreasedSubdivideOptions {
  columns?: number[];
  bands?: number[];
  loop?: boolean;
  levels?: 1 | 2 | 3;
}

export interface RoundedCageOptions {
  round?: number;
  levels?: 1 | 2 | 3;
  columnCrease?: number;
  bandCreases?: number[];
}

export interface CreasedSubdividerStats {
  cages: number;
  vertices: number;
  controls: number;
  secondPass: number;
  elapsedMs: number;
  workspaceBytes: number;
  memoryBytes: number;
}

export interface CreasedSubdivider {
  subdivide(rows: Array<Array<[number, number, number]>>, options?: CreasedSubdivideOptions): Array<Array<[number, number, number]>>;
  buildRoundedCage(width: number, depth: number, height: number, options?: RoundedCageOptions): Array<Array<[number, number, number]>>;
  stats(): CreasedSubdividerStats;
  dispose(): void;
}

export function createCreasedSubdivider(
  wasmSource: WasmKernelSource | WebAssembly.Module | BufferSource,
): Promise<CreasedSubdivider>;

export const relayWGSL: string;

export interface CornerRelaySource {
  vb: GPUBuffer;
  vertices: number;
  channels?: number;
}

export interface CornerRelayOptions {
  tracker?: {
    track<T extends GPUBuffer | GPUTexture | GPUQuerySet>(
      kind: 'buffer' | 'texture' | 'target' | 'bindGroup' | 'pipeline' | 'querySet',
      resource: T,
      bytes: number,
      scope?: string,
      label?: string,
    ): T;
    release(resource: GPUBuffer | GPUTexture | GPUQuerySet): void;
    releaseScope(scope: string): void;
  };
  scope?: string;
}

export interface CornerRelayStats {
  jobs: number;
  bytes: number;
  disposed: boolean;
}

export class CornerRelay {
  constructor(deviceOrEngine: GPUDevice | { device: GPUDevice; resources?: CornerRelayOptions['tracker']; createShaderModule?: (label: string, code: string) => GPUShaderModule }, options?: CornerRelayOptions);
  build(
    source: CornerRelaySource,
    aliases: Uint32Array,
    timer?: { stamp?(name: string): GPUComputePassTimestampWrites | undefined } | null,
    frame?: { encoder?: GPUCommandEncoder; after?: Array<() => void> } | null,
  ): GPUBuffer;
  stats(): CornerRelayStats;
  dispose(): void;
}
