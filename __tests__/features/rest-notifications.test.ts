import { ExecutionEnvironment } from 'expo-constants';

const mockSetHandler = jest.fn();
const mockSetChannel = jest.fn(() => Promise.resolve());
const mockGetPermissions = jest.fn(() => Promise.resolve({ granted: true }));
const mockRequestPermissions = jest.fn(() => Promise.resolve({ granted: true }));
const mockSchedule = jest.fn(() => Promise.resolve('notif-1'));
const mockCancel = jest.fn(() => Promise.resolve());

let mockExecutionEnvironment: string = ExecutionEnvironment.StoreClient;

jest.mock('expo-constants', () => {
  const actual = jest.requireActual('expo-constants');
  return {
    __esModule: true,
    ...actual,
    default: {
      get executionEnvironment() {
        return mockExecutionEnvironment;
      },
    },
    get ExecutionEnvironment() {
      return actual.ExecutionEnvironment;
    },
  };
});

jest.mock('expo-notifications', () => ({
  setNotificationHandler: (...args: unknown[]) => mockSetHandler(...args),
  setNotificationChannelAsync: (...args: unknown[]) => mockSetChannel(...(args as [])),
  getPermissionsAsync: () => mockGetPermissions(),
  requestPermissionsAsync: () => mockRequestPermissions(),
  scheduleNotificationAsync: (...args: unknown[]) => mockSchedule(...(args as [])),
  cancelScheduledNotificationAsync: (...args: unknown[]) => mockCancel(...(args as [])),
  AndroidImportance: { HIGH: 4 },
  SchedulableTriggerInputTypes: { TIME_INTERVAL: 'timeInterval' },
}));

type Module = typeof import('@/features/workout/rest-notifications');

function loadModule(): Module {
  let loaded = {} as Module;
  jest.isolateModules(() => {
    loaded = require('@/features/workout/rest-notifications');
  });
  return loaded;
}

describe('rest notifications', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockExecutionEnvironment = ExecutionEnvironment.StoreClient;
  });

  it('degrades to a no-op inside Expo Go instead of loading the native module', async () => {
    const module = loadModule();

    await expect(module.scheduleRestFinished(90)).resolves.toBeNull();
    await expect(module.cancelRestFinished('notif-1')).resolves.toBeUndefined();
    expect(module.canScheduleRestNotifications()).toBe(false);
    expect(mockSetHandler).not.toHaveBeenCalled();
    expect(mockSchedule).not.toHaveBeenCalled();
  });

  it('schedules and cancels in a client that can serve the module', async () => {
    mockExecutionEnvironment = ExecutionEnvironment.Bare;
    const module = loadModule();

    await expect(module.scheduleRestFinished(90)).resolves.toBe('notif-1');
    expect(module.canScheduleRestNotifications()).toBe(true);
    expect(mockSetHandler).toHaveBeenCalledTimes(1);
    expect(mockSchedule).toHaveBeenCalledWith(
      expect.objectContaining({
        content: { title: 'Descanso terminado', body: 'Siguiente serie.' },
      }),
    );

    await module.cancelRestFinished('notif-1');
    expect(mockCancel).toHaveBeenCalledWith('notif-1');
  });

  it('registers the notification handler once, not on every schedule', async () => {
    mockExecutionEnvironment = ExecutionEnvironment.Bare;
    const module = loadModule();

    await module.scheduleRestFinished(90);
    await module.scheduleRestFinished(60);

    expect(mockSetHandler).toHaveBeenCalledTimes(1);
    expect(mockSchedule).toHaveBeenCalledTimes(2);
  });

  it('does not schedule when the lifter denies permission', async () => {
    mockExecutionEnvironment = ExecutionEnvironment.Bare;
    mockGetPermissions.mockResolvedValueOnce({ granted: false });
    mockRequestPermissions.mockResolvedValueOnce({ granted: false });
    const module = loadModule();

    await expect(module.scheduleRestFinished(90)).resolves.toBeNull();
    expect(mockSchedule).not.toHaveBeenCalled();
  });

  it('schedules the «temporizador terminado» ping with its own text', async () => {
    mockExecutionEnvironment = ExecutionEnvironment.Bare;
    const module = loadModule();

    await expect(module.scheduleIntervalFinished(480)).resolves.toBe('notif-1');
    expect(mockSchedule).toHaveBeenCalledWith(
      expect.objectContaining({
        content: { title: 'Temporizador terminado', body: 'Buen trabajo.' },
        trigger: expect.objectContaining({ seconds: 480 }),
      }),
    );
  });

  it('degrades the interval ping to a no-op inside Expo Go and for a non-positive time', async () => {
    const module = loadModule();
    await expect(module.scheduleIntervalFinished(480)).resolves.toBeNull();
    expect(mockSchedule).not.toHaveBeenCalled();

    mockExecutionEnvironment = ExecutionEnvironment.Bare;
    const native = loadModule();
    await expect(native.scheduleIntervalFinished(0)).resolves.toBeNull();
    expect(mockSchedule).not.toHaveBeenCalled();
  });

  it('returns null for a non-positive rest instead of scheduling', async () => {
    mockExecutionEnvironment = ExecutionEnvironment.Bare;
    const module = loadModule();

    await expect(module.scheduleRestFinished(0)).resolves.toBeNull();
    expect(mockSchedule).not.toHaveBeenCalled();
  });
});
