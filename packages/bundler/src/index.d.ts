import type { Plugin } from 'esbuild';

export interface ProjectManifest {
  id: string;
  title: string;
  entry?: string;
  engine?: string;
  output?: string;
  scene?: string;
  css?: string;
  body?: string;
  strictWebGPU?: boolean;
}

export interface ProjectInfo {
  dir: string;
  manifestFile: string;
  manifestKind: 'project.json' | 'game.json';
  entry: string;
  cssFile: string | null;
  bodyFile: string | null;
  output: string;
  strictWebGPU: boolean;
  manifest: ProjectManifest;
  publicData: {
    id: string;
    title: string;
    engine: string;
    scene: Record<string, unknown>;
  };
}

export interface NativeOnlyOptions {
  strict?: boolean;
  resolveThreeCore?: boolean;
  extraBannedPaths?: RegExp[];
  extraSignatures?: Array<RegExp | { name: string; pattern: RegExp }>;
  onAudit?: (audits: WebGPUAuditResult[]) => void;
}

export interface WebGPUAuditResult {
  bytes: number;
  sha256: string;
  modules: number;
  checks: number;
  strict: boolean;
}

export interface AuthoringGuardOptions {
  enabled?: boolean;
  allowPatterns?: RegExp[];
  extraBannedPackages?: RegExp[];
  extraBannedPaths?: RegExp[];
}

export interface OfflineGuardOptions {
  enabled?: boolean;
  allowExternal?: boolean;
}

export interface WorkerLicenseEntry {
  match: string | RegExp | ((workerPath: string, inputs: string[]) => boolean);
  file: string;
}

export interface WorkerTextOptions {
  onBundle?: (info: { path: string; inputs: string[]; bytes: number }) => void;
  plugins?: Plugin[];
  aliases?: Record<string, string>;
  licenses?: WorkerLicenseEntry[];
  guard?: boolean;
  nativeOnlyOptions?: NativeOnlyOptions;
  authoringGuardOptions?: AuthoringGuardOptions;
  offlineGuardOptions?: OfflineGuardOptions;
  extraBannedPaths?: RegExp[];
}

export interface CompileOptions {
  gzip?: boolean;
  lzma?: boolean;
  debug?: boolean;
  qa?: boolean;
  embedded?: Buffer | Uint8Array | null;
  strictWebGPU?: boolean;
  authoringGuard?: boolean;
  offlineGuard?: boolean;
  workspaceRoot?: string;
  workerOptions?: WorkerTextOptions;
  nativeOnlyOptions?: NativeOnlyOptions;
  authoringGuardOptions?: AuthoringGuardOptions;
  offlineGuardOptions?: OfflineGuardOptions;
  plugins?: Plugin[];
  checkVersion?: boolean;
  extraLicence?: string;
}

export interface BuildOptions extends CompileOptions {
  out?: string;
  silent?: boolean;
}

export interface PackFileOptions {
  title: string;
  body?: string;
  css?: string;
  source: string;
  assets?: Array<[string, Buffer]>;
  licence?: string;
  project?: Record<string, unknown>;
  gzip?: boolean;
  lzma?: boolean;
  version?: string;
  lang?: string;
  icon?: string;
  studio?: boolean;
  worker?: boolean;
}

export interface PackStats {
  css: number;
  body: number;
  program: number;
  assets: number;
  raw: number;
  checksum: number;
  rawSha256: string;
  codec: 'LZMA1' | 'gzip';
  encoding: 'base92';
  csp: string;
  wasm: boolean;
  worker: boolean;
  dataPages: number;
  dataBytes: number;
  dataPacked: number;
  packed: number;
  html: number;
}

export interface CompileResult {
  output: string;
  project: ProjectInfo;
  stats: PackStats & {
    sha256: string;
    modules: number;
    dedupAssets: number;
    qa: boolean;
    strictWebGPU: boolean;
    webgpuAudits: WebGPUAuditResult[];
  };
  inputs: string[];
}

export interface BuildResult extends CompileResult {
  dest: string;
}

export const BUNDLER_ROOT: string;
export const DEFAULT_WORKSPACE_ROOT: string;
export const ENGINE_VERSION: string;
export const WORKER_TEXT_NAMESPACE: string;
export const NODE_BUILTINS: readonly string[];
export const BANNED_RENDER_PATH: RegExp;
export const BANNED_WEBGL_SIGNATURES: Array<{ name: string; pattern: RegExp }>;
export const BANNED_AUTHORING_PACKAGE_RE: RegExp;
export const BANNED_AUTHORING_PATH_RE: RegExp;
export const MAX_PAYLOAD_BYTES: number;
export const chars: string;

export function readJSON(file: string): unknown;
export function readManifestFile(dir: string): { file: string; kind: 'project.json' | 'game.json' };
export function readProject(dir: string, opts?: { checkVersion?: boolean }): ProjectInfo;
export function sha256(data: string | Uint8Array | Buffer): string;
export function compatible(range: string, version?: string): boolean;
export function writeOutput(file: string, data: string | Uint8Array | Buffer): void;
export function compile(dir: string, options?: CompileOptions): Promise<CompileResult>;
export function buildGame(dir: string, options?: BuildOptions): Promise<BuildResult>;

export function workerText(options?: WorkerTextOptions): Plugin;
export function emitsWorker(metafile: unknown): boolean;
export function nativeOnly(options?: NativeOnlyOptions | string): Plugin;
export function checkProgramWebGPU(text: string, inputs?: string[], options?: NativeOnlyOptions): WebGPUAuditResult;
export function authoringGuard(options?: AuthoringGuardOptions): Plugin;
export function classifyAuthoringViolation(specifier: string, resolvedPath?: string): { kind: string; detail: string } | null;
export function isBannedNodeBuiltin(specifier: string): boolean;
export function offlineGuard(options?: OfflineGuardOptions): Plugin;
export function scanHtmlExternalUrls(html: string): Array<{ url: string; index: number }>;

export function packFile(options: PackFileOptions): { output: string; stats: PackStats };
export function encode92(buf: Buffer | Uint8Array): string;
export function bytes92(str: string, alphabet: string, size: number): Uint8Array;
export function escapeHTML(s: string): string;
export function escapeJSON(s: unknown): string;
export function buildCSP(opts?: { wasm?: boolean; studio?: boolean; worker?: boolean }): string;
export function findPython(): string | null;
export function expandLZ(input: Uint8Array, size: number, lc: number): Uint8Array;
export function checksum(bytes: Uint8Array | Buffer): number;
export function encodeSkin(layout: unknown, raw: Buffer | Uint8Array, stats?: boolean): Buffer;
export function decodeSkin(layout: unknown, encoded: Buffer | Uint8Array): Uint8Array;
export function unpackSource(): string;
