import { describe, expect, it } from 'vitest';
import { ingredientLabels, stepSentence, type Piece } from './sentence';

const ingredients = [
  { id: 'tz-milk', item: 'milk' },
  { id: 'tz-flour', item: 'bread flour' },
  { id: 'flour', item: 'bread flour' },
  { id: 'salt', item: 'salt' },
  { id: 'butter', item: 'butter' },
];
const steps = [
  { do: 'cook', use: ['tz-milk', 'tz-flour'], id: 'tangzhong' },
  { do: 'mix', use: ['flour', 'salt'], start: true },
  { do: 'mix in', use: ['tangzhong'] },
  { do: 'knead in', use: ['butter'] },
  { do: 'proof' },
];

/** Pieces as a readable string, ingredients as [label]. */
const say = (pieces: Piece[]) =>
  pieces
    .map((p) => (p.kind === 'text' ? p.text : p.kind === 'named' ? p.name : `[${ingredientLabels(ingredients, steps)[p.row]}]`))
    .join('');

describe('ingredientLabels', () => {
  it('names the group only for ingredients whose name repeats', () => {
    expect(ingredientLabels(ingredients, steps)).toEqual(['milk', 'bread flour (tangzhong)', 'bread flour', 'salt', 'butter']);
  });
});

describe('stepSentence', () => {
  it('builds "Verb a and b" from the step', () => {
    expect(say(stepSentence(ingredients, steps, 0))).toBe('Cook [milk] and [bread flour (tangzhong)]');
    expect(say(stepSentence(ingredients, steps, 1))).toBe('Mix [bread flour] and [salt]');
  });

  it('names sub-assemblies, and leaves the carried mixture implicit', () => {
    expect(say(stepSentence(ingredients, steps, 2))).toBe('Mix in the tangzhong');
    expect(say(stepSentence(ingredients, steps, 4))).toBe('Proof');
  });

  it('uses the step text when there is one, filling in placeholders', () => {
    const written = steps.map((s, i) => (i === 3 ? { ...s, text: 'Add {butter} a little at a time to {tangzhong}.' } : s));
    expect(say(stepSentence(ingredients, written, 3))).toBe('Add [butter] a little at a time to the tangzhong.');
  });

  it('joins three or more with commas', () => {
    const three = [{ do: 'mix', use: ['tz-milk', 'flour', 'salt'] }];
    expect(say(stepSentence(ingredients, three, 0))).toBe('Mix [milk], [bread flour] and [salt]');
  });
});
