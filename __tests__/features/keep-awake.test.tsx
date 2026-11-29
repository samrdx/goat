import { act, cleanup, renderHook } from '@testing-library/react-native';
import * as expoKeepAwake from 'expo-keep-awake';
import { useKeepAwake as nativeUseKeepAwake } from '@/features/workout/keep-awake';
import { useKeepAwake as webUseKeepAwake } from '@/features/workout/keep-awake.web';

interface FakeSentinel {
  released: boolean;
  release: jest.Mock;
}

interface WebEnvironment {
  sentinel: FakeSentinel;
  request: jest.Mock | undefined;
  listenerCount: () => number;
  visibilityChange: (visibility: 'visible' | 'hidden') => void;
  restore: () => void;
}

function installWebEnvironment(withWakeLock: boolean): WebEnvironment {
  const sentinel: FakeSentinel = {
    released: false,
    release: jest.fn(() => {
      sentinel.released = true;
      return Promise.resolve();
    }),
  };
  const listeners: Record<string, (event: { type: string }) => void> = {};
  const fakeDocument = {
    visibilityState: 'visible',
    addEventListener: jest.fn((type: string, cb: (event: { type: string }) => void) => {
      listeners[type] = cb;
    }),
    removeEventListener: jest.fn((type: string) => {
      delete listeners[type];
    }),
  };
  const request = withWakeLock ? jest.fn(() => Promise.resolve(sentinel)) : undefined;

  const originalNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  const originalDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'navigator', {
    value: { wakeLock: request ? { request } : undefined },
    configurable: true,
    writable: true,
  });
  Object.defineProperty(globalThis, 'document', {
    value: fakeDocument,
    configurable: true,
    writable: true,
  });

  return {
    sentinel,
    request,
    listenerCount: () => Object.keys(listeners).length,
    visibilityChange(visibility: 'visible' | 'hidden') {
      fakeDocument.visibilityState = visibility;
      listeners.visibilitychange?.({ type: 'visibilitychange' });
    },
    restore() {
      if (originalNavigator) Object.defineProperty(globalThis, 'navigator', originalNavigator);
      else delete (globalThis as Record<string, unknown>).navigator;
      if (originalDocument) Object.defineProperty(globalThis, 'document', originalDocument);
      else delete (globalThis as Record<string, unknown>).document;
    },
  };
}

describe('keep-awake (native)', () => {
  it('re-exports expo-keep-awake unchanged', () => {
    expect(nativeUseKeepAwake).toBe(expoKeepAwake.useKeepAwake);
  });
});

describe('keep-awake (web)', () => {
  let env: WebEnvironment;

  afterEach(async () => {
    // Unmount the pending tree while the fake globals are still installed;
    // RNTL's own auto-cleanup would otherwise run after `restore()`.
    await cleanup();
    env.restore();
  });

  it('requests a screen wake lock on mount', async () => {
    env = installWebEnvironment(true);

    await renderHook(() => webUseKeepAwake());
    await act(async () => {});

    expect(env.request).toHaveBeenCalledWith('screen');
    expect(env.listenerCount()).toBe(1);
  });

  it('releases the wake lock on unmount', async () => {
    env = installWebEnvironment(true);

    const { unmount } = await renderHook(() => webUseKeepAwake());
    await act(async () => {});
    await unmount();

    expect(env.sentinel.released).toBe(true);
    expect(env.sentinel.release).toHaveBeenCalledTimes(1);
    expect(env.listenerCount()).toBe(0);
  });

  it('re-requests the wake lock when the tab becomes visible again', async () => {
    env = installWebEnvironment(true);

    await renderHook(() => webUseKeepAwake());
    await act(async () => {});

    // The browser auto-releases the sentinel while the tab is hidden.
    env.sentinel.released = true;
    env.visibilityChange('visible');
    await act(async () => {});

    expect(env.request).toHaveBeenCalledTimes(2);
    expect(env.request).toHaveBeenNthCalledWith(2, 'screen');
  });

  it('does nothing when the Wake Lock API is unavailable', async () => {
    env = installWebEnvironment(false);

    await renderHook(() => webUseKeepAwake());
    await act(async () => {});

    expect(env.request).toBeUndefined();
    expect(env.listenerCount()).toBe(0);
  });
});
