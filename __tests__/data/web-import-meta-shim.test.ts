type Scope = { __ExpoImportMetaRegistry?: { url: string } };

const scope = globalThis as Scope;

/** Read through a call so TypeScript does not keep the narrowing from `delete`. */
const registry = () => scope.__ExpoImportMetaRegistry;

afterEach(() => {
  delete scope.__ExpoImportMetaRegistry;
  jest.resetModules();
});

describe('import-meta-shim', () => {
  it('installs the registry with the worker script URL when Expo did not', () => {
    delete scope.__ExpoImportMetaRegistry;

    jest.isolateModules(() => {
      require('@/data/web/import-meta-shim');
    });

    expect(registry()?.url).toBe(String(globalThis.location?.href ?? ''));
    expect(typeof registry()?.url).toBe('string');
  });

  it('leaves an existing registry untouched', () => {
    const existing = { url: 'https://example.test/entry.js' };
    scope.__ExpoImportMetaRegistry = existing;

    jest.isolateModules(() => {
      require('@/data/web/import-meta-shim');
    });

    expect(registry()).toBe(existing);
  });
});
