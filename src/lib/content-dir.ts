/**
 * Where content lives: `content/` normally. CI points CONTENT_DIR at the
 * test fixtures (test/fixtures/content) to check the book with long, short
 * and awkward recipes that are never published.
 */
export const CONTENT_DIR = process.env.CONTENT_DIR ?? 'content';
