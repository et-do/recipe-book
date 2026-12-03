# recipe-book

A personal recipe collection. Recipes are Markdown files in `content/`; Astro
builds them into a flippable coil-bound book (the home page) and a
wiki-style site behind it, deployed to GitHub Pages.

Refer to the repo's owner as "the owner". Don't write their name, domain,
accounts or other personal details into repo files.

Don't record progress, branch or PR state here; it goes stale at once. Get
it from git (`git fetch`, `git status`, `git log origin/main`) and the code.

## Direction

- **The book is the home page** (`/`); the site is the **List**
  (`/recipes/`, with recipe, technique, ingredient, tag and search pages).
  A **Book | List** switch on every page (`src/components/TopBar.astro`)
  keeps your place both ways: a recipe page's Book goes to `/#slug`, and in
  the book List goes to the page for the spread you're on. `/book/` only
  redirects to `/` (keeping the `#slug`).
- **Look: quiet type, the recipes carry the personality.** Literata for
  titles and text, Inter for interface and numbers, warm paper, deep green
  accent (the book's cloth cover). Each recipe has a **mark**, a small
  diagram of how its ingredients come together, drawn from its steps
  (`src/lib/recipe/mark.ts`, `RecipeMark.astro`): on the cover, in the
  List, and in place of a photo. No slogans, no repeated titles, one
  search box. The owner rejected an "editorial magazine" look as
  derivative; avoid stock design tropes and filler. For new design work,
  show the owner screenshots before building.
- **Book**: coil binder, 3D page turns, keyboard / swipe / click,
  divider tabs attached to their chapter's sheet, linked contents, `#slug`
  addresses, scale buttons and tappable ingredients. Every recipe follows
  one fixed template: About | Ingredients, then the Method from a left-hand
  page (documented in `docs/recipe-format.md`, "Where things appear", and
  enforced by the book check). Pages are fitted rather than patched: no
  filler pages inside a recipe. On narrow screens a top-bound notepad whose
  page takes the screen's shape. It must work for any recipe from the YAML alone: pages
  are laid out in the browser (`src/scripts/book.ts`) from source rendered
  by `src/pages/index.astro`, and `npm run check:book` (CI, on real content
  and on the test fixtures in `test/fixtures/content`) fails if any page
  overflows or a recipe breaks the template. It runs at desktop, iPad
  (landscape and portrait) and iPhone sizes. When the book changes, run it
  and look at the screenshots it can save (`--shots <dir>`).
- **Cooking on an iPad or phone is the main use.** Recipe pages have:
  tickable ingredients, steps you check off, a timer on every timed step
  (chimes; survives reloads; tray at the bottom), clock times for "Then",
  "Keep screen on" (wake lock), and the scaler. Keep tap targets 44 px,
  text boxes 16 px or more (or iOS zooms), and mind safe areas.

## What the owner wants

- A repo that is well organised and obvious to add recipes to.
- Recipes laid out the traditional way (ingredients, then numbered steps)
  and written so they can't be misread: amounts in the steps, a time or cue
  on every step. The owner tried a "Cooking for Engineers" chart and dropped
  it as hard to read; don't bring it back.
- Grams for every ingredient that can sensibly be weighed.
- Real recipes only. Never add placeholder or example recipes to
  `content/`. The brownie example lives only in `docs/recipe-format.md`
  and the test fixtures.
- Suggestions welcome, but propose them; don't add scope unasked. Proposed
  and not yet approved: baker's percentages; print stylesheet for a real binder;
  per-recipe log of tweaks; ingredient pages as the home for substitutions
  and densities.

## Layout

    content/                 everything published; Markdown only, no code
      recipes/<category>/<slug>.md
      ingredients/<id>.md
      techniques/<slug>.md
    templates/recipe.md      starting point for a recipe
    docs/recipe-format.md    the recipe format (v1, enforced)
    docs/commits.md          commit types and how releases work
    src/lib/recipe/          schema, step rules, phases, groups, sentences, marks, scaling (tested)
    src/lib/wiki/            [[link]] resolution and Markdown plugins (tested)
    src/components/, src/pages/, src/layouts/, src/styles/   the site
    src/pages/index.astro, src/scripts/book.ts, src/styles/book.css   the book (home page)
    scripts/                 screenshot, scratch-content check, book check
    test/fixtures/content/   awkward recipes for the book check; never published
    .devcontainer/           dev environment

The site reads `content/` from the repo root. Recipes never live in `src/`.

## Recipes

- Read `docs/recipe-format.md` before touching a recipe or the schema. Keep
  the format doc, `src/lib/recipe/schema.ts` and `templates/recipe.md` in
  step.
- Recipes are data: the method, scaling, marks and book pages are all
  generated from the frontmatter.
- Entry id = file name; category = folder. Slugs are unique across recipes,
  ingredients and techniques, and permanent once published.
- Body and step text is not scaled, so don't write totals that depend on
  batch size ("4 pieces per loaf", not "8 pieces").
- Keep recipe text short and imperative.
- When converting a recipe the owner sends: keep their tested quantities as
  the source, convert to grams, °C and cm, and list everything you guessed
  so they can confirm it.

## Decisions

- **Astro at the repo root, strict TypeScript.** Content collections use
  the `glob` loader on `content/`, with Zod schemas. Static and
  Markdown-native; pages ship no JavaScript apart from small islands
  (search, scaler, ingredient ticks, timeline clock, the book). Fonts are
  self-hosted (fontsource); photos are optimised by `astro:assets`.
- **Search: Pagefind**, with our own UI (`src/components/SiteSearch.astro`,
  `src/pages/search.astro`). It only works on the built site
  (`npm run build && npm run preview`), not in `npm run dev`.
- **`CONTENT_DIR`** (default `content`) points the build at another
  content folder; CI uses it to build the book from the test fixtures.
- **GitHub Pages via GitHub Actions.** The custom domain is set in the repo's
  Pages settings (no `public/CNAME`); the site URL is `site` in
  `astro.config.mjs`. Never change DNS records.
- **Units:** grams first (liquids too), °C, cm, minutes. Spoon and count
  measures only as a secondary `alt`.
- **Links:** `[[slug]]` wiki links; a broken link fails the build.

## Workflow

- One topic per branch, from an up-to-date `main`: `feat/<topic>` for site
  code, `recipe/<slug>` for content. Keep content and site code in separate
  branches.
- Never commit or push; the owner does. Give them the exact commands.
- Commit messages follow `docs/commits.md`: Conventional Commits with the
  cookbook types (`recipe`, `tweak`, `wiki`, `feat`, `fix`, plus hidden
  housekeeping types), one or two sentences, no `Co-authored-by` trailer.
  commitlint enforces this in a `commit-msg` hook and in CI; check a
  message with `printf '%s' "<msg>" | npx commitlint`.
- Don't use the `gh` CLI. For a pull request, give the owner the "create a
  pull request" link that `git push` prints. Merge with a merge commit or
  rebase, never squash: release-please builds the changelog from each
  commit.
- release-please keeps a release PR open; merging it tags a version. The
  site deploys on every push to `main` regardless.
- Scratch content for trying out the site goes in `content/` with a `tmp-`
  or `zz-tmp` name prefix. The pre-commit hook and CI reject it; delete it
  when done.
- Before handing work over: `npm run check`, `npm test`, `npm run build`,
  and for book or recipe-page changes `npm run check:book` (against the dev
  server or a preview). For anything visual, take screenshots with the dev
  server running:
  `npm run screenshot -- <path> <out.png> [width]`. Save them in the
  scratchpad, not the repo.

## Dev environment

- Devcontainer on a Windows host with Docker Desktop. The workspace is a
  Windows bind mount.
- Claude Code state (conversations, login, memory) and shell history are
  bind-mounted from `%USERPROFILE%\.devcontainer-state\recipe-book\` on the
  host. Never move them into a Docker volume: a Docker Desktop update once
  wiped every named volume, and all chat history with it. Don't change this
  mount without asking the owner.
- `node_modules` is a named volume (safe to lose; `npm install` restores
  it), so it looks empty on the host.
- File-change events don't reach the container, so Vite polls
  (`astro.config.mjs`). `server.host: true` makes the forwarded port 4321
  work.
- `npm run dev` starts Astro in the background and returns; manage it with
  `npx astro dev status` / `logs` / `stop`. If new content files 404,
  restart it. A first start after dependency changes can take over 30 s,
  which `npm run dev` gives up on; run `npx astro dev --ignore-lock` as a
  background process instead. `astro preview` also backgrounds itself; stop
  it with `npx astro preview stop`.
- After a build with `CONTENT_DIR` set, run `npx astro sync` (or delete
  `.astro` and `node_modules/.astro`) so the dev server sees real content.
- `git push` works through VS Code's credential forwarding.
- Line endings are LF everywhere.
