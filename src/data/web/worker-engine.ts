import type { EngineResult, SqlEngine, SqlValue } from './proxy';

/** The request the main thread sends to the SQLite worker. */
export interface WorkerRequest {
  id: number;
  sql: string;
  params: readonly SqlValue[];
}

/** The worker's answer to one request, matched by `id`. */
export type WorkerResponse =
  | { id: number; ok: true; result: EngineResult }
  | { id: number; ok: false; message: string };

/** The part of `Worker` this module uses, so tests can stand in for it. */
export interface WorkerLike {
  postMessage(message: WorkerRequest): void;
  addEventListener(type: 'message', listener: (event: { data: unknown }) => void): void;
}

/**
 * The main-thread side of the SQLite worker: one pending promise per request.
 *
 * The worker answers in the order it executes, but matching by id keeps a late
 * or failed answer from ever resolving the wrong query.
 */
export function createWorkerEngine(worker: WorkerLike): SqlEngine {
  let nextId = 0;
  const pending = new Map<
    number,
    { resolve: (result: EngineResult) => void; reject: (error: Error) => void }
  >();

  worker.addEventListener('message', (event) => {
    const response = event.data as WorkerResponse;
    const waiting = pending.get(response.id);
    if (!waiting) return;
    pending.delete(response.id);
    if (response.ok) {
      waiting.resolve(response.result);
    } else {
      waiting.reject(new Error(response.message));
    }
  });

  return {
    execute(sql, params) {
      nextId += 1;
      const id = nextId;
      return new Promise<EngineResult>((resolve, reject) => {
        pending.set(id, { resolve, reject });
        worker.postMessage({ id, sql, params });
      });
    },
  };
}
