import type {
  DisposalFn,
  WasmKernelHandle,
  WasmKernelSpec,
  WasmRuntime,
} from '@arcforge2/types';

export type { WasmKernelHandle, WasmKernelSpec, WasmRuntime };

export interface WasmRuntimeOptions {
  verifySha256?: boolean;
}

export type PackPostProcessor = (
  heap: Float32Array,
  headFloatOffset: number,
  geometry: any,
  strideFloats: number,
) => void;

export interface StreamKernelAdapterOptions {
  packPostProcessors?: PackPostProcessor[];
  onBindExports?: (exports: Record<string, unknown>) => void;
}

export interface StreamPackLayout {
  auxAttribute?: string;
  uvAttribute?: string;
  spanAttribute?: string;
}

export interface StreamKernelAdapter {
  readonly handle: WasmKernelHandle;
  size(): number;
  pack(geometry: { name?: string; attributes: Record<string, any> }, layout?: StreamPackLayout): Uint8Array;
  corners(packed: Uint8Array, n: number, channels: number, ids: Uint32Array, preserve?: boolean): Uint8Array;
  compact(
    packed: Uint8Array,
    source: ArrayLike<number> | null | undefined,
    n: number,
    channels: number,
  ): { data: Uint8Array; index: Uint16Array | Uint32Array; unique: number } | undefined;
  instances(
    matrices: Float32Array,
    colors: Float32Array | null | undefined,
    count: number,
    bound: ArrayLike<number>,
  ): Float32Array;
  visibility(ranges: Float32Array, planes: Float32Array, out: Uint8Array): number;
  addPackPostProcessor(fn: PackPostProcessor): DisposalFn;
}

export function toUint8Array(source: BufferSource): Uint8Array;
export function sha256Hex(source: BufferSource): Promise<string>;
export function assertZeroImports(module: WebAssembly.Module, id?: string): void;
export function createWasmRuntime(options?: WasmRuntimeOptions): WasmRuntime;
export function createStreamKernelAdapter(
  handle: WasmKernelHandle,
  options?: StreamKernelAdapterOptions,
): StreamKernelAdapter;
