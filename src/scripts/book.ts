/**
 * The book's layout engine and controls. See src/pages/book.astro.
 *
 * Pages are a fixed canvas (CANVAS) scaled as a whole to fit the window, so
 * a page looks the same at any size. Flowing sections are paginated by
 * measuring: everything goes on a page, then whole blocks (list rows,
 * method steps, paragraphs) move to continuation pages until nothing
 * overflows. Lists split by moving items into a twin list on the next page.
 *
 * Two modes, picked by which shows pages bigger:
 * - spread: two-page spreads around a coil, leaves turning in 3D. Recipes
 *   and chapters open on a left-hand page (a blank notes page fills in).
 * - pad: a top-bound notepad, one page at a time, flipping upward.
 */

type Mode = 'spread' | 'pad';

const CANVAS: Record<Mode, { w: number; h: number }> = {
  spread: { w: 540, h: 760 },
  pad: { w: 400, h: 740 },
};
/** Containers whose children can be split across pages. */
const SPLITTABLE =
  'section.method, .phase, ol, ul, .ing, .ing-group, .aside, .body-text, .tl, .toc-chapter, .fitw, .chart-scroll, table.chart, table.chart > tbody, .then';
/** Never leave these at the bottom of a page without what follows them. */
const KEEP_WITH_NEXT = 'h2, h3, h4, h5, .kicker, .tl h4';
/** Pages without a page number. */
const UNNUMBERED = new Set(['cover', 'endpaper', 'opener', 'photo', 'backcover', 'blank']);
/** A chart shrunk below this is flagged (and fails the book check). */
const MIN_CHART_ZOOM = 0.6;
const COIL_GAP = 26; // pad mode: room for the coil above the page

interface Page {
  el: HTMLElement;
  kind: string;
  name: string;
  url: string;
  chapter: string | undefined;
  anchor: string | undefined;
  /** A page a flowing section ran onto (not where it started). */
  continued?: boolean;
}

interface Tab {
  anchor: string;
  label: string;
  bg: string;
  ink: string;
}

const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel)!;
const source = $('[data-source]');
const stage = $('[data-stage]');
const fit = $('[data-fit]');
const where = $('[data-where]');
const prev = $<HTMLButtonElement>('[data-prev]');
const next = $<HTMLButtonElement>('[data-next]');
const siteLink = $<HTMLAnchorElement>('[data-switch="list"]');
const strip = $('[data-strip]');
const tabs: Tab[] = JSON.parse(source.dataset.tabs ?? '[]');
const sections = [...source.querySelectorAll<HTMLElement>(':scope > section')];

let mode: Mode | null = null;
let pages: Page[] = [];
let units: HTMLElement[] = []; // leaves (spread) or sheets (pad)
let pos = 0; // spread: leaves turned; pad: page index
const anchors = new Map<string, number>(); // anchor -> page index

// ---------- pagination ----------

const overflows = (pg: HTMLElement) => pg.scrollHeight > pg.clientHeight + 1 || pg.scrollWidth > pg.clientWidth + 1;

function newPage(section: HTMLElement, kind: string): { pg: HTMLElement; content: HTMLElement } {
  const pg = document.createElement('div');
  pg.className = `pg pg-${kind}`;
  // Which recipe this page belongs to, for ingredient ticks.
  const recipe = /^\/recipes\/([^/]+)\/$/.exec(section.dataset.url ?? '')?.[1];
  if (recipe) pg.dataset.recipe = recipe;
  const style = section.getAttribute('style');
  if (style) pg.setAttribute('style', style);
  const content = document.createElement('div');
  content.className = 'content';
  pg.append(content);
  return { pg, content };
}

let uid = 0;
/** Whether a container holds more than one block, at any depth, so it can be split. */
function canSplit(el: Element): boolean {
  if (!el.matches(SPLITTABLE)) return false;
  if (el.children.length > 1) return true;
  return el.children.length === 1 && canSplit(el.firstElementChild!);
}

/** Move the last block (descending into splittable containers) from src to the front of dst. */
function moveLast(src: HTMLElement, dst: HTMLElement): boolean {
  let s = src;
  let d = dst;
  const path: HTMLElement[] = [];
  for (;;) {
    const last = s.lastElementChild as HTMLElement | null;
    if (!last) return false;
    if (canSplit(last)) {
      path.push(last);
      last.dataset.uid ??= String(++uid);
      let twin = d.firstElementChild as HTMLElement | null;
      if (!twin || twin.dataset.twin !== last.dataset.uid) {
        twin = last.cloneNode(false) as HTMLElement;
        twin.removeAttribute('data-uid');
        twin.dataset.twin = last.dataset.uid;
        d.prepend(twin);
      }
      s = last;
      d = twin;
      continue;
    }
    d.prepend(last);
    // Containers emptied by the move would leave blank shells behind.
    for (const el of path.reverse()) if (!el.firstElementChild) el.remove();
    return true;
  }
}

/** How much of a page its content fills, 0 to 1. */
function fill(pg: HTMLElement): number {
  const last = pg.querySelector('.content')?.lastElementChild as HTMLElement | null;
  if (!last) return 0;
  return (last.offsetTop + last.offsetHeight) / pg.clientHeight;
}

/** The deepest last element of a page's content (what a reader sees last). */
function lastLeaf(el: HTMLElement): HTMLElement | null {
  let cur = el.lastElementChild as HTMLElement | null;
  while (cur && cur.matches(SPLITTABLE) && cur.lastElementChild) cur = cur.lastElementChild as HTMLElement;
  return cur;
}

/** Tag every cell of a chart with the column it starts in (rowspans and colspans included). */
function tagColumns(tbody: HTMLTableSectionElement) {
  if (tbody.dataset.tagged) return;
  const taken: boolean[][] = [];
  [...tbody.rows].forEach((tr, r) => {
    let c = 0;
    for (const cell of tr.cells) {
      while (taken[r]?.[c]) c++;
      cell.dataset.col = String(c);
      for (let dr = 0; dr < cell.rowSpan; dr++) for (let dc = 0; dc < cell.colSpan; dc++) (taken[r + dr] ??= [])[c + dc] = true;
      c += cell.colSpan;
    }
  });
  tbody.dataset.tagged = '1';
}

/**
 * After chart rows moved from `top` (one page) to `bottom` (the next), step
 * cells that spanned the break are cut at it and continued at the top of the
 * next page, in the same column.
 */
function mendSplitTable(top: HTMLTableSectionElement, bottom: HTMLTableSectionElement) {
  const rows = top.rows.length;
  const first = bottom.rows[0];
  if (!first) return;
  const carried: HTMLTableCellElement[] = [];
  for (const tr of top.rows) {
    for (const cell of tr.cells) {
      const end = tr.sectionRowIndex + cell.rowSpan;
      if (end <= rows) continue;
      const rest = cell.cloneNode(true) as HTMLTableCellElement;
      rest.rowSpan = end - rows;
      rest.classList.add('continued');
      cell.rowSpan = rows - tr.sectionRowIndex;
      carried.push(rest);
    }
  }
  carried.sort((a, b) => Number(a.dataset.col) - Number(b.dataset.col));
  for (const rest of carried) {
    const before = [...first.cells].find((c) => Number(c.dataset.col) > Number(rest.dataset.col));
    first.insertBefore(rest, before ?? null);
  }
}

/** Mend every chart split between two consecutive pages. */
function mendTables(top: HTMLElement, bottom: HTMLElement) {
  for (const twin of bottom.querySelectorAll<HTMLTableSectionElement>('table.chart > tbody[data-twin]')) {
    const orig = top.querySelector<HTMLTableSectionElement>(`tbody[data-uid="${twin.dataset.twin}"]`);
    if (!orig) continue;
    mendSplitTable(orig, twin);
    // Both halves the same width, so the step columns line up across the spread.
    const table = twin.closest('table')!;
    table.style.width = `${orig.closest('table')!.offsetWidth}px`;
  }
}

/** Shrink wide things (the chart) to the page width; flag a chart that gets too small. */
function fitWide(pg: HTMLElement) {
  for (const box of pg.querySelectorAll<HTMLElement>('.fitw')) {
    // A chart continued from the previous page keeps that page's size and layout.
    if (box.dataset.twin) continue;
    const t = box.firstElementChild as HTMLElement;
    const chart = t.querySelector('.chart');
    const tbody = chart?.querySelector('tbody');
    if (tbody) tagColumns(tbody);
    t.style.zoom = '';
    chart?.classList.remove('compact');
    const zoomNeeded = () => Math.min(1, box.clientWidth / t.scrollWidth);
    // Too wide to read when shrunk: try the compact layout first.
    if (chart && zoomNeeded() < MIN_CHART_ZOOM) chart.classList.add('compact');
    const z = zoomNeeded();
    if (z < 1) t.style.zoom = String(z);
    if (z < MIN_CHART_ZOOM) pg.dataset.smallChart = z.toFixed(2);
  }
}

function paginate(m: Mode): Page[] {
  const measure = document.createElement('div');
  measure.className = `book-measure mode-${m}`;
  measure.style.setProperty('--pw', `${CANVAS[m].w}px`);
  measure.style.setProperty('--ph', `${CANVAS[m].h}px`);
  document.body.append(measure);

  const out: Page[] = [];
  const blank = (s: HTMLElement): Page => {
    const { pg, content } = newPage(s, 'blank');
    content.innerHTML = '<p class="kicker">Notes</p><div class="lined"></div>';
    return { el: pg, kind: 'blank', name: 'Notes', url: s.dataset.url ?? '/', chapter: s.dataset.chapter, anchor: undefined };
  };

  for (const s of sections) {
    const kind = s.dataset.kind!;
    const meta = { kind, name: s.dataset.name ?? '', url: s.dataset.url ?? '/', chapter: s.dataset.chapter };
    // Spreads: index 0 is the cover (right); odd indexes are left-hand pages.
    if (m === 'spread' && s.dataset.start === 'left' && out.length % 2 === 0) out.push(blank(s));

    // A section that would start a new page carries on instead when the page
    // before is just the tail end of the same recipe's previous section
    // (less than half full), rather than leaving that page nearly empty.
    const prev = out[out.length - 1];
    const join =
      s.dataset.page === 'flow' &&
      // On a phone there are no left-hand pages, so "start on the left" can join too.
      (s.dataset.start === 'new' || (s.dataset.start === 'left' && m === 'pad' && kind !== 'photo' && kind !== 'opener')) &&
      prev?.continued === true &&
      prev.el.dataset.recipe !== undefined &&
      prev.el.dataset.recipe === newPage(s, kind).pg.dataset.recipe &&
      fill(prev.el) < 0.5;

    let first: { pg: HTMLElement; content: HTMLElement };
    if (join) {
      first = { pg: prev.el, content: prev.el.querySelector<HTMLElement>('.content')! };
      // The running head already names the recipe; skip the section's kicker.
      let lead = true;
      for (const child of s.children) {
        if (child.matches('.kicker')) continue;
        const copy = child.cloneNode(true) as HTMLElement;
        if (lead) copy.classList.add('joined'); // a rule above where it joins
        lead = false;
        first.content.append(copy);
      }
      fitWide(first.pg);
    } else {
      first = newPage(s, kind);
      for (const child of s.children) first.content.append(child.cloneNode(true));
      measure.append(first.pg);
      fitWide(first.pg);
      // A chart that runs onto a second page should face its continuation
      // across one spread, not hide it overleaf: start it on a left-hand page.
      if (m === 'spread' && kind === 'glance' && overflows(first.pg) && out.length % 2 === 0) out.push(blank(s));
      out.push({ el: first.pg, ...meta, anchor: s.dataset.anchor });
    }

    if (s.dataset.page !== 'flow') continue;
    let cur = first;
    while (overflows(cur.pg)) {
      const cont = newPage(s, kind);
      measure.append(cont.pg);
      let moved = 0;
      while (overflows(cur.pg) && moveLast(cur.content, cont.content)) moved++;
      // Don't strand a heading at the bottom of a page.
      let leaf = lastLeaf(cur.content);
      while (leaf && leaf.matches(KEEP_WITH_NEXT) && cur.content.textContent!.trim() !== leaf.textContent!.trim()) {
        moveLast(cur.content, cont.content);
        moved++;
        leaf = lastLeaf(cur.content);
      }
      // Nothing left on the page: one block is bigger than a page. Put it back and flag it.
      if (!cur.content.firstElementChild || moved === 0) {
        while (cont.content.firstElementChild) cur.content.append(cont.content.firstElementChild);
        cont.pg.remove();
        cur.pg.dataset.overflow = '1';
        break;
      }
      mendTables(cur.pg, cont.pg);
      fitWide(cont.pg);
      out.push({ el: cont.pg, ...meta, anchor: undefined, continued: true });
      cur = cont;
    }
  }

  // Running heads, page numbers, and the page index of each anchor.
  anchors.clear();
  out.forEach((p, i) => {
    if (p.anchor && !anchors.has(p.anchor)) anchors.set(p.anchor, i);
    if (!UNNUMBERED.has(p.kind)) {
      const folio = document.createElement('div');
      folio.className = 'folio';
      folio.textContent = String(i);
      const run = document.createElement('div');
      run.className = 'run';
      run.textContent = p.name;
      p.el.append(folio, run);
    }
    if (overflows(p.el)) p.el.dataset.overflow = '1';
  });
  // Contents and chapter lists: page numbers for every entry.
  for (const p of out) {
    for (const em of p.el.querySelectorAll<HTMLElement>('[data-page-of]')) {
      const i = anchors.get(em.dataset.pageOf!);
      em.textContent = i === undefined ? '' : String(i);
    }
  }
  measure.remove();
  return out;
}

// ---------- building the book ----------

function rings(n: number, vertical: boolean) {
  return Array.from({ length: n }, (_, i) => `<i style="${vertical ? 'top' : 'left'}:${i * 20}px"></i>`).join('');
}

function build(m: Mode) {
  mode = m;
  pages = paginate(m);
  const { w, h } = CANVAS[m];
  fit.innerHTML = '';
  fit.className = `book-fit mode-${m}`;
  fit.style.setProperty('--pw', `${w}px`);
  fit.style.setProperty('--ph', `${h}px`);
  document.body.dataset.mode = m;

  if (m === 'spread') {
    // The shell holds the 3D page stack plus the coil and tabs, which sit
    // flat on top of it: inside the 3D space, pages turning through the
    // coil's plane would make it flicker.
    const shell = document.createElement('div');
    shell.className = 'book-shell spread';
    shell.innerHTML = `<div class="coil">${rings(Math.floor((h - 44) / 20) + 1, true)}</div>`;
    const book = document.createElement('div');
    book.className = 'book spread';
    shell.prepend(book);
    for (let i = 0; i < pages.length; i += 2) {
      const leaf = document.createElement('div');
      leaf.className = 'leaf';
      const front = document.createElement('div');
      front.className = 'face front';
      front.append(pages[i]!.el);
      const back = document.createElement('div');
      back.className = 'face back';
      if (pages[i + 1]) back.append(pages[i + 1]!.el);
      leaf.append(front, back);
      book.append(leaf);
    }
    // Fore-edge tabs, one per chapter.
    let tabTop = 70;
    tabs.forEach((t) => {
      // Tall enough for the label, read vertically.
      const height = Math.max(84, t.label.length * 8.5 + 28);
      const a = document.createElement('a');
      a.className = 'edge-tab';
      a.href = `#${t.anchor}`;
      a.dataset.goto = t.anchor;
      a.dataset.page = String(anchors.get(t.anchor) ?? 0);
      a.style.cssText = `--tab:${t.bg};--tab-ink:${t.ink};top:${tabTop}px;height:${height}px`;
      tabTop += height + 8;
      a.innerHTML = `<span>${t.label}</span>`;
      shell.append(a);
    });
    fit.append(shell);
    units = [...book.querySelectorAll<HTMLElement>('.leaf')];
  } else {
    const shell = document.createElement('div');
    shell.className = 'book-shell pad-shell';
    shell.innerHTML = `<div class="coil">${rings(Math.floor((w - 44) / 20) + 1, false)}</div>`;
    const pad = document.createElement('div');
    pad.className = 'pad';
    shell.prepend(pad);
    for (const p of pages) {
      const sheet = document.createElement('div');
      sheet.className = 'sheet';
      const face = document.createElement('div');
      face.className = 'face front';
      face.append(p.el);
      sheet.append(face);
      pad.append(sheet);
    }
    fit.append(shell);
    units = [...pad.querySelectorAll<HTMLElement>('.sheet')];
  }
  paintTicks();
  units.forEach((u, i) =>
    u.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).closest('a, button, [data-tick]')) return;
      go(mode === 'spread' && i < pos ? -1 : 1);
    }),
  );
  exposeForTests();
}

// ---------- state and rendering ----------

const maxPos = () => (mode === 'spread' ? units.length : units.length - 1);
/** Page indexes currently visible. */
function visible(): number[] {
  if (mode === 'pad') return [pos];
  if (pos === 0) return [0];
  return [pos * 2 - 1, pos * 2].filter((i) => i < pages.length);
}
/** The anchor of the section the reader is in. */
function currentAnchor(): string | undefined {
  const at = Math.max(...visible());
  let best: [string, number] | undefined;
  for (const [a, i] of anchors) if (i <= at && (!best || i > best[1])) best = [a, i];
  return best?.[0];
}

function render(moving?: HTMLElement) {
  units.forEach((u, i) => {
    u.classList.toggle('flipped', i < pos);
    // Only the pages you can see cast shadows; a stack of shadows looks muddy.
    u.classList.toggle('top', mode === 'spread' ? i === pos || i === pos - 1 : i === pos);
    u.style.zIndex = String(mode === 'spread' ? (i < pos ? 10 + i : 10 + units.length - i) : units.length - i);
  });
  if (moving) {
    moving.style.zIndex = '400';
    const landed = (e: TransitionEvent) => {
      if (e.propertyName !== 'transform') return;
      moving.removeEventListener('transitionend', landed);
      render();
    };
    moving.addEventListener('transitionend', landed);
  }
  const book = fit.firstElementChild as HTMLElement;
  if (mode === 'spread') {
    book.classList.toggle('at-cover', pos === 0);
    book.classList.toggle('at-back', pos === units.length);
    // A chapter's tab sits on the left once its opener has been turned past.
    for (const tab of book.querySelectorAll<HTMLElement>('.edge-tab')) {
      const leaf = Math.floor(Number(tab.dataset.page) / 2);
      tab.classList.toggle('left', leaf < pos);
    }
  }
  const shown = visible().map((i) => pages[i]!);
  const names = [...new Set(shown.map((p) => p.name).filter(Boolean))];
  where.textContent = names.join(' · ');
  const main = shown[shown.length - 1]!;
  siteLink.href = shown.find((p) => p.url !== '/')?.url ?? (main.url === '/' ? '/recipes/' : main.url);
  const chapter = shown.find((p) => p.chapter)?.chapter;
  for (const a of document.querySelectorAll<HTMLElement>('.edge-tab, [data-strip] a')) {
    a.toggleAttribute('aria-current', a.dataset.goto === chapter || (!chapter && a.dataset.goto === 'contents' && pos > 0));
  }
  prev.disabled = pos === 0;
  next.disabled = pos === maxPos();
  document.body.toggleAttribute('data-at-cover', pos === 0);
  const anchor = currentAnchor();
  const hash = anchor ? `#${anchor}` : '';
  if (location.hash !== hash) history.replaceState(null, '', hash || location.pathname);
  exposeForTests();
}

function go(d: number) {
  const target = Math.max(0, Math.min(maxPos(), pos + d));
  if (target === pos) return;
  const moving = units[d > 0 ? pos : target];
  pos = target;
  render(moving);
}

/** Jump straight to a page: one flip if it's adjacent, otherwise a quick fade. */
function showPage(index: number) {
  const target = mode === 'spread' ? Math.ceil(index / 2) : index;
  if (Math.abs(target - pos) <= 1) {
    go(target - pos);
    return;
  }
  for (const u of units) u.style.transition = 'none';
  (fit.firstElementChild as HTMLElement).style.transition = 'none';
  pos = target;
  render();
  fit.classList.remove('jump');
  void fit.offsetWidth;
  fit.classList.add('jump');
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      for (const u of units) u.style.transition = '';
      (fit.firstElementChild as HTMLElement).style.transition = '';
    }),
  );
}

function goto(anchor: string, push: boolean): boolean {
  const index = anchors.get(anchor);
  if (index === undefined) return false;
  if (push) history.pushState(null, '', `#${anchor}`);
  showPage(index);
  return true;
}

// ---------- ingredient ticks (shared with the recipe page) ----------

function readTicks(recipe: string): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(`ticks:${recipe}`) ?? '[]'));
  } catch {
    return new Set();
  }
}

function paintTicks() {
  const cache = new Map<string, Set<string>>();
  for (const el of fit.querySelectorAll<HTMLElement>('[data-tick]')) {
    const recipe = el.closest<HTMLElement>('.pg')?.dataset.recipe;
    if (!recipe) continue;
    if (!cache.has(recipe)) cache.set(recipe, readTicks(recipe));
    el.classList.toggle('ticked', cache.get(recipe)!.has(el.dataset.tick!));
  }
}

function onTick(e: MouseEvent) {
  const el = (e.target as HTMLElement).closest<HTMLElement>('[data-tick]');
  const recipe = el?.closest<HTMLElement>('.pg')?.dataset.recipe;
  if (!el || !recipe || (e.target as HTMLElement).closest('a')) return;
  const ticks = readTicks(recipe);
  if (ticks.has(el.dataset.tick!)) ticks.delete(el.dataset.tick!);
  else ticks.add(el.dataset.tick!);
  try {
    if (ticks.size) localStorage.setItem(`ticks:${recipe}`, JSON.stringify([...ticks]));
    else localStorage.removeItem(`ticks:${recipe}`);
  } catch {
    /* storage unavailable: the tick just isn't remembered */
  }
  paintTicks();
}

// ---------- fitting to the window ----------

function layout() {
  const w = stage.clientWidth - 24;
  const h = stage.clientHeight - 16;
  // Room for the fore-edge tabs beside the spread.
  const spreadScale = Math.min(w / (CANVAS.spread.w * 2 + 80), h / CANVAS.spread.h);
  const padScale = Math.min(w / CANVAS.pad.w, h / (CANVAS.pad.h + COIL_GAP));
  const want: Mode = padScale > spreadScale * 1.4 ? 'pad' : 'spread';
  if (want !== mode) {
    // The chapter strip appears in pad mode and changes the room left for the
    // book, so measure again once this layout has applied.
    requestAnimationFrame(layout);
    const keep = mode ? currentAnchor() : location.hash.slice(1) || undefined;
    build(want);
    pos = 0;
    for (const u of units) u.style.transition = 'none';
    render();
    if (keep && anchors.has(keep)) showPage(anchors.get(keep)!);
    requestAnimationFrame(() => requestAnimationFrame(() => units.forEach((u) => (u.style.transition = ''))));
  }
  const { w: pw, h: ph } = CANVAS[mode!];
  const W = mode === 'spread' ? pw * 2 : pw;
  const H = mode === 'spread' ? ph : ph + COIL_GAP;
  const s = Math.min(mode === 'spread' ? spreadScale : padScale, 1.4);
  fit.style.width = `${W}px`;
  fit.style.height = `${H}px`;
  fit.style.transform = `translate(-50%, -50%) scale(${s})`;
}

// ---------- input ----------

function onLink(e: MouseEvent) {
  const a = (e.target as HTMLElement).closest('a');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
  if (a.dataset.goto) {
    if (goto(a.dataset.goto, true)) e.preventDefault();
    return;
  }
  // In-text links to recipes, techniques and ingredients stay in the book.
  const m = /^\/(?:recipes|techniques|ingredients)\/([^/]+)\/$/.exec(a.getAttribute('href') ?? '');
  // "Open recipe" deliberately leaves the book for the recipe's own page.
  if (a.classList.contains('open-recipe')) return;
  if (m && goto(m[1]!, true)) e.preventDefault();
}

function start() {
  layout();
  if (location.hash.length > 1) goto(decodeURIComponent(location.hash.slice(1)), false);
  addEventListener('resize', layout);
  prev.addEventListener('click', () => go(-1));
  next.addEventListener('click', () => go(1));
  stage.addEventListener('click', onLink);
  stage.addEventListener('click', onTick);
  // Ticks made on a recipe page in another tab show up when you come back.
  addEventListener('focus', paintTicks);
  strip.addEventListener('click', onLink);
  addEventListener('popstate', () => {
    const a = location.hash.slice(1);
    if (!a || !goto(decodeURIComponent(a), false)) showPage(0);
  });
  addEventListener('keydown', (e) => {
    if ((e.target as HTMLElement).closest('input, textarea')) return;
    if (['ArrowRight', 'PageDown', ' '].includes(e.key)) go(1);
    else if (['ArrowLeft', 'PageUp'].includes(e.key)) go(-1);
    else if (e.key === 'Home') showPage(0);
    else if (e.key === 'End') showPage(pages.length - 1);
    else return;
    e.preventDefault();
  });
  // Swipe: left/up = next, right/down = previous.
  let down: { x: number; y: number } | null = null;
  stage.addEventListener('pointerdown', (e) => (down = { x: e.clientX, y: e.clientY }));
  stage.addEventListener('pointerup', (e) => {
    if (!down) return;
    const dx = e.clientX - down.x;
    const dy = e.clientY - down.y;
    down = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 40) return;
    const along = mode === 'pad' && Math.abs(dy) > Math.abs(dx) ? dy : dx;
    go(along < 0 ? 1 : -1);
  });
}

/** State for scripts/check-book.mjs. */
function exposeForTests() {
  (window as unknown as { __book: unknown }).__book = {
    mode,
    pos,
    pages: pages.map((p, i) => ({
      i,
      kind: p.kind,
      name: p.name,
      anchor: p.anchor,
      overflow: p.el.dataset.overflow === '1',
      over: p.el.dataset.overflow === '1' ? [p.el.scrollWidth - p.el.clientWidth, p.el.scrollHeight - p.el.clientHeight] : null,
      smallChart: p.el.dataset.smallChart ? Number(p.el.dataset.smallChart) : null,
    })),
    anchors: Object.fromEntries(anchors),
    visible: mode ? visible() : [],
  };
}

document.fonts.ready.then(start);
