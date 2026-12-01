/**
 * A recipe's mark: its chart reduced to shapes, used as the recipe's
 * picture when it has no photo, in lists, and on the book's cover. Every
 * recipe's mark is its own, because it is drawn from the recipe's steps.
 *
 * Only the "Bring it together" phase is drawn (see phases.ts), like the chart.
 */
import { layoutChart } from './chart';
import { splitPhases } from './phases';
import type { IngredientInput, StepInput } from './steps';

export interface MarkBlock {
  /** Step column, 0-based. */
  col: number;
  /** First ingredient row, 0-based. */
  row: number;
  /** Rows spanned. */
  span: number;
  /** The final step: drawn solid. */
  last: boolean;
}

export interface Mark {
  rows: number;
  cols: number;
  blocks: MarkBlock[];
  /** For each ingredient row, the column of the first step it goes into. */
  leadTo: number[];
}

export function recipeMark(ingredients: readonly IngredientInput[], steps: readonly StepInput[]): Mark {
  const { together } = splitPhases(steps);
  const chart = layoutChart(ingredients, steps.slice(0, together));
  const blocks: MarkBlock[] = [];
  const leadTo: number[] = [];
  chart.rows.forEach((row, r) => {
    // `gap` is the number of empty columns before the ingredient's first step.
    leadTo.push(row.gap);
    for (const cell of row.cells) {
      blocks.push({ col: cell.col - 1, row: r, span: cell.rowspan, last: cell.step === together - 1 });
    }
  });
  return { rows: chart.rows.length, cols: chart.columns, blocks, leadTo };
}
