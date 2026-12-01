import { describe, expect, it } from 'vitest';
import { ingredientGroups } from './groups';
import { fixtures } from './fixtures';

const ids = (...names: string[]) => names.map((id) => ({ id }));

describe('ingredientGroups', () => {
  it('puts a linear recipe in one unnamed group', () => {
    const r = fixtures.brownies;
    expect(ingredientGroups(r.ingredients, r.steps)).toEqual([{ id: undefined, rows: r.ingredients.map((_, i) => i) }]);
  });

  it('names groups after sub-assemblies and leaves the rest unnamed', () => {
    const ingredients = ids('milk', 'flour-a', 'water', 'yeast', 'flour', 'salt', 'butter');
    const steps = [
      { do: 'cook', use: ['milk', 'flour-a'], id: 'tangzhong' },
      { do: 'stir', use: ['water', 'yeast'], start: true, id: 'sponge' },
      { do: 'mix', use: ['flour', 'salt'], start: true },
      { do: 'mix in', use: ['sponge', 'tangzhong'] },
      { do: 'knead in', use: ['butter'] },
    ];
    expect(ingredientGroups(ingredients, steps)).toEqual([
      { id: 'tangzhong', rows: [0, 1] },
      { id: 'sponge', rows: [2, 3] },
      { id: undefined, rows: [4, 5, 6] },
    ]);
  });

  it('only gets valid recipes in these tests', async () => {
    const { analyseSteps } = await import('./steps');
    const ingredients = ids('flour', 'cocoa', 'butter', 'sugar');
    const steps = [
      { do: 'sift', use: ['flour', 'cocoa'], id: 'dry' },
      { do: 'mix', use: ['dry', 'butter'], start: true, id: 'batter' },
      { do: 'beat in', use: ['batter', 'sugar'], start: true },
    ];
    expect(analyseSteps(ingredients, steps).issues).toEqual([]);
  });

  it('uses the innermost sub-assembly when they nest', () => {
    const ingredients = ids('flour', 'cocoa', 'butter', 'sugar');
    const steps = [
      { do: 'sift', use: ['flour', 'cocoa'], id: 'dry' },
      { do: 'mix', use: ['dry', 'butter'], start: true, id: 'batter' },
      { do: 'beat in', use: ['batter', 'sugar'], start: true },
    ];
    expect(ingredientGroups(ingredients, steps)).toEqual([
      { id: 'dry', rows: [0, 1] },
      { id: 'batter', rows: [2] },
      { id: undefined, rows: [3] },
    ]);
  });
});
