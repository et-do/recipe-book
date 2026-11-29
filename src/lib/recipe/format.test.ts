import { describe, expect, it } from 'vitest';
import { formatQty, formatYield, scaleQty } from './format';

describe('scaleQty', () => {
  it('leaves unscaled amounts exactly as written', () => {
    expect(scaleQty(12.5, 1)).toBe(12.5);
    expect(scaleQty(1.3, 1)).toBe(1.3);
  });

  it('rounds to whole grams from 10 g up', () => {
    expect(scaleQty(910, 0.5)).toBe(455);
    expect(scaleQty(27, 0.5)).toBe(14);
    expect(scaleQty(67, 1.5)).toBe(101);
  });

  it('keeps one decimal below 10 g', () => {
    expect(scaleQty(19, 0.5)).toBe(9.5);
    expect(scaleQty(1.3, 0.5)).toBe(0.7);
    expect(scaleQty(8, 0.5)).toBe(4);
  });
});

describe('formatQty', () => {
  it('formats grams, counts and unmeasured amounts', () => {
    expect(formatQty({ qty: 115, unit: 'g' })).toBe('115 g');
    expect(formatQty({ qty: 2, unit: 'each' })).toBe('2');
    expect(formatQty({ qty: null })).toBe('');
  });

  it('applies the scale factor', () => {
    expect(formatQty({ qty: 910, unit: 'g' }, 0.5)).toBe('455 g');
    expect(formatQty({ qty: 1, unit: 'each' }, 0.5)).toBe('0.5');
    expect(formatQty({ qty: 1000, unit: 'g' }, 2)).toBe('2,000 g');
  });
});

describe('formatYield', () => {
  it('uses the singular form for exactly one, when given', () => {
    expect(formatYield({ qty: 2, unit: 'loaves', singular: 'loaf' })).toBe('2 loaves');
    expect(formatYield({ qty: 2, unit: 'loaves', singular: 'loaf' }, 0.5)).toBe('1 loaf');
    expect(formatYield({ qty: 2, unit: 'loaves' }, 0.5)).toBe('1 loaves');
  });

  it('scales and keeps fractions readable', () => {
    expect(formatYield({ qty: 16, unit: 'pieces' }, 1.5)).toBe('24 pieces');
    expect(formatYield({ qty: 1, unit: 'cake' }, 0.5)).toBe('0.5 cake');
  });
});
