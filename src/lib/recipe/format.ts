import type { IngredientLine } from './schema';

const number = new Intl.NumberFormat('en-CA', { maximumFractionDigits: 1 });

/**
 * A quantity multiplied by a scale factor, rounded to what a kitchen scale
 * can weigh: whole grams from 10 g up, one decimal below. Unscaled amounts
 * (factor 1) are returned exactly as written.
 */
export function scaleQty(qty: number, factor: number): number {
  if (factor === 1) return qty;
  const scaled = qty * factor;
  return scaled >= 10 ? Math.round(scaled) : Math.round(scaled * 10) / 10;
}

/** "115 g", "8", or "" for unmeasured (qty: null) ingredients. */
export function formatQty(ing: Pick<IngredientLine, 'qty' | 'unit'>, factor = 1): string {
  if (ing.qty === null) return '';
  const n = number.format(scaleQty(ing.qty, factor));
  return ing.unit === 'g' ? `${n} g` : n;
}

/** "2 loaves", "1 loaf" (uses the singular form when the recipe gives one). */
export function formatYield(y: { qty: number; unit: string; singular?: string | undefined }, factor = 1): string {
  const qty = Math.round(y.qty * factor * 100) / 100;
  return `${number.format(qty)} ${qty === 1 && y.singular ? y.singular : y.unit}`;
}
