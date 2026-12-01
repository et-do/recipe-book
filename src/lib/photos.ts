/**
 * Recipe photos: an image next to the recipe with the same name,
 * content/recipes/<category>/<slug>.jpg (or .jpeg, .png, .webp). Astro
 * optimises them at build time (responsive sizes, modern formats).
 */
import type { ImageMetadata } from 'astro';

const files = import.meta.glob<ImageMetadata>('/content/recipes/**/*.{jpg,jpeg,png,webp}', {
  eager: true,
  import: 'default',
});

const bySlug = new Map<string, ImageMetadata>();
for (const [path, image] of Object.entries(files)) {
  const slug = path.split('/').pop()!.replace(/\.[^.]+$/, '');
  bySlug.set(slug, image);
}

/** The recipe's photo, if it has one. */
export const photoFor = (slug: string): ImageMetadata | undefined => bySlug.get(slug);
