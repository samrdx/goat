/**
 * @jest-environment node
 *
 * Behaviour of the hand-written service worker (`public/sw.js`), loaded into a
 * vm context with fake Cache Storage and fetch.
 *
 * Navigation: network first; only successful responses are stored, so a 404
 * from the host (or a captive portal, or a half-deployed build) never replaces
 * the shell.
 *
 * Precache: essentials (shell, chunks, fonts, wasm, manifest, icons) block
 * install when any of them fails; exercise photos never block it and are
 * filled in the background with retries. Activate keeps the previous caches
 * until the new essential cache is complete. Every runtime cache write runs
 * inside `event.waitUntil`.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

interface FakeResponse {
  ok: boolean;
  status: number;
  body: string;
  type?: string;
  clone(): FakeResponse;
}

interface FakeRequest {
  url: string;
  method: string;
  mode: string;
}

type NetworkHandler = (url: string) => FakeResponse | Error;

const ORIGIN = 'http://localhost:4173';
const BASE = `${ORIGIN}/goat/`;
const INDEX_URL = `${BASE}index.html`;
const CHUNK = '_expo/static/js/web/entry-abc.js';
const CHUNK_URL = `${BASE}${CHUNK}`;
const PHOTO = 'assets/assets/exercises/Ab_Roller/0.4ff38ab9443f0c21b.jpg';
const PHOTO_URL = `${BASE}${PHOTO}`;

function response(status: number, body: string): FakeResponse {
  const res: FakeResponse = {
    ok: status >= 200 && status < 300,
    status,
    body,
    clone: () => response(status, body),
  };
  return res;
}

// What `fetch()` resolves to for a navigation the server answered with a
// redirect: the browser hides it behind an opaque redirect (type
// 'opaqueredirect', status 0, ok false) and follows it once the worker returns it.
function opaqueRedirect(): FakeResponse {
  return {
    ok: false,
    status: 0,
    body: '',
    type: 'opaqueredirect',
    clone: () => opaqueRedirect(),
  };
}

function errorResponse(): FakeResponse {
  return { ok: false, status: 0, body: '', type: 'error', clone: () => errorResponse() };
}

function href(input: string | FakeRequest): string {
  return typeof input === 'string' ? new URL(input, BASE).href : input.url;
}

interface PutLog {
  cache: string;
  url: string;
  status: number;
}

class FakeCache {
  readonly entries = new Map<string, FakeResponse>();

  constructor(
    private readonly name: string,
    private readonly network: (url: string) => Promise<FakeResponse>,
    private readonly putLog: PutLog[],
  ) {}

  async put(request: FakeRequest, res: FakeResponse): Promise<void> {
    this.putLog.push({ cache: this.name, url: request.url, status: res.status });
    this.entries.set(request.url, res);
  }

  async add(request: FakeRequest): Promise<void> {
    const res = await this.network(request.url);
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${request.url}`);
    this.entries.set(request.url, res);
  }

  async match(
    request: FakeRequest,
    options: { ignoreSearch?: boolean } = {},
  ): Promise<FakeResponse | undefined> {
    if (this.entries.has(request.url)) return this.entries.get(request.url);
    if (options.ignoreSearch) {
      const target = request.url.split('?')[0];
      for (const [key, value] of this.entries) {
        if (key.split('?')[0] === target) return value;
      }
    }
    return undefined;
  }

  async keys(): Promise<FakeRequest[]> {
    return [...this.entries.keys()].map((url) => ({ url, method: 'GET', mode: 'no-cors' }));
  }

  async delete(request: FakeRequest): Promise<boolean> {
    return this.entries.delete(request.url);
  }
}

class FakeCacheStorage {
  readonly stores = new Map<string, FakeCache>();
  readonly putLog: PutLog[] = [];

  constructor(private readonly network: (url: string) => Promise<FakeResponse>) {}

  async open(name: string): Promise<FakeCache> {
    if (!this.stores.has(name)) {
      this.stores.set(name, new FakeCache(name, this.network, this.putLog));
    }
    return this.stores.get(name)!;
  }

  // Pre-populates a cache without recording a put: fixtures are not runtime writes.
  async seed(name: string, url: string, res: FakeResponse): Promise<void> {
    const cache = await this.open(name);
    cache.entries.set(url, res);
  }

  async keys(): Promise<string[]> {
    return [...this.stores.keys()];
  }

  async delete(name: string): Promise<boolean> {
    return this.stores.delete(name);
  }

  async match(
    request: FakeRequest,
    options: { cacheName?: string; ignoreSearch?: boolean } = {},
  ): Promise<FakeResponse | undefined> {
    const names = options.cacheName ? [options.cacheName] : [...this.stores.keys()];
    for (const name of names) {
      const found = await this.stores.get(name)?.match(request, options);
      if (found) return found;
    }
    return undefined;
  }
}

interface HarnessOptions {
  network?: NetworkHandler;
  storage?: FakeCacheStorage;
  buildFiles?: string[];
}

interface Harness {
  fetched: string[];
  putLog: Array<{ cache: string; url: string; status: number }>;
  storage: FakeCacheStorage;
  install(): Promise<void>;
  activate(): Promise<void>;
  navigate(url: string): Promise<FakeResponse>;
  request(
    url: string,
    mode?: string,
  ): {
    response: Promise<FakeResponse>;
    waits: Promise<unknown>[];
    done(): Promise<FakeResponse | undefined>;
  };
}

function loadServiceWorker(options: HarnessOptions = {}): Harness {
  const listeners: Record<string, (event: unknown) => void> = {};
  const fetched: string[] = [];
  const network = options.network ?? (() => response(200, 'ok'));

  const fetchImpl = async (input: string | FakeRequest): Promise<FakeResponse> => {
    const url = href(input);
    fetched.push(url);
    const result = network(url);
    return result instanceof Error ? Promise.reject(result) : result;
  };

  const storage = options.storage ?? new FakeCacheStorage(fetchImpl);
  const puts = storage.putLog;

  class Request {
    url: string;
    method = 'GET';
    mode = 'no-cors';
    constructor(input: string | FakeRequest, init: { cache?: string } = {}) {
      this.url = href(input);
      if (typeof input !== 'string') this.mode = input.mode;
      void init;
    }
  }

  class Response {
    static error(): FakeResponse {
      return errorResponse();
    }
  }

  const source = readFileSync(path.resolve(__dirname, '../../public/sw.js'), 'utf8').replace(
    '/* @goat-build-files */ []',
    JSON.stringify(options.buildFiles ?? []),
  );

  const context = {
    self: {
      addEventListener: (type: string, listener: (event: unknown) => void) => {
        listeners[type] = listener;
      },
      location: { origin: ORIGIN, href: BASE },
      clients: { claim: async () => undefined },
      skipWaiting: () => undefined,
    },
    caches: storage,
    fetch: fetchImpl,
    Request,
    Response,
    URL,
    console,
    setTimeout: (callback: () => void) => {
      callback();
      return 0;
    },
  };
  vm.createContext(context);
  vm.runInContext(source, context);

  function dispatch(type: string, event: Record<string, unknown>): Promise<unknown>[] {
    const waits: Promise<unknown>[] = [];
    const listener = listeners[type];
    if (!listener) throw new Error(`sw.js did not register a ${type} listener`);
    listener({ ...event, waitUntil: (promise: Promise<unknown>) => waits.push(promise) });
    return waits;
  }

  return {
    fetched,
    putLog: puts,
    storage,
    async install() {
      await Promise.all(dispatch('install', {}));
    },
    async activate() {
      await Promise.all(dispatch('activate', {}));
    },
    async navigate(url: string) {
      const { response, done } = this.request(url, 'navigate');
      await done();
      return response;
    },
    request(url: string, mode = 'no-cors') {
      let responded: Promise<FakeResponse> | undefined;
      const waits = dispatch('fetch', {
        request: { url: new URL(url, BASE).href, method: 'GET', mode },
        respondWith: (promise: Promise<FakeResponse>) => (responded = promise),
      });
      return {
        response: responded ?? Promise.reject(new Error('the fetch listener did not respond')),
        waits,
        async done() {
          await Promise.all(waits);
          return responded ? await responded : undefined;
        },
      };
    },
  };
}

describe('public/sw.js navigation strategy', () => {
  it('serves the precached shell and stores nothing when the network answers 404', async () => {
    const shell = response(200, 'shell');
    const sw = loadServiceWorker({ network: () => response(404, 'not found') });
    await sw.storage.seed('goat-shell-@goat-build-id@', INDEX_URL, shell);
    const served = await sw.navigate('/goat/history');
    expect(served).toBe(shell);
    expect(sw.putLog).toEqual([]);
  });

  it('serves and stores the network response when it is ok', async () => {
    const network = response(200, 'fresh build');
    const sw = loadServiceWorker({ network: () => network });
    const served = await sw.navigate('/goat/history');
    expect(served).toBe(network);
    expect(sw.putLog).toEqual([
      { cache: expect.stringContaining('goat-runtime-'), url: INDEX_URL, status: 200 },
    ]);
  });

  it('serves the failing network response when no shell is cached yet', async () => {
    const network = response(404, 'not found');
    const sw = loadServiceWorker({ network: () => network });
    const served = await sw.navigate('/goat/history');
    expect(served).toBe(network);
    expect(sw.putLog).toEqual([]);
  });

  it('lets an opaque redirect reach the browser instead of the shell, and stores nothing', async () => {
    const redirect = opaqueRedirect();
    const sw = loadServiceWorker({ network: () => redirect });
    await sw.storage.seed('goat-shell-@goat-build-id@', INDEX_URL, response(200, 'shell'));
    const served = await sw.navigate('/goat/history');
    expect(served).toBe(redirect);
    expect(sw.putLog).toEqual([]);
  });
});

describe('public/sw.js precache and activation', () => {
  it('rejects install when an essential file fails to precache', async () => {
    const sw = loadServiceWorker({
      buildFiles: [CHUNK, PHOTO],
      network: (url) => (url === CHUNK_URL ? new Error('offline') : response(200, 'ok')),
    });
    await expect(sw.install()).rejects.toThrow(/essential/);
  });

  it('still activates when only a photo fails, and a later worker start caches it', async () => {
    let photoOnline = false;
    const network: NetworkHandler = (url) => {
      if (url === PHOTO_URL && !photoOnline) return new Error('bad signal');
      return response(200, 'ok');
    };
    const first = loadServiceWorker({ buildFiles: [CHUNK, PHOTO], network });
    await first.install();
    await first.activate();
    const photoCache = first.storage.stores.get('goat-photos');
    expect(photoCache?.entries.has(PHOTO_URL)).toBe(false);

    photoOnline = true;
    const second = loadServiceWorker({
      buildFiles: [CHUNK, PHOTO],
      network,
      storage: first.storage,
    });
    await second.navigate('/goat/history');
    expect(second.storage.stores.get('goat-photos')?.entries.has(PHOTO_URL)).toBe(true);
  });

  it('skips photos that are already cached when filling in the background', async () => {
    const storage = new FakeCacheStorage(async () => response(200, 'ok'));
    await storage.seed('goat-photos', PHOTO_URL, response(200, 'photo'));
    const sw = loadServiceWorker({
      buildFiles: [PHOTO],
      storage,
      network: () => response(200, 'ok'),
    });
    await sw.activate();
    expect(sw.fetched).not.toContain(PHOTO_URL);
  });

  it('keeps the previous caches while the new essential cache is incomplete', async () => {
    const storage = new FakeCacheStorage(async () => response(200, 'ok'));
    await storage.seed('goat-shell-old', INDEX_URL, response(200, 'shell'));
    const sw = loadServiceWorker({
      buildFiles: [CHUNK],
      storage,
      network: () => response(200, 'ok'),
    });
    // No install ran: the new shell cache is missing the chunk.
    await sw.activate();
    expect(storage.stores.has('goat-shell-old')).toBe(true);
  });

  it('deletes the previous caches once the new essential cache is complete', async () => {
    const storage = new FakeCacheStorage(async () => response(200, 'ok'));
    await storage.seed('goat-shell-old', INDEX_URL, response(200, 'shell'));
    const sw = loadServiceWorker({
      buildFiles: [CHUNK],
      storage,
      network: () => response(200, 'ok'),
    });
    await sw.install();
    await sw.activate();
    expect(storage.stores.has('goat-shell-old')).toBe(false);
  });
});

describe('public/sw.js runtime caching', () => {
  it('serves a cached photo offline', async () => {
    const storage = new FakeCacheStorage(async () => response(200, 'ok'));
    await storage.seed('goat-photos', PHOTO_URL, response(200, 'photo'));
    const sw = loadServiceWorker({
      storage,
      network: () => new Error('offline'),
    });
    const served = await sw.request(PHOTO).done();
    expect(served?.body).toBe('photo');
  });

  it('returns a failed response instead of throwing when an asset misses offline', async () => {
    const sw = loadServiceWorker({ network: () => new Error('offline') });
    const served = await sw.request(CHUNK).done();
    expect(served?.ok).toBe(false);
    expect(served?.type).toBe('error');
  });

  it('serves the bundled photo for a free-exercise-db request', async () => {
    const storage = new FakeCacheStorage(async () => response(200, 'ok'));
    await storage.seed('goat-photos', PHOTO_URL, response(200, 'bundled'));
    const sw = loadServiceWorker({
      buildFiles: [PHOTO],
      storage,
      network: () => new Error('offline'),
    });
    const remote =
      'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/Ab_Roller/0.jpg';
    const served = await sw.request(remote).done();
    expect(served?.body).toBe('bundled');
  });

  it('runs the runtime cache write inside event.waitUntil', async () => {
    const sw = loadServiceWorker({ network: () => response(200, 'chunk') });
    const { done } = sw.request(CHUNK);
    // Synchronously after dispatch the write has not happened: it lives in a
    // promise handed to event.waitUntil, not in the response chain.
    expect(sw.putLog).toEqual([]);
    await done();
    expect(sw.putLog).toEqual([
      { cache: expect.stringContaining('goat-runtime-'), url: CHUNK_URL, status: 200 },
    ]);
  });
});
