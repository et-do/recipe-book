/**
 * Browser-side search over the Pagefind index built by `npm run build`.
 * Pagefind is loaded on first use, so pages that never search load nothing.
 * In `astro dev` there is no index; callers show a hint instead.
 */

export interface SearchHit {
  url: string;
  title: string;
  kind: string;
  excerpt: string;
}

interface PagefindResult {
  data(): Promise<{ url: string; excerpt: string; meta: Record<string, string> }>;
}
interface Pagefind {
  options(o: Record<string, unknown>): Promise<void>;
  debouncedSearch(
    q: string,
    o?: { filters?: Record<string, string> },
    ms?: number,
  ): Promise<{ results: PagefindResult[] } | null>;
  filters(): Promise<Record<string, Record<string, number>>>;
}

let loading: Promise<Pagefind | null> | undefined;

/** The Pagefind module, or null when there is no index (dev server). */
export function loadPagefind(): Promise<Pagefind | null> {
  loading ??= (async () => {
    try {
      const path = '/pagefind/pagefind.js';
      const pf = (await import(/* @vite-ignore */ path)) as Pagefind;
      await pf.options({ excerptLength: 22 });
      return pf;
    } catch {
      return null;
    }
  })();
  return loading;
}

/**
 * Search, debounced. Resolves to null when a newer search superseded this
 * one, and to undefined when search is unavailable.
 */
export async function search(
  query: string,
  { kind, limit = 8 }: { kind?: string | undefined; limit?: number } = {},
): Promise<SearchHit[] | null | undefined> {
  const pf = await loadPagefind();
  if (!pf) return undefined;
  const found = await pf.debouncedSearch(query, kind ? { filters: { kind } } : {}, 120);
  if (found === null) return null;
  const data = await Promise.all(found.results.slice(0, limit).map((r) => r.data()));
  return data.map((d) => ({
    url: d.url,
    title: d.meta.title ?? d.url,
    kind: d.meta.kind ?? '',
    excerpt: d.excerpt,
  }));
}
