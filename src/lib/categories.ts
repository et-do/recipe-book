/**
 * A colour per category, used for chapter openers, photo-less cards and
 * book tabs. Known categories get a chosen colour; any new category gets a
 * stable one from the palette, so adding a folder needs no code change.
 */

const palette = [
  { bg: '#b9852a', ink: '#fffaf0' }, // ochre
  { bg: '#6f8a62', ink: '#f6fbf2' }, // sage
  { bg: '#9c4129', ink: '#fff5f0' }, // brick
  { bg: '#6d5a8a', ink: '#f6f0ff' }, // plum
  { bg: '#4d6f86', ink: '#eef6fc' }, // slate
  { bg: '#b8704f', ink: '#fff6f0' }, // clay
  { bg: '#3f6f5e', ink: '#eefaf5' }, // bottle
];

const chosen: Record<string, number> = {
  breads: 0,
  mains: 2,
  desserts: 3,
  sauces: 5,
  sides: 1,
};

export interface CategoryColour {
  bg: string;
  ink: string;
}

export function colourFor(category: string): CategoryColour {
  const known = chosen[category];
  if (known !== undefined) return palette[known]!;
  let h = 0;
  for (const c of category) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return palette[h % palette.length]!;
}
