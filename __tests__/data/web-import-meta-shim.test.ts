type Scope = { __ExpoImportMetaRegistry?: { url: string } };

const scope = globalThis as Scope;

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

    expect(scope.__ExpoImportMetaRegistry?.url).toBe(String(globalThis.location?.href ?? ''));
    expect(typeof scope.__ExpoImportMetaRegistry?.url).toBe('string');
  });

  it('leaves an existing registry untouched', () => {
    const existing = { url: 'https://example.test/entry.js' };
    scope.__ExpoImportMetaRegistry = existing;

    jest.isolateModules(() => {
      require('@/data/web/import-meta-shim');
    });

    expect(scope.__ExpoImportMetaRegistry).toBe(existing);
  });
});
