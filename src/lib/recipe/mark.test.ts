import { describe, expect, it } from 'vitest';
import { recipeMark } from './mark';
import { fixtures } from './fixtures';

const ids = (...names: string[]) => names.map((id) => ({ id }));

describe('recipeMark', () => {
  it('draws a linear recipe as a staircase ending in one solid block', () => {
    const mark = recipeMark(ids('a', 'b', 'c'), [
      { do: 'mix', use: ['a', 'b'] },
      { do: 'add', use: ['c'] },
    ]);
    expect(mark).toEqual({
      rows: 3,
      cols: 2,
      blocks: [
        { col: 0, row: 0, span: 2, last: false },
        { col: 1, row: 0, span: 3, last: true },
      ],
      leadTo: [0, 0, 1],
    });
  });

  it('leaves out the steps after the last ingredient goes in', () => {
    const mark = recipeMark(ids('a', 'b'), [
      { do: 'mix', use: ['a', 'b'] },
      { do: 'proof' },
      { do: 'bake' },
    ]);
    expect(mark.cols).toBe(1);
    expect(mark.blocks).toEqual([{ col: 0, row: 0, span: 2, last: true }]);
  });

  it('gives different recipes different marks', () => {
    const marks = Object.values(fixtures).map((r) => JSON.stringify(recipeMark(r.ingredients, r.steps)));
    expect(new Set(marks).size).toBe(marks.length);
  });

  it('has exactly one solid block, spanning every row', () => {
    for (const r of Object.values(fixtures)) {
      const mark = recipeMark(r.ingredients, r.steps);
      const solid = mark.blocks.filter((b) => b.last);
      expect(solid).toHaveLength(1);
      expect(solid[0]).toMatchObject({ row: 0, span: mark.rows, col: mark.cols - 1 });
    }
  });
});
