export interface Diagnostic {
  code: string;
  path: string;
  message: string;
  hint?: string;
  severity: 'error' | 'warning' | 'info';
}

export interface CliEnvelope<T = unknown> {
  ok: boolean;
  command: string;
  data: T | null;
  warnings: Diagnostic[];
  errors: Diagnostic[];
}

export interface CommandSpec {
  summary?: string;
  usage?: string;
  group?: string;
  rawArgs?: boolean;
  run(args: string[], flags: Record<string, unknown>, context: { registry: CommandRegistry; cwd?: string }): Promise<CliEnvelope | { exitCode: number; result: CliEnvelope }>;
}

export interface CommandMeta {
  name: string;
  summary: string;
  usage: string;
  group: string;
  rawArgs: boolean;
}

export interface SdkCommandSpec {
  readonly name: string;
  readonly pkg: string;
  readonly summary: string;
  readonly usage: string;
  load(): Promise<Record<string, unknown>>;
}

export interface CommandRegistry {
  register(name: string, spec: CommandSpec): this;
  get(name: string): (CommandMeta & { run: CommandSpec['run'] }) | null;
  has(name: string): boolean;
  list(): CommandMeta[];
  unregister(name: string): boolean;
}

export interface ParsedArgs {
  cmd: string | null;
  args: string[];
  flags: Record<string, boolean | string>;
}

export const DEFAULT_WORKSPACE_ROOT: string;
export const RESERVED_SDK_COMMANDS: readonly string[];
export const SDK_COMMAND_SPECS: ReadonlyArray<SdkCommandSpec>;
export const BUILTIN_TEMPLATES: ReadonlyArray<{ name: string; description: string }>;

export function getSdkCommandSpec(name: string): SdkCommandSpec | null;
export function dispatchSdkCommand(name: string, rawArgs?: string[], options?: {
  spec?: SdkCommandSpec;
  flags?: Record<string, unknown>;
  json?: boolean;
  cwd?: string;
  loader?: () => Promise<Record<string, unknown>>;
}): Promise<{ exitCode: number; result: CliEnvelope }>;
export function registerSdkCommands(registry: CommandRegistry, options?: {
  cwd?: string;
  loaders?: Record<string, () => Promise<Record<string, unknown>>>;
}): CommandRegistry;

export function diagnostic(code: string, message: string, opts?: { path?: string; hint?: string; severity?: Diagnostic['severity'] }): Diagnostic;
export function envelope<T = unknown>(command: string, opts?: { ok?: boolean; data?: T | null; warnings?: Diagnostic[]; errors?: Diagnostic[] }): CliEnvelope<T>;
export function createCommandRegistry(): CommandRegistry;
export function createDefaultRegistry(): CommandRegistry;
export function parseArgs(argv: string[]): ParsedArgs;
export function formatHelp(registry: CommandRegistry): string;
export function runDoctor(options?: { workspaceRoot?: string }): CliEnvelope;
export function createProject(dest: string, options?: { template?: string; id?: string; title?: string; pin?: boolean }): CliEnvelope;
export function checkProject(dir: string): CliEnvelope;
export function runCli(argv: string[], options?: {
  registry?: CommandRegistry;
  stdout?: NodeJS.WritableStream;
  stderr?: NodeJS.WritableStream;
  cwd?: string;
}): Promise<{ exitCode: number; result: CliEnvelope }>;
