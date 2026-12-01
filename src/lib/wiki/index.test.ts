import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { linkedSlugs, pageUrl, resolveLink, scanContent, wikilinksToHtml } from './index';

/** A throwaway content/ tree on disk, like the real one. */
function contentTree(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), 'wiki-test-'));
  for (const [path, body] of Object.entries(files)) {
    const full = join(root, path);
    mkdirSync(join(full, '..'), { recursive: true });
    writeFileSync(full, body);
  }
  return root;
}

const page = (title: string) => `---\ntitle: ${title}\n---\n\nBody.\n`;

let root: string;
beforeAll(() => {
  root = contentTree({
    'recipes/breads/shokupan.md': page('Shokupan'),
    'recipes/sauces/aioli.md': page('Aïoli'),
    'ingredients/bread-flour.md': page('Bread flour'),
    'techniques/tangzhong.md': page('Tangzhong'),
    'techniques/no-title.md': '---\ndescription: x\n---\n',
  });
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

describe('scanContent', () => {
  it('indexes every page by slug with its kind, title and URL', () => {
    const index = scanContent(root);
    expect([...index.keys()].sort()).toEqual(['aioli', 'bread-flour', 'no-title', 'shokupan', 'tangzhong']);
    expect(index.get('shokupan')).toMatchObject({ kind: 'recipe', title: 'Shokupan', url: '/recipes/shokupan/' });
    expect(index.get('bread-flour')).toMatchObject({ kind: 'ingredient', url: '/ingredients/bread-flour/' });
    expect(index.get('tangzhong')).toMatchObject({ kind: 'technique', url: '/techniques/tangzhong/' });
  });

  it('falls back to the slug when a page has no title', () => {
    expect(scanContent(root).get('no-title')!.title).toBe('no-title');
  });

  it('rejects a slug used twice, even across collections', () => {
    const clash = contentTree({ 'recipes/breads/tangzhong.md': page('A'), 'techniques/tangzhong.md': page('B') });
    try {
      expect(() => scanContent(clash)).toThrow(/slug "tangzhong" is used by both/);
    } finally {
      rmSync(clash, { recursive: true, force: true });
    }
  });

  it('copes with missing folders', () => {
    const empty = contentTree({ 'recipes/.keep': '' });
    try {
      expect(scanContent(empty).size).toBe(0);
    } finally {
      rmSync(empty, { recursive: true, force: true });
    }
  });
});

describe('links', () => {
  it('resolves a slug, trimming spaces', () => {
    expect(resolveLink(scanContent(root), ' tangzhong ', 'test').title).toBe('Tangzhong');
  });

  it('fails loudly on a broken link, naming where it is', () => {
    expect(() => resolveLink(scanContent(root), 'nope', 'recipes/x.md')).toThrow(/broken wiki link \[\[nope\]\] in recipes\/x\.md/);
  });

  it('turns text with links into escaped HTML', () => {
    const html = wikilinksToHtml('Use [[tangzhong]] & <see> [[bread-flour|strong flour]].', scanContent(root), 'test');
    expect(html).toBe(
      'Use <a class="wikilink" href="/techniques/tangzhong/">Tangzhong</a> &amp; &lt;see&gt; ' +
        '<a class="wikilink" href="/ingredients/bread-flour/">strong flour</a>.',
    );
  });

  it('lists the slugs a text links to', () => {
    expect(linkedSlugs('See [[a]], [[ b |B]] and [[c]].')).toEqual(['a', 'b', 'c']);
  });

  it('builds URLs per kind', () => {
    expect(pageUrl('recipe', 'x')).toBe('/recipes/x/');
  });
});
