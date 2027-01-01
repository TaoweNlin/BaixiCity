export interface ArchiveMeta<T> {
  schema:string; source:string; bytes:number; sha256:string; stats?:T;
}
export interface RecipeInputs<T> {
  root:string; output:string; record?:string; schema:string; entryPoints:string[];
  seed?:number|string; include?:string[]; external?:string[];
  author(source:string):{data:Uint8Array;stats?:T}|Promise<{data:Uint8Array;stats?:T}>;
  validate?(bytes:Uint8Array,identity:{source:string;schema:string}):unknown;
}
export function createArchiveRecipe<T=unknown>(options:RecipeInputs<T>):{
  readonly target:string; readonly record:string;
  fingerprint():Promise<string>;
  probe(source:string):ArchiveMeta<T>|null;
  compile(source?:string):Promise<ArchiveMeta<T>>;
  ensure(options?:{force?:boolean;execute?:(source:string)=>Promise<unknown>}):Promise<ArchiveMeta<T>&{path:string;cached:boolean}>;
}
