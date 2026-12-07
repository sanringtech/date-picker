import { DEFAULT_DATE_TEXT_PATTERN, formatDateText, parseDateText } from './date-text';

describe('formatDateText', () => {
  const date = new Date(2026, 1, 3);

  it('defaults to yyyy/MM/dd with zero padding', () => {
    expect(DEFAULT_DATE_TEXT_PATTERN).toBe('yyyy/MM/dd');
    expect(formatDateText(date)).toBe('2026/02/03');
  });

  it('supports unpadded tokens and arbitrary literal separators', () => {
    expect(formatDateText(date, 'yyyy-M-d')).toBe('2026-2-3');
    expect(formatDateText(date, 'dd.MM.yyyy')).toBe('03.02.2026');
    expect(formatDateText(date, 'yyyy年M月d日')).toBe('2026年2月3日');
    expect(formatDateText(date, 'yyyyMMdd')).toBe('20260203');
  });

  it('formats null, undefined and Invalid Date as an empty string', () => {
    expect(formatDateText(null)).toBe('');
    expect(formatDateText(undefined)).toBe('');
    expect(formatDateText(new Date(Number.NaN))).toBe('');
  });

  it('round-trips through parseDateText', () => {
    for (const pattern of ['yyyy/MM/dd', 'yyyy-M-d', 'dd.MM.yyyy', 'yyyy年M月d日', 'yyyyMMdd']) {
      const text = formatDateText(new Date(2026, 11, 31), pattern);
      expect(parseDateText(text, pattern).date).toEqual(new Date(2026, 11, 31));
    }
  });
});

describe('parseDateText', () => {
  it('parses the default pattern to a local midnight Date', () => {
    expect(parseDateText('2026/02/03')).toEqual({ date: new Date(2026, 1, 3), error: null });
  });

  it('treats empty / whitespace / null text as an empty value, not an error', () => {
    expect(parseDateText('')).toEqual({ date: null, error: null });
    expect(parseDateText('   ')).toEqual({ date: null, error: null });
    expect(parseDateText(null)).toEqual({ date: null, error: null });
    expect(parseDateText(undefined)).toEqual({ date: null, error: null });
  });

  it('accepts single-digit month/day for MM/dd when separators are present (documented leniency)', () => {
    expect(parseDateText('2026/2/3').date).toEqual(new Date(2026, 1, 3));
    expect(parseDateText('2026/12/3').date).toEqual(new Date(2026, 11, 3));
  });

  it('trims surrounding whitespace', () => {
    expect(parseDateText('  2026/02/03 ').date).toEqual(new Date(2026, 1, 3));
  });

  it.each([
    '2026/02/30',
    '2026/13/01',
    '2026/00/10',
    '2026/01/00',
    '2025/02/29',
    '26/02/03',
    '2026-02-03',
    '2026/02/03x',
    '2026/002/03',
    'abc',
    '2026//03',
  ])('rejects "%s" as invalid', (text) => {
    expect(parseDateText(text)).toEqual({ date: null, error: 'invalid' });
  });

  it('accepts 29 Feb in a leap year', () => {
    expect(parseDateText('2028/02/29').date).toEqual(new Date(2028, 1, 29));
  });

  it('does not map years 0000–0099 to the 1900s', () => {
    const date = parseDateText('0026/02/03').date;
    expect(date?.getFullYear()).toBe(26);
  });

  it('requires exactly 2 digits for MM/dd when numeric tokens touch (yyyyMMdd)', () => {
    expect(parseDateText('20260203', 'yyyyMMdd').date).toEqual(new Date(2026, 1, 3));
    expect(parseDateText('2026023', 'yyyyMMdd').error).toBe('invalid');
  });

  it('supports other token orders and literal separators', () => {
    expect(parseDateText('3.2.2026', 'd.M.yyyy').date).toEqual(new Date(2026, 1, 3));
    expect(parseDateText('2026年2月3日', 'yyyy年M月d日').date).toEqual(new Date(2026, 1, 3));
    expect(parseDateText('2026-02-03', 'yyyy-MM-dd').date).toEqual(new Date(2026, 1, 3));
  });

  it('escapes regex metacharacters in literals', () => {
    expect(parseDateText('2026.02.03', 'yyyy.MM.dd').date).toEqual(new Date(2026, 1, 3));
    expect(parseDateText('2026x02x03', 'yyyy.MM.dd').error).toBe('invalid');
  });

  describe('bounds and disabled matchers', () => {
    const min = new Date(2026, 1, 10);
    const max = new Date(2026, 1, 20, 12, 0);

    it('reports min / max errors (inclusive, time-of-day ignored)', () => {
      expect(parseDateText('2026/02/09', undefined, { min, max })).toEqual({
        date: null,
        error: 'min',
      });
      expect(parseDateText('2026/02/21', undefined, { min, max })).toEqual({
        date: null,
        error: 'max',
      });
      expect(parseDateText('2026/02/10', undefined, { min, max }).error).toBeNull();
      expect(parseDateText('2026/02/20', undefined, { min, max }).error).toBeNull();
    });

    it('reports disabled matcher hits', () => {
      const isWeekend = (d: Date) => d.getDay() === 0 || d.getDay() === 6;
      // 2026-02-14 is a Saturday
      expect(parseDateText('2026/02/14', undefined, { disabled: isWeekend })).toEqual({
        date: null,
        error: 'disabled',
      });
      expect(
        parseDateText('2026/02/13', undefined, { disabled: [new Date(2026, 1, 13)] }).error,
      ).toBe('disabled');
      expect(parseDateText('2026/02/12', undefined, { disabled: isWeekend }).error).toBeNull();
    });

    it('checks invalid before min before max before disabled', () => {
      const all = { min, max, disabled: () => true };
      expect(parseDateText('2026/02/30', undefined, all).error).toBe('invalid');
      expect(parseDateText('2026/01/01', undefined, all).error).toBe('min');
      expect(parseDateText('2026/03/01', undefined, all).error).toBe('max');
      expect(parseDateText('2026/02/15', undefined, all).error).toBe('disabled');
    });

    it('treats null bounds as unbounded', () => {
      expect(parseDateText('1900/01/01', undefined, { min: null, max: null }).error).toBeNull();
    });
  });

  it('throws on a pattern missing a required token (programming error)', () => {
    expect(() => parseDateText('2026/02', 'yyyy/MM')).toThrow(/Unsupported date text pattern/);
    expect(() => parseDateText('2026/02/03/04', 'yyyy/MM/dd/dd')).toThrow();
  });
});
