import { clampToBounds, isWithinBounds } from './calendar-bounds';

describe('isWithinBounds', () => {
  const min = new Date(2026, 2, 10);
  const max = new Date(2026, 2, 20);

  it('treats absent bounds as unbounded', () => {
    expect(isWithinBounds(new Date(1900, 0, 1), null, null)).toBe(true);
    expect(isWithinBounds(new Date(2999, 0, 1), undefined, undefined)).toBe(true);
  });

  it('is inclusive at both ends', () => {
    expect(isWithinBounds(new Date(2026, 2, 10), min, max)).toBe(true);
    expect(isWithinBounds(new Date(2026, 2, 20), min, max)).toBe(true);
    expect(isWithinBounds(new Date(2026, 2, 9), min, max)).toBe(false);
    expect(isWithinBounds(new Date(2026, 2, 21), min, max)).toBe(false);
  });

  it('ignores time-of-day on the date and on both bounds', () => {
    expect(isWithinBounds(new Date(2026, 2, 20, 23, 59), min, new Date(2026, 2, 20, 0, 0))).toBe(
      true,
    );
    expect(isWithinBounds(new Date(2026, 2, 10, 0, 0), new Date(2026, 2, 10, 18, 0), max)).toBe(
      true,
    );
  });

  it('supports a single-sided bound', () => {
    expect(isWithinBounds(new Date(2000, 0, 1), null, max)).toBe(true);
    expect(isWithinBounds(new Date(2999, 0, 1), min, null)).toBe(true);
  });

  it('reports nothing in range when min is after max', () => {
    expect(isWithinBounds(new Date(2026, 2, 15), max, min)).toBe(false);
  });
});

describe('clampToBounds', () => {
  const min = new Date(2026, 2, 10, 15, 0);
  const max = new Date(2026, 2, 20);

  it('returns the same reference when already inside', () => {
    const date = new Date(2026, 2, 15);
    expect(clampToBounds(date, min, max)).toBe(date);
  });

  it('clamps to the violated bound at midnight', () => {
    expect(clampToBounds(new Date(2026, 0, 1), min, max)).toEqual(new Date(2026, 2, 10));
    expect(clampToBounds(new Date(2027, 0, 1), min, max)).toEqual(new Date(2026, 2, 20));
  });
});
