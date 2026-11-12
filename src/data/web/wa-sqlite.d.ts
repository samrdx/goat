// wa-sqlite types its core API but not this example VFS, and Metro resolves a
// `.wasm` import to the URL it serves the asset from.

declare module 'wa-sqlite/src/examples/AccessHandlePoolVFS.js' {
  import type * as VFS from 'wa-sqlite/src/VFS.js';

  export class AccessHandlePoolVFS extends VFS.Base {
    constructor(directoryPath: string);
    readonly name: string;
    readonly isReady: Promise<void>;
  }
}

declare module 'wa-sqlite/dist/wa-sqlite.wasm' {
  const url: string;
  export default url;
}
