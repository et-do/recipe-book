import { describe, expect, it } from 'vitest';
import { splitPhases, timeline } from './phases';
import { fixtures } from './fixtures';

const bread = [
  { do: 'mix', use: ['flour', 'water'], minutes: 5 },
  { do: 'knead in', use: ['butter'], minutes: 10 },
  { do: 'proof', minutes: 90 },
  { do: 'shape', minutes: 15 },
  { do: 'bake', detail: '220 °C', minutes: 30 },
];

describe('splitPhases', () => {
  it('ends the first phase at the last step that adds something', () => {
    expect(splitPhases(bread).together).toBe(2);
  });

  it('counts a named sub-assembly joining late as adding something', () => {
    const steps = [
      { do: 'whip', use: ['cream'], id: 'frosting' },
      { do: 'bake', use: ['flour'], start: true },
      { do: 'cool' },
      { do: 'frost', use: ['frosting'] },
    ];
    expect(splitPhases(steps).together).toBe(4);
  });

  it('keeps every fixture valid: the first phase ends on a step without an id', () => {
    for (const r of Object.values(fixtures)) {
      const { together } = splitPhases(r.steps);
      expect(together).toBeGreaterThan(0);
      expect(r.steps[together - 1]!.id).toBeUndefined();
    }
  });
});

describe('timeline', () => {
  it('lists the steps after the first phase with start times counted back from the total', () => {
    expect(timeline(bread, 150)).toEqual([
      { step: 2, label: 'proof', detail: undefined, minutes: 90, startsAt: 15 },
      { step: 3, label: 'shape', detail: undefined, minutes: 15, startsAt: 105 },
      { step: 4, label: 'bake', detail: '220 °C', minutes: 30, startsAt: 120 },
    ]);
  });

  it('gives no start times when a step has no minutes', () => {
    const steps = bread.map((s) => (s.do === 'shape' ? { do: 'shape' } : s));
    expect(timeline(steps, 150).every((e) => e.startsAt === undefined)).toBe(true);
  });

  it('gives no start times when the steps add up to more than the total', () => {
    expect(timeline(bread, 60).every((e) => e.startsAt === undefined)).toBe(true);
  });

  it('is empty when nothing follows the first phase', () => {
    expect(timeline(bread.slice(0, 2), 15)).toEqual([]);
  });
});
