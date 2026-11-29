import { useEffect } from 'react';

interface WakeLockSentinelLike {
  released: boolean;
  release: () => Promise<void>;
}

interface WakeLockLike {
  request: (type: 'screen') => Promise<WakeLockSentinelLike>;
}

/**
 * Keeps the screen awake during a workout using the Screen Wake Lock API.
 *
 * The browser auto-releases the sentinel when the tab is hidden, so the lock
 * is requested again on every `visibilitychange` back to `visible`. A denied
 * or unavailable wake lock is not an error: the workout stays usable and the
 * screen may simply sleep.
 */
export function useKeepAwake(): void {
  useEffect(() => {
    const doc = typeof document === 'undefined' ? null : document;
    if (!doc) return;
    const wakeLock = (navigator as Navigator & { wakeLock?: WakeLockLike }).wakeLock;
    if (!wakeLock?.request) return;

    let sentinel: WakeLockSentinelLike | null = null;
    let disposed = false;

    const request = () => {
      wakeLock
        .request('screen')
        .then((held) => {
          if (disposed) {
            if (!held.released) void held.release().catch(() => {});
            return;
          }
          sentinel = held;
        })
        .catch(() => {
          // Denied (battery saver, unsupported type) or lost: nothing to do.
        });
    };

    const onVisibilityChange = () => {
      if (doc.visibilityState === 'visible') request();
    };

    void request();
    doc.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      disposed = true;
      doc.removeEventListener('visibilitychange', onVisibilityChange);
      const held = sentinel;
      sentinel = null;
      if (held && !held.released) void held.release().catch(() => {});
    };
  }, []);
}
