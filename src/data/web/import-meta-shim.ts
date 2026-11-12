/**
 * Gives the SQLite worker the `import.meta` registry Expo only installs on the
 * main thread. Import it before wa-sqlite.
 *
 * babel-preset-expo rewrites `import.meta` to `globalThis.__ExpoImportMetaRegistry`,
 * and Expo's runtime (`expo/src/winter`) installs that global in the app bundle.
 * A worker bundle does not load that runtime, so `wa-sqlite.mjs`, which reads
 * `import.meta.url` while its module initialises, crashed with "Cannot read
 * properties of undefined (reading 'url')" before it could fetch its `.wasm`.
 *
 * The URL is only a base for wa-sqlite's default wasm lookup, which
 * `locateFile` overrides, so the worker's own location is enough.
 */
type ImportMetaScope = { __ExpoImportMetaRegistry?: { url: string } };

const scope = globalThis as ImportMetaScope;

if (!scope.__ExpoImportMetaRegistry) {
  scope.__ExpoImportMetaRegistry = { url: String(globalThis.location?.href ?? '') };
}
