// Checks the book at several window sizes, so it stays right as recipes are
// added: no page overflows, no chart shrunk too small to read, recipes open
// on a left-hand page, every contents entry has a page number, every
// section is reachable by its #anchor, page turns work, no script errors.
//
//   node scripts/check-book.mjs [base-url] [--shots <dir>]
//
// base-url defaults to http://localhost:4321 (the dev server); CI uses the
// built site (`astro preview`). Exits 1 if anything fails. --shots saves a
// screenshot of every spread (or every page on a phone) for review.
import { chromium } from 'playwright';

const args = process.argv.slice(2);
const shotsAt = args.indexOf('--shots');
const shots = shotsAt >= 0 ? args.splice(shotsAt, 2)[1] : null;
const base = (args[0] ?? 'http://localhost:4321').replace(/\/$/, '');
const sizes = [
  [1920, 1080],
  [1280, 800],
  [1024, 700],
  [390, 844],
];

const failures = [];
const fail = (size, msg) => failures.push(`${size}: ${msg}`);

const browser = await chromium.launch();
try {
  for (const [w, h] of sizes) {
    const size = `${w}x${h}`;
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    page.on('pageerror', (e) => fail(size, `script error: ${e.message}`));
    page.on('console', (m) => m.type() === 'error' && fail(size, `console error: ${m.text()}`));
    await page.goto(`${base}/`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.__book && window.__book.pages.length > 0, null, { timeout: 20000 });
    const book = await page.evaluate(() => window.__book);
    console.log(`${size}: ${book.mode}, ${book.pages.length} pages, ${Object.keys(book.anchors).length} anchors`);

    for (const p of book.pages) {
      if (p.overflow) fail(size, `page ${p.i} (${p.name}, ${p.kind}) overflows by ${p.over?.[0]}px across, ${p.over?.[1]}px down`);
      if (p.smallChart !== null) fail(size, `page ${p.i} (${p.name}): chart shrunk to ${p.smallChart}x, too small to read`);
    }

    // The recipe template (docs/recipe-format.md, "Where things appear"):
    // About, Gather, Bring it together, Then, in that order; About and
    // Bring it together on left-hand pages; no blank page inside a recipe
    // unless a page before it had to continue.
    const ORDER = ['about', 'gather', 'together', 'then'];
    const recipes = new Map();
    for (const p of book.pages) {
      if (!p.recipe) continue;
      if (!recipes.has(p.recipe)) recipes.set(p.recipe, []);
      recipes.get(p.recipe).push(p);
    }
    for (const [slug, list] of recipes) {
      const from = list.findIndex((p) => p.kind === 'about');
      const own = list.slice(from).filter((p, k, all) => p.kind !== 'blank' || all.slice(k).some((q) => q.kind !== 'blank'));
      let last = 0;
      for (const p of own) {
        if (p.kind === 'blank') {
          if (!book.pages[p.i - 1]?.continued) fail(size, `${slug}: blank page ${p.i} inside the recipe`);
          continue;
        }
        const o = ORDER.indexOf(p.kind);
        if (o < last) fail(size, `${slug}: page ${p.i} (${p.kind}) is out of order`);
        last = Math.max(last, o);
        if (book.mode === 'spread' && (p.kind === 'about' || p.kind === 'together') && !p.continued && p.i % 2 === 0) {
          fail(size, `${slug}: ${p.kind} page ${p.i} should be a left-hand page`);
        }
      }
      for (const kind of ['about', 'gather', 'together']) {
        if (!own.some((p) => p.kind === kind)) fail(size, `${slug}: no ${kind} page`);
      }
      const shrunk = own.filter((p) => p.zoom < 1).map((p) => `${p.kind} ${Math.round(p.zoom * 100)}%`);
      if (shrunk.length) console.log(`  ${slug}: fitted ${shrunk.join(', ')}`);
    }
    const blankNumbers = await page.evaluate(() =>
      [...document.querySelectorAll('[data-fit] [data-page-of]')].filter((e) => !e.textContent.trim()).map((e) => e.dataset.pageOf),
    );
    if (blankNumbers.length) fail(size, `contents entries without a page number: ${blankNumbers.join(', ')}`);

    for (const [anchor, index] of Object.entries(book.anchors)) {
      await page.evaluate((a) => (location.hash = a), anchor);
      await page.waitForTimeout(60);
      const visible = await page.evaluate(() => window.__book.visible);
      if (!visible.includes(index)) fail(size, `#${anchor} should show page ${index}, shows ${visible.join(',')}`);
    }

    await page.evaluate(() => (location.hash = ''));
    await page.keyboard.press('Home');
    await page.waitForTimeout(100);
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(1000);
    if ((await page.evaluate(() => window.__book.pos)) !== 1) fail(size, 'ArrowRight did not turn the page');

    if (shots) {
      const { mkdirSync } = await import('node:fs');
      mkdirSync(shots, { recursive: true });
      const steps = book.mode === 'spread' ? Math.ceil(book.pages.length / 2) + 1 : book.pages.length;
      await page.addStyleTag({ content: '.book-app { --flip: 0s; } .book-fit.jump { animation: none; }' });
      await page.keyboard.press('Home');
      for (let k = 0; k < steps; k++) {
        await page.waitForTimeout(120);
        await page.screenshot({ path: `${shots}/${size}-${String(k).padStart(2, '0')}.png` });
        await page.keyboard.press('ArrowRight');
      }
    }
    await page.close();
  }
} finally {
  await browser.close();
}

if (failures.length) {
  console.error(`\nBook check failed:\n${failures.map((f) => `  - ${f}`).join('\n')}`);
  process.exit(1);
}
console.log('\nBook check passed.');
