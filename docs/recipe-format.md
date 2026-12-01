# Recipe format (v1)

Status: **enforced.** The build checks every rule here
(`src/lib/recipe/schema.ts`, `src/lib/recipe/steps.ts`) and fails with a
message naming the file, field and step. Keep this file and the schema in
step.

A recipe is one Markdown file: structured YAML frontmatter (everything the site
needs to compute with) plus a short free-text body (everything a person needs
to read).

    content/recipes/<category>/<slug>.md

- `<category>` is just the subfolder name (`baking`, `mains`, `sauces`, ...).
  Create one when the first recipe needs it.
- `<slug>` is kebab-case and is the recipe's permanent id. The category folder
  is not part of the id, so a recipe can move category without breaking
  links. Two recipes with the same slug fail the build, even in different
  folders.
- An optional photo sits next to it with the same name: `<slug>.jpg` (or
  `.jpeg`, `.png`, `.webp`). The site resizes and compresses it at build
  time, so drop in the original. Without one, the recipe gets a panel in its
  category's colour.

## The recipe chart

The centrepiece of every recipe page is a chart in the "Cooking for Engineers"
style: ingredients are rows down the left, and each action is a cell spanning
the rows it combines, reading left to right in time.

    +--------------------------------------------------------------+
    | Butter and flour a 20 cm square pan                          |
    | Preheat oven to 175 °C                                       |
    +----------------------------+------+-----+-----+------+-------+
    | 115 g  unsalted butter     | melt |     |     |      |       |
    | 200 g  sugar               +------+ mix |     |      | bake  |
    | 2.5 g  vanilla extract     |      |     | mix | fold | 175°C |
    | 60 g   espresso            |      |     |     | in   | 30-40 |
    | 100 g  eggs (2 large)      +------+-----+     |      | min   |
    | 80 g   all-purpose flour   |                  |      |       |
    | 80 g   cocoa powder        |                  |      |       |
    | 1.3 g  baking soda         |                  |      |       |
    | 1.5 g  salt                |                  |      |       |
    +----------------------------+------------------+------+-------+

The chart is **generated** from `ingredients` + `steps`; nobody draws it by hand.

### Two phases, worked out from the steps

The site splits the steps in two, with nothing extra to write:

- **Bring it together**: every step up to the last one that adds something
  (an ingredient or a named sub-assembly). This is what the chart draws.
- **Then**: the steps after it, which all work on the finished mixture
  (proof, shape, bake, cool). These become a timeline whose bars are to
  scale, using each step's `minutes`. When every "Then" step has `minutes`,
  the page offers a start time and works out the clock time of each step,
  counting back from `time.total`.

Each thing is shown once. Amounts live in the ingredient list (and the
chart); written steps name ingredients without repeating amounts. On the
recipe page, "Bring it together" can be read as steps or as the chart, and
each step's `note` shows under the step, or as a numbered note under the
chart. "Then" is the timeline, with each step's `detail` and `note` under
its bar. The book uses the chart for "Bring it together".

The ingredient list is grouped by named sub-assembly (a step with an `id`,
such as `tangzhong`), so naming sub-assemblies well gives the list good
headings. Ticking an ingredient on the recipe page or tapping it in the book
is remembered in that browser and shared between the two.
(The sketch above is rough; the site renders the real thing.)

## Frontmatter

Keys are checked strictly: a misspelt or unknown key fails the build.

```yaml
title: Brownies
description: One-line summary shown in listings and on the book page.
tags: [chocolate, dessert]
yield: { qty: 16, unit: pieces }      # what the scaler multiplies
time: { active: 15, total: 55 }       # minutes
equipment: [20 cm square pan]
ratio_base: flour                     # optional: ingredient id that is 100 %

prep:                                 # full-width rows at the top of the chart
  - Butter and flour a 20 cm square pan
  - Preheat oven to 175 °C

ingredients:                          # order = row order in the chart
  - id: butter                        # short handle used by steps
    item: unsalted butter             # display name; auto-links to
                                      #   content/ingredients/<id>.md if present
    qty: 115
    unit: g
  - id: eggs
    item: eggs
    qty: 100
    unit: g
    alt: 2 large                      # secondary measure, shown in grey
  - id: baking-soda
    item: baking soda
    qty: 1.3
    unit: g
    alt: ¼ tsp

steps:                                # chronological
  - do: melt
    use: [butter]
  - do: mix
    use: [sugar, vanilla, espresso]
  - do: mix
    use: [eggs]
  - do: fold in
    use: [flour, cocoa, baking-soda, salt]
  - do: bake
    detail: 175 °C · 30–40 min
```

| Field         | Required | Notes                                                 |
| ------------- | -------- | ----------------------------------------------------- |
| `title`       | yes      |                                                       |
| `description` | yes      | One line.                                             |
| `tags`        | no       | kebab-case.                                           |
| `yield`       | yes      | `{ qty, unit, singular? }`; `unit` is free text (pieces, jar). `singular` is the unit for exactly one when it isn't `unit` (`unit: loaves, singular: loaf`), so the scaler can say "1 loaf". |
| `time`        | yes      | `{ active, total }` whole minutes; total ≥ active.    |
| `equipment`   | no       | Free text.                                            |
| `ratio_base`  | no       | An ingredient id weighed in `g`.                      |
| `prep`        | no       | Free text, one line each.                             |
| `ingredients` | yes      | At least one. Fields below.                           |
| `steps`       | yes      | At least one. Fields below.                           |
| `credits`     | no       | Sources that inspired or informed it. Fields below.   |

Ingredient fields:

| Field  | Required          | Notes                                                       |
| ------ | ----------------- | ----------------------------------------------------------- |
| `id`   | yes               | kebab-case handle for steps; unique within the recipe.     |
| `item` | yes               | Display name.                                               |
| `qty`  | yes               | A positive number, or `null` for unmeasured.                |
| `unit` | if `qty` is set   | `g` or `each`. Nothing else.                                |
| `alt`  | no                | Secondary measure: `¼ tsp`, `2 large`.                      |
| `note` | if `qty` is null  | `to taste`, `for dusting`.                                  |
| `ref`  | no                | Ingredient page id when it differs from `id`, e.g. two lots of sugar: `id: sugar-glaze`, `ref: sugar`. |

Credit fields (a web page, a book, a person):

| Field   | Required | Notes                                                 |
| ------- | -------- | ----------------------------------------------------- |
| `title` | yes      | `Serious Eats: Fudgy Brownies`, `Grandma`.            |
| `url`   | no       | `http(s)://` only.                                    |
| `note`  | no       | What came from it: `base ratio`, `espresso idea`.     |

```yaml
credits:
  - title: Serious Eats - Fudgy Brownies
    url: https://www.seriouseats.com/...
    note: base ratio
  - title: Grandma
```

Step fields:

| Field    | Required | Notes                                                    |
| -------- | -------- | -------------------------------------------------------- |
| `do`     | yes      | The action, short: `melt`, `fold in`.                    |
| `use`    | no       | Ingredient ids and named step results added now.         |
| `detail` | no       | Small print under the action: time, temperature, cue.   |
| `note`   | no       | A sentence or two for the written method: what to look for, why. Can contain `[[links]]`. Not shown in the chart. |
| `minutes` | no      | How long the step takes, whole minutes. Drives the timeline; give it to every step after the last ingredient goes in. |
| `start`  | no       | `true` begins a sub-assembly.                            |
| `id`     | no       | Names this step's result so a later step can `use` it.  |

### Step rules

- Each step acts on **the result of the previous step** plus whatever is in
  `use`. That one rule covers most recipes and keeps the list flat.
- Sub-assemblies (a frosting, a dry mix, a marinade made separately): give the
  step that finishes it an `id`, and reference that id in a later step's
  `use`. The step after a named one must have `start: true` (it begins
  something new). Example:

  ```yaml
  steps:
    - { do: sift, use: [flour, cocoa], id: dry }
    - { do: cream, use: [butter, sugar], start: true }
    - { do: fold in, use: [dry] }
  ```

The build fails if:

- an id in `use` is neither an ingredient nor a named step;
- an ingredient is never used, or used twice;
- a named result is never used, used twice, or used before it is made;
- `start: true` throws away an unnamed result;
- the last step has an `id` (the last step is the finished dish);
- a step acts on nothing (preheating and similar belong in `prep`);
- **a step's rows are not contiguous.** Everything a step contains so far
  must be one unbroken block of rows, or the chart cannot be drawn. Order
  `ingredients` in the order they go in, keeping each sub-assembly's
  ingredients together.

## Units

- **Mass in grams for everything that can be weighed**, including liquids,
  eggs and sticky things (honey, oil, milk).
- Amounts too small for a normal kitchen scale (under about 3 g) still get
  grams as `qty`, plus a spoon measure in `alt`.
- `alt` is also where "2 large", "1 shot", "1 tin" go.
- Temperatures in °C, lengths in cm, time in minutes.
- No cups, ounces or °F in source files. If imperial display is ever wanted,
  the site converts.
- Genuinely uncountable-by-weight things use `unit: each` ("1 bay leaf") or
  `qty: null` with a `note` ("salt, to taste").

## Body

Plain Markdown under the frontmatter. Text before the first heading is shown
as an introduction. All sections are optional, but only these `##` headings
are allowed (any other fails the build), in this order:

```markdown
## Notes
What matters, what to look for, what goes wrong.

## Why it works
The science, briefly.

## Substitutions
- **Espresso** → 60 g strong coffee, or 60 g water + 3 g instant espresso.

## Variations
Changes that make it a different thing worth naming.

## Storage
How long it keeps, freezing, reheating.

## Serve with
What goes with it; `[[links]]` to other recipes.

## Log
- 2026-11-12: 35 min was right in the glass pan.
```

Body text and step text are not scaled, so avoid totals that depend on the
batch size there ("4 pieces per loaf", not "8 pieces").

## Links

Wiki-style, by slug, across recipes, ingredients and techniques:

    [[brown-butter]]                  link text = target's title
    [[brown-butter|browned butter]]   custom link text

Broken links should fail the build. Each page lists its backlinks ("used in").

`content/ingredients/<id>.md` and `content/techniques/<slug>.md` are ordinary
wiki pages. Their frontmatter is `title` (required), `description` and
`tags` (optional). Ingredient pages are the home for general substitution and density
info, so recipes only carry what is specific to them.

## Where things appear

Every recipe is laid out from its file the same way. Nothing is placed by
hand, and each thing appears once.

**Recipe page (List)**

| Part | From |
| ---- | ---- |
| Header | `title`, `description`, `yield`, `time`, tags, scaler; photo or the recipe's mark |
| Ingredients | `ingredients`, grouped by named sub-assembly; `equipment` |
| Bring it together | `prep`, then the steps up to the last one that adds something, as Steps (with each `note`) or as the chart (notes numbered under it) |
| Then | the remaining steps: bar from `minutes`, `detail` and `note` underneath, clock times |
| After | body sections (Notes, Why it works, Substitutions, …), `credits`, pages that link here |

**Book: two spreads per recipe, always in this order**

| Page | Side | From |
| ---- | ---- | ---- |
| 1 About | left | photo or mark, `title`, `description`, `yield`, `time`, intro text, body sections, `credits` |
| 2 Gather | right | `ingredients` by group, `equipment` |
| 3 Bring it together | left | `prep`, the chart, numbered step notes |
| 4 Then | right | the timeline with `detail` and `note` (left out when a recipe has no "Then" steps) |

A page that's a little too long is fitted by shrinking its type (to 85 % at
most) and, on page 3, the chart (never below a readable size). Only content
too long even then continues onto an extra page, and only then can a blank
page appear inside a recipe. `npm run check:book` fails the build if a
recipe breaks this order.

## Derived on the site (never stored)

- Ratios / baker's percentages from `ratio_base`.
- Scaled quantities from `yield`: the recipe page's scaler multiplies every
  `qty` (rounded to whole grams from 10 g, one decimal below), hides `alt`
  measures while scaled, and keeps the choice in the URL (`?makes=1`).
- The two phases, the chart, the timeline and clock times, the ingredient
  groups and checklist, and the book pages.
