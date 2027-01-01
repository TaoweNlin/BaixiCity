import type { WorkerPool, WorkerPoolStats, WorkerTaskOptions } from '@arcforge2/types';

export type { WorkerPool, WorkerPoolStats, WorkerTaskOptions };

export interface WorkerPoolOptions {
  maxConcurrency?: number;
  defaultTimeoutMs?: number;
  cooldownMs?: number;
  WorkerCtor?: typeof Worker;
  URLApi?: {
    createObjectURL(blob: Blob): string;
    revokeObjectURL(url: string): void;
  };
  now?: () => number;
}

export interface ExtendedWorkerPool extends WorkerPool {
  resetDegraded(workerId?: string): void;
}

export function createWorkerPool(options?: WorkerPoolOptions): ExtendedWorkerPool;
