/**
 * Ingredient groups for the ingredient list, derived from the steps: each
 * named sub-assembly (a step with an `id`, like "tangzhong") is a group of
 * the ingredients it contains; everything else forms an unnamed group.
 * Rows within a group are contiguous because the step rules require it.
 */
import { analyseSteps, type IngredientInput, type StepInput } from './steps';

export interface IngredientGroup {
  /** Sub-assembly id ("yeast-mix"), or undefined for the main mixture. */
  id: string | undefined;
  /** Ingredient indexes, in order. */
  rows: number[];
}

export function ingredientGroups(
  ingredients: readonly IngredientInput[],
  steps: readonly StepInput[],
): IngredientGroup[] {
  const { nodes } = analyseSteps(ingredients, steps);
  const named = nodes
    .filter((n) => steps[n.index]!.id !== undefined)
    .map((n) => ({ id: steps[n.index]!.id!, first: n.first, last: n.last }));

  const groups: IngredientGroup[] = [];
  ingredients.forEach((_, row) => {
    // The innermost named sub-assembly that contains this row.
    const owner = named
      .filter((n) => n.first <= row && row <= n.last)
      .sort((a, b) => a.last - a.first - (b.last - b.first))[0];
    const id = owner?.id;
    const current = groups[groups.length - 1];
    if (current && current.id === id) current.rows.push(row);
    else groups.push({ id, rows: [row] });
  });
  return groups;
}
