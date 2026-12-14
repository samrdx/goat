import { routineIdForDate, weekdayOf } from '@/domain/weekly-plan';

describe('weekly plan helpers', () => {
  it('numbers weekdays Monday=1 to Sunday=7 from the local calendar', () => {
    // 14 December 2026 is a Monday; local-time constructors keep this timezone independent.
    const expected = [1, 2, 3, 4, 5, 6, 7];
    expected.forEach((weekday, offset) => {
      expect(weekdayOf(new Date(2026, 11, 14 + offset, 12, 0, 0))).toBe(weekday);
    });
  });

  it('uses the local day even just after midnight and just before it', () => {
    expect(weekdayOf(new Date(2026, 11, 14, 0, 0, 1))).toBe(1);
    expect(weekdayOf(new Date(2026, 11, 14, 23, 59, 59))).toBe(1);
    expect(weekdayOf(new Date(2026, 11, 20, 23, 59, 59))).toBe(7);
  });

  it('returns the routine planned for the weekday of the date', () => {
    const plan = { 1: 'torso-a', 2: 'pierna-a', 5: 'pierna-b' };

    expect(routineIdForDate(new Date(2026, 11, 14, 9), plan)).toBe('torso-a');
    expect(routineIdForDate(new Date(2026, 11, 15, 9), plan)).toBe('pierna-a');
    expect(routineIdForDate(new Date(2026, 11, 18, 9), plan)).toBe('pierna-b');
  });

  it('returns null for an unplanned weekday and for an empty plan', () => {
    expect(routineIdForDate(new Date(2026, 11, 16, 9), { 1: 'torso-a' })).toBeNull();
    expect(routineIdForDate(new Date(2026, 11, 20, 9), {})).toBeNull();
  });
});
