/**
 * Translates `drizzle-orm/sqlite-proxy` calls into an SQLite engine and back.
 *
 * The engine runs one statement with positional parameters and answers in
 * SQLite's own terms (`last_insert_rowid`, cells that may be bigint). Drizzle's
 * proxy driver wants something else, and every mismatch here is a silent bug,
 * so each one is handled in this file and nowhere else:
 *
 * - rows: drizzle maps select results by position, so every row must be an
 *   array in column order. An engine that returns objects is reordered here.
 * - `get`: drizzle expects the first row alone, not a list.
 * - `run`: the seed counts inserted rows from `changes`, the way the native
 *   drivers report it, and `lastInsertRowid` is camelCase like better-sqlite3.
 * - booleans and dates: SQLite has neither. Drizzle already encodes typed
 *   columns, but raw `sql` parameters reach the engine as-is, so they are
 *   bound as 0/1 and ISO-8601 text, which is how the schema stores them.
 * - bigint: SQLite integers come back as bigint when they need 64 bits. Those
 *   that fit in a JS number become numbers; the rest stay exact.
 */

export type SqlValue = string | number | bigint | Uint8Array | null;

/** A row as the engine hands it back: positional, or keyed by column name. */
export type EngineRow = SqlValue[] | Record<string, SqlValue>;

export interface EngineResult {
  columns: string[];
  rows: EngineRow[];
  changes: number;
  last_insert_rowid: number | bigint;
}

/** One SQLite connection that runs one statement at a time. */
export interface SqlEngine {
  execute(sql: string, params: readonly SqlValue[]): Promise<EngineResult>;
}

export type ProxyMethod = 'run' | 'all' | 'values' | 'get';

export interface ProxyResult {
  rows: SqlValue[][] | SqlValue[];
  changes?: number;
  lastInsertRowid?: number | bigint;
}

function toParam(value: unknown): SqlValue {
  if (value === undefined || value === null) return null;
  if (typeof value === 'boolean') return value ? 1 : 0;
  if (value instanceof Date) return value.toISOString();
  if (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'bigint' ||
    value instanceof Uint8Array
  ) {
    return value;
  }
  throw new TypeError(`Cannot bind a ${typeof value} to SQLite`);
}

function toCell(value: SqlValue): SqlValue {
  if (typeof value !== 'bigint') return value;
  return value >= BigInt(Number.MIN_SAFE_INTEGER) && value <= BigInt(Number.MAX_SAFE_INTEGER)
    ? Number(value)
    : value;
}

function toRow(row: EngineRow, columns: readonly string[]): SqlValue[] {
  const cells = Array.isArray(row) ? row : columns.map((column) => row[column] ?? null);
  return cells.map(toCell);
}

export function createProxyCallback(engine: SqlEngine) {
  return async (sql: string, params: unknown[], method: ProxyMethod): Promise<ProxyResult> => {
    const result = await engine.execute(sql, params.map(toParam));

    if (method === 'run') {
      return {
        rows: [],
        changes: result.changes,
        lastInsertRowid: Number.isSafeInteger(Number(result.last_insert_rowid))
          ? Number(result.last_insert_rowid)
          : result.last_insert_rowid,
      };
    }

    const rows = result.rows.map((row) => toRow(row, result.columns));
    if (method === 'get') {
      // SAFETY: drizzle types `rows` as an array, but its `get` reads a missing
      // row from `undefined` (sqlite-proxy `mapGetResult`), so none is passed on.
      return { rows: rows[0] as SqlValue[] };
    }
    return { rows };
  };
}
