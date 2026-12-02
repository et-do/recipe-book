---
title: Chicken Paprikás
description: Hungarian chicken braised in a paprika and sour cream sauce, with nokedli folded through.
tags: [chicken, hungarian]
yield: { qty: 6, unit: servings, singular: serving }
time: { active: 35, total: 85 }
equipment: [large Dutch oven, sheet pan for broiling, spaetzle scraper for the nokedli (optional)]

ingredients:
  - { id: lard, item: pork lard, qty: 25, unit: g, alt: 2 tbsp }
  - { id: chicken, item: chicken pieces, qty: 1360, unit: g, alt: 3 lb, note: 'bone-in, skin-on' }
  - { id: onions, item: yellow onions, qty: 300, unit: g, alt: 2 medium, note: very finely chopped }
  - { id: garlic, item: garlic, qty: 10, unit: g, alt: 2 cloves, note: finely minced }
  - { id: tomatoes, item: Roma tomatoes, qty: 170, unit: g, alt: 2 Roma, note: seeded and finely diced }
  - { id: pepper, item: Hungarian pepper, qty: 120, unit: g, alt: 1 pepper, note: 'diced; optional' }
  - { id: paprika, item: sweet Hungarian paprika, qty: 24, unit: g, alt: 3–4 tbsp }
  - { id: salt, item: sea salt, qty: 9, unit: g, alt: 1½ tsp }
  - { id: black-pepper, item: black pepper, qty: 1, unit: g, alt: ½ tsp, note: freshly ground }
  - { id: broth, item: chicken broth, qty: 480, unit: g }
  - { id: flour, item: all-purpose flour, qty: 24, unit: g, alt: 3 tbsp }
  - { id: sour-cream, item: full-fat sour cream, qty: 180, unit: g, note: room temperature }
  - { id: cream, item: heavy cream, qty: 60, unit: g }
  - { id: fish-sauce, item: fish sauce, qty: 18, unit: g, alt: 1 tbsp }
  - { id: nokedli, item: nokedli, qty: null, note: 'one batch, freshly cooked' }
  - { id: dill, item: fresh dill, qty: 9, unit: g, note: chopped }
  - { id: lemon, item: lemon juice, qty: 20, unit: g, alt: ½ lemon }

steps:
  - do: brown
    use: [lard, chicken]
    id: browned-chicken
    text: Heat {lard} in the Dutch oven and brown {chicken} on all sides.
    detail: then lift onto a plate
    minutes: 10
    note: Leave the fat in the pot.
  - do: fry
    use: [onions]
    start: true
    text: Fry {onions} in the same fat until golden.
    minutes: 10
  - do: fry
    use: [garlic, tomatoes, pepper]
    minutes: 3
  - do: stir in
    use: [paprika, salt, black-pepper]
    text: Take the pot off the heat and stir in {paprika}, {salt} and {black-pepper}.
    minutes: 1
    note: Off the heat, because paprika turns bitter if it scorches.
  - do: simmer
    use: [browned-chicken, broth]
    text: Return {browned-chicken} to the pot, pour in {broth}, bring to a boil, then cover and simmer.
    id: stew
    detail: covered, medium-low; 40 min once it boils
    minutes: 45
    note: The chicken should be mostly covered. When it's done, lift it out onto a plate again.
  - do: stir together
    use: [flour, sour-cream, cream]
    start: true
    id: cream-paste
    detail: smooth paste
    minutes: 2
  - do: whisk in
    use: [stew, cream-paste]
    text: Whisk {cream-paste} into {stew} and simmer until it thickens.
    start: true
    detail: whisk constantly
    minutes: 3
    note: Whisk the paste into the sauce a little at a time so it doesn't go lumpy.
  - do: season
    use: [fish-sauce]
    text: Season with {fish-sauce}, and black pepper to taste.
    minutes: 1
  - do: fold in
    use: [nokedli, dill, lemon]
    detail: dill to taste
    minutes: 2
    note: Keep a little dill back for the top.
  - do: serve
    detail: broiled chicken on top · dill
    minutes: 5
    note: >-
      Broil the chicken close to the element for 3–4 minutes, until the skin
      crisps again, then serve it on top of the sauce. Garnish with dill.
---

## Notes

- Lard is traditional and gives the best flavour.
- Use full-fat sour cream at room temperature, or the sauce can split or go lumpy.
- Boneless, skinless chicken needs a shorter simmer, about 20 minutes.

## Substitutions

- **Lard**: butter, same weight.

## Serve with

Nokedli (Hungarian dumplings), folded through the sauce. Recipe to come.
