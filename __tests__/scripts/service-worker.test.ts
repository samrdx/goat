/**
 * @jest-environment node
 *
 * Behaviour of the hand-written service worker (`public/sw.js`), loaded into a
 * vm context with fake Cache Storage and fetch. The navigation strategy must
 * only store successful responses: a 404 from the host (or a captive portal,
 * or a half-deployed build) is never written over the shell.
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

interface Harness {
  navigate(url: string): Promise<FakeResponse>;
  puts: Array<{ cache: string; url: string; status: number }>;
}

const ORIGIN = 'http://localhost:4173';
const INDEX_URL = `${ORIGIN}/goat/index.html`;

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

function loadServiceWorker(network: FakeResponse, shell: FakeResponse | null): Harness {
  const listeners: Record<string, (event: unknown) => void> = {};
  const puts: Harness['puts'] = [];
  const cached = new Map<string, FakeResponse>();
  if (shell) cached.set(INDEX_URL, shell);

  class Request {
    url: string;
    method = 'GET';
    mode = 'navigate';
    constructor(url: string) {
      this.url = new URL(url, `${ORIGIN}/goat/`).href;
    }
  }

  const caches = {
    open: async (cache: string) => ({
      put: async (request: FakeRequest, res: FakeResponse) => {
        puts.push({ cache, url: request.url, status: res.status });
      },
      add: async () => undefined,
    }),
    // cacheName is a filter in the real API; the fixture has one cache.
    match: async (request: FakeRequest) => cached.get(request.url),
  };

  const context = {
    self: {
      addEventListener: (type: string, listener: (event: unknown) => void) => {
        listeners[type] = listener;
      },
      location: { origin: ORIGIN },
      clients: { claim: async () => undefined },
      skipWaiting: () => undefined,
    },
    caches,
    fetch: async () => network,
    Request,
    URL,
    console,
  };
  vm.createContext(context);
  vm.runInContext(readFileSync(path.resolve(__dirname, '../../public/sw.js'), 'utf8'), context);

  return {
    puts,
    async navigate(url: string) {
      let responded: Promise<FakeResponse> | undefined;
      const request: FakeRequest = { url: `${ORIGIN}${url}`, method: 'GET', mode: 'navigate' };
      const onFetch = listeners.fetch;
      if (!onFetch) throw new Error('sw.js did not register a fetch listener');
      onFetch({
        request,
        respondWith: (promise: Promise<FakeResponse>) => (responded = promise),
      });
      if (!responded) throw new Error('the fetch listener did not respond');
      return await responded;
    },
  };
}

describe('public/sw.js navigation strategy', () => {
  it('serves the precached shell and stores nothing when the network answers 404', async () => {
    const shell = response(200, 'shell');
    const sw = loadServiceWorker(response(404, 'not found'), shell);
    const served = await sw.navigate('/goat/history');
    expect(served).toBe(shell);
    expect(sw.puts).toEqual([]);
  });

  it('serves and stores the network response when it is ok', async () => {
    const network = response(200, 'fresh build');
    const sw = loadServiceWorker(network, response(200, 'shell'));
    const served = await sw.navigate('/goat/history');
    expect(served).toBe(network);
    expect(sw.puts).toEqual([
      { cache: expect.stringContaining('goat-runtime-'), url: INDEX_URL, status: 200 },
    ]);
  });

  it('serves the failing network response when no shell is cached yet', async () => {
    const network = response(404, 'not found');
    const sw = loadServiceWorker(network, null);
    const served = await sw.navigate('/goat/history');
    expect(served).toBe(network);
    expect(sw.puts).toEqual([]);
  });

  it('lets an opaque redirect reach the browser instead of the shell, and stores nothing', async () => {
    const redirect = opaqueRedirect();
    const sw = loadServiceWorker(redirect, response(200, 'shell'));
    const served = await sw.navigate('/goat/history');
    expect(served).toBe(redirect);
    expect(sw.puts).toEqual([]);
  });
});
