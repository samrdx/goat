import type { SqlEngine } from './proxy';

/**
 * Makes a transaction an exclusive unit on the web's single SQLite connection.
 *
 * The worker runs statements one at a time, but statements are not
 * transactions: if the UI writes while `deleteSession` sits between its BEGIN
 * and its COMMIT, that write would land inside the transaction, and a rollback
 * would discard it. The worker cannot tell the two apart, because both arrive
 * as plain SQL.
 *
 * So the queue lives here, on the main thread, where ownership is known:
 * `exclusive` takes the connection and hands its body an engine of its own.
 * While it holds the connection, every statement on `shared` waits, and the
 * next transaction waits too. Both resume, in arrival order, once the body
 * settles, whether it committed or rolled back.
 */
export interface TransactionQueue {
  /** The engine every non-transactional query uses. */
  shared: SqlEngine;
  /** Runs `work` with sole use of the connection through the engine it receives. */
  exclusive<T>(work: (engine: SqlEngine) => Promise<T>): Promise<T>;
}

export function createTransactionQueue(engine: SqlEngine): TransactionQueue {
  let held: Promise<void> | null = null;

  // Each `while (held) await held` is inlined on purpose: the last check and
  // the statement or the take that follows must run in the same tick. Wrapping
  // the loop in a helper adds an await after the check, and in that gap two
  // transactions both saw the connection free.
  return {
    shared: {
      async execute(sql, params) {
        while (held) {
          await held;
        }
        return engine.execute(sql, params);
      },
    },
    async exclusive(work) {
      while (held) {
        await held;
      }
      let release: () => void = () => {};
      held = new Promise<void>((resolve) => {
        release = resolve;
      });
      try {
        return await work(engine);
      } finally {
        held = null;
        release();
      }
    },
  };
}
