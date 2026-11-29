# recipe-book

A personal recipe collection. Recipes are Markdown files in `content/`; Astro
builds them into a static wiki-style site, with a flippable coil-bound book
view still to come, deployed to GitHub Pages.

Refer to the repo's owner as "the owner". Don't write their name, domain,
accounts or other personal details into repo files.

Don't record progress, branch or PR state here; it goes stale at once. Get
it from git (`git fetch`, `git status`, `git log origin/main`) and the code.

## Direction

- **Design.** The site should be distinctive, beautiful and interactive,
  not a default docs look. Show the owner two or three directions as
  screenshots before building one.
- **Book view** at `/book`: coil binder, animated CSS 3D page flip,
  centred in the viewport, keyboard / swipe / click, one recipe per
  spread, generated from the same data. Respect `prefers-reduced-motion`.

## What the owner wants

- A repo that is well organised and obvious to add recipes to.
- Recipe pages built around a "Cooking for Engineers" chart (ingredient
  rows, action cells spanning the rows they combine), plus whatever else
  helps: ratios, substitutions, scaling.
- Grams for every ingredient that can sensibly be weighed.
- Real recipes only. Never add placeholder or example recipes to
  `content/`. The brownie example lives only in `docs/recipe-format.md`
  and the test fixtures.
- Suggestions welcome, but propose them; don't add scope unasked. Proposed
  and not yet approved: baker's percentages; cook mode (large type, screen
  wake lock, tick-off ingredients); print stylesheet for a real binder;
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
    src/lib/recipe/          schema, step rules, chart layout, scaling (tested)
    src/lib/wiki/            [[link]] resolution and Markdown plugins
    src/components/, src/pages/, src/layouts/   the site
    scripts/                 screenshot and scratch-content check
    .devcontainer/           dev environment

The site reads `content/` from the repo root. Recipes never live in `src/`.

## Recipes

- Read `docs/recipe-format.md` before touching a recipe or the schema. Keep
  the format doc, `src/lib/recipe/schema.ts` and `templates/recipe.md` in
  step.
- Recipes are data: the chart, method, scaling and book pages are all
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
  Markdown-native; pages ship no JavaScript apart from small islands (the
  scaler, later the book).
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
- Before handing work over: `npm run check`, `npm test`, `npm run build`.
  For anything visual, take screenshots with the dev server running:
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
  restart it.
- `git push` works through VS Code's credential forwarding.
- Line endings are LF everywhere.
