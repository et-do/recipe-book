/**
 * A step as a sentence, in pieces a component can render: plain text,
 * ingredients (shown with their scaled amount) and named sub-assemblies
 * ("the tangzhong"). From the step's `text` when it has one, otherwise
 * generated: "Whisk" + "62.5 g milk and 12.5 g bread flour (tangzhong)".
 *
 * Pure, so it can be unit tested.
 */
import { analyseSteps, type IngredientInput, type StepInput } from './steps';
import { ingredientGroups } from './groups';

export type Piece =
  | { kind: 'text'; text: string }
  | { kind: 'ingredient'; row: number }
  | { kind: 'named'; id: string; name: string };

interface Item extends IngredientInput {
  item: string;
}
interface Step extends StepInput {
  text?: string | undefined;
}

const human = (id: string) => id.replace(/-/g, ' ');
const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * How each ingredient is named in steps. An ingredient whose name appears
 * more than once gets its group: "bread flour (tangzhong)" vs "bread flour".
 */
export function ingredientLabels(ingredients: readonly Item[], steps: readonly StepInput[]): string[] {
  const groupOf = new Map<number, string | undefined>();
  for (const g of ingredientGroups(ingredients, steps)) for (const row of g.rows) groupOf.set(row, g.id);
  const count = new Map<string, number>();
  for (const i of ingredients) count.set(i.item.toLowerCase(), (count.get(i.item.toLowerCase()) ?? 0) + 1);
  return ingredients.map((ing, row) => {
    const group = groupOf.get(row);
    return (count.get(ing.item.toLowerCase()) ?? 0) > 1 && group ? `${ing.item} (${human(group)})` : ing.item;
  });
}

/** "a", "a and b", "a, b and c" between pieces. */
function joined(pieces: Piece[]): Piece[] {
  return pieces.flatMap((p, i) =>
    i === 0 ? [p] : [{ kind: 'text', text: i === pieces.length - 1 ? ' and ' : ', ' } as Piece, p],
  );
}

export function stepSentence(ingredients: readonly Item[], steps: readonly Step[], index: number): Piece[] {
  const step = steps[index]!;
  const rowOf = new Map(ingredients.map((ing, row) => [ing.id, row]));

  if (step.text) {
    const out: Piece[] = [];
    let last = 0;
    for (const m of step.text.matchAll(/\{([^}]*)\}/g)) {
      if (m.index > last) out.push({ kind: 'text', text: step.text.slice(last, m.index) });
      const row = rowOf.get(m[1]!);
      out.push(row !== undefined ? { kind: 'ingredient', row } : { kind: 'named', id: m[1]!, name: `the ${human(m[1]!)}` });
      last = m.index + m[0].length;
    }
    if (last < step.text.length) out.push({ kind: 'text', text: step.text.slice(last) });
    return out;
  }

  const { nodes } = analyseSteps(ingredients, steps);
  const adds: Piece[] = nodes[index]!.inputs.flatMap((input): Piece[] => {
    if (input.kind === 'ingredient') return [{ kind: 'ingredient', row: input.row }];
    const from = steps[input.index]!;
    return from.id === undefined ? [] : [{ kind: 'named', id: from.id, name: `the ${human(from.id)}` }];
  });
  const verb: Piece = { kind: 'text', text: capitalise(step.do) };
  return adds.length ? [verb, { kind: 'text', text: ' ' }, ...joined(adds)] : [verb];
}
