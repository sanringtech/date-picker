import {
  CALENDAR_LOCALE_EN,
  CALENDAR_LOCALE_ZH_HANT_TW,
  calendarLocaleFor,
  withWeekStartsOn,
} from './calendar-locales';
import type { Day } from './calendar.types';

describe('CALENDAR_LOCALE_ZH_HANT_TW', () => {
  it('starts weeks on Sunday with single-character weekday labels indexed by getDay()', () => {
    expect(CALENDAR_LOCALE_ZH_HANT_TW.weekStartsOn).toBe(0);
    expect(CALENDAR_LOCALE_ZH_HANT_TW.weekdayLabels).toEqual([
      '日',
      '一',
      '二',
      '三',
      '四',
      '五',
      '六',
    ]);
  });

  it('has numeric month labels 1月…12月', () => {
    expect(CALENDAR_LOCALE_ZH_HANT_TW.monthLabels).toHaveLength(12);
    expect(CALENDAR_LOCALE_ZH_HANT_TW.monthLabels[0]).toBe('1月');
    expect(CALENDAR_LOCALE_ZH_HANT_TW.monthLabels[11]).toBe('12月');
  });

  it('is frozen so a shared preset cannot be mutated', () => {
    expect(Object.isFrozen(CALENDAR_LOCALE_ZH_HANT_TW)).toBe(true);
    expect(Object.isFrozen(CALENDAR_LOCALE_ZH_HANT_TW.weekdayLabels)).toBe(true);
    expect(Object.isFrozen(CALENDAR_LOCALE_ZH_HANT_TW.monthLabels)).toBe(true);
  });
});

describe('CALENDAR_LOCALE_EN', () => {
  it('uses Sunday week start, short weekday labels and full month names', () => {
    expect(CALENDAR_LOCALE_EN.weekStartsOn).toBe(0);
    expect(CALENDAR_LOCALE_EN.weekdayLabels).toEqual([
      'Sun',
      'Mon',
      'Tue',
      'Wed',
      'Thu',
      'Fri',
      'Sat',
    ]);
    expect(CALENDAR_LOCALE_EN.monthLabels[0]).toBe('January');
    expect(CALENDAR_LOCALE_EN.monthLabels[11]).toBe('December');
    expect(CALENDAR_LOCALE_EN.monthLabels).toHaveLength(12);
  });
});

describe('calendarLocaleFor', () => {
  it.each(['zh-Hant-TW', 'zh-TW', 'zh_TW', 'ZH-hant', 'zh-Hant-HK', 'zh-HK', 'zh-MO', ' zh-tw '])(
    'resolves %s to the zh-Hant-TW preset',
    (tag) => {
      expect(calendarLocaleFor(tag)).toBe(CALENDAR_LOCALE_ZH_HANT_TW);
    },
  );

  it.each(['en', 'en-US', 'en-GB', 'EN_us'])('resolves %s to the English preset', (tag) => {
    expect(calendarLocaleFor(tag)).toBe(CALENDAR_LOCALE_EN);
  });

  it.each(['', 'zh', 'zh-Hans', 'zh-CN', 'zh-Hans-TW', 'ja-JP', 'fr', 'english'])(
    'returns null for unsupported tag "%s" instead of guessing (I4)',
    (tag) => {
      expect(calendarLocaleFor(tag)).toBeNull();
    },
  );
});

describe('withWeekStartsOn', () => {
  it('returns a copy with the new week start and leaves the preset untouched', () => {
    const monday = withWeekStartsOn(CALENDAR_LOCALE_EN, 1);
    expect(monday.weekStartsOn).toBe(1);
    expect(monday.weekdayLabels).toBe(CALENDAR_LOCALE_EN.weekdayLabels);
    expect(monday).not.toBe(CALENDAR_LOCALE_EN);
    expect(CALENDAR_LOCALE_EN.weekStartsOn).toBe(0);
  });

  it.each([-1, 7, 1.5, Number.NaN])('throws on out-of-range week start %s', (day) => {
    expect(() => withWeekStartsOn(CALENDAR_LOCALE_EN, day as Day)).toThrow(RangeError);
  });
});
