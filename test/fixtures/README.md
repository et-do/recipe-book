# Book test fixtures

Recipes and wiki pages that stress the book's layout: a very long recipe,
a wide chart with several sub-assemblies, a one-step recipe, a long
technique. They are never published.

CI builds the site from them and runs `scripts/check-book.mjs`:

    CONTENT_DIR=test/fixtures/content npm run build
    npx astro preview --port 4322 &
    node scripts/check-book.mjs http://localhost:4322

They follow `docs/recipe-format.md` like real recipes, so the build also
checks them against the schema and step rules.
