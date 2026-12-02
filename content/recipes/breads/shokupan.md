---
title: Shokupan
description: Soft, fluffy Japanese milk bread with a tangzhong, baked as a rolled loaf in a pullman pan.
tags: [bread, japanese]
yield: { qty: 1, unit: loaves, singular: loaf }
time: { active: 45, total: 375 }
equipment: [saucepan, stand mixer with dough hook, pullman loaf pan (one per loaf), rolling pin, kitchen scale]

prep:
  - Grease the loaf pans and a proofing bowl

ingredients:
  - { id: tz-milk, item: milk, qty: 62.5, unit: g }
  - { id: tz-flour, item: bread flour, qty: 12.5, unit: g }
  - { id: milk, item: whole milk, qty: 285, unit: g }
  - { id: honey, item: honey, qty: 13.5, unit: g }
  - { id: yeast, item: instant yeast, qty: 4, unit: g, alt: 1¼ tsp }
  - { id: bread-flour, item: bread flour, qty: 455, unit: g }
  - { id: milk-powder, item: milk powder, qty: 25, unit: g }
  - { id: sugar, item: sugar, qty: 22.5, unit: g }
  - { id: salt, item: kosher salt, qty: 9.5, unit: g }
  - { id: butter, item: unsalted butter, qty: 33.5, unit: g, note: room temperature }

steps:
  - do: cook
    minutes: 3
    use: [tz-milk, tz-flour]
    text: Whisk {tz-milk} and {tz-flour} in a saucepan over low heat.
    detail: until 65 °C
    note: >-
      Whisk constantly until it turns into a thick, pudding-like paste that
      holds the lines of the whisk, 2–3 minutes. See [[tangzhong]].
  - do: cool
    minutes: 15
    id: tangzhong
    detail: to warm
    note: Leave it in a bowl while the yeast wakes up; it should feel warm, not hot, when it goes into the dough.
  - do: warm
    minutes: 1
    use: [milk, honey]
    start: true
    detail: microwave ~60 s · lukewarm
    note: Aim for 35–40 °C, warm to the touch. Much hotter harms the yeast.
  - do: stir in
    minutes: 15
    use: [yeast]
    id: yeast-mix
    detail: until frothy
  - do: mix
    minutes: 2
    use: [bread-flour, milk-powder, sugar, salt]
    start: true
    detail: in the mixer bowl
  - do: mix in
    minutes: 3
    use: [yeast-mix, tangzhong]
  - do: rest
    minutes: 20
    detail: covered
  - do: knead
    minutes: 7
    detail: on low speed
    note: Dice the butter into 2.5 cm cubes while it kneads.
  - do: knead in
    minutes: 7
    use: [butter]
    detail: one speed faster
    note: >-
      Add the butter a few cubes at a time. Knead until the dough passes the
      [[windowpane-test]].
  - do: proof
    minutes: 90
    detail: covered, somewhere warm, until doubled
    note: Or cover and proof in the fridge for 24 hours.
  - do: divide
    minutes: 5
    detail: degas · 4 pieces per loaf
  - do: pre-shape
    minutes: 20
    detail: tight balls, then rest covered
    note: >-
      Flatten each piece into a thick disc, fold the edges into the middle
      while turning it to build tension, then flip it and roll it into a
      smooth ball. Cover loosely while they rest.
  - do: shape
    minutes: 15
    detail: rolled cylinders · 4 per pan
    note: >-
      Roll each ball into a rectangle about 35 × 15 cm. Fold the long sides to
      the middle so they fully overlap, then roll it out long, flat and
      narrow. Pinch the top corners together into a point, then roll it up
      towards you, stretching the dough away as you go. Place each cylinder in
      the pan, seam down.
  - do: proof
    minutes: 90
    detail: covered, until it fills 80 % of the pan
    note: Preheat the oven to 220 °C during the last 30 minutes.
  - do: bake
    minutes: 27
    detail: 220 °C
  - do: cool
    minutes: 60
    detail: out of the pans, on a rack
    note: Turn the loaves out straight away. Let them cool fully before slicing; the crumb is still setting.
---

## Notes

- Each roll is about 230 g of dough.
- Instant yeast doesn't strictly need blooming. The 15 minutes shows the
  yeast is alive and gives the tangzhong time to cool.

## Substitutions

- **Kosher salt**: any salt works by weight. The brand only matters if you
  measure with spoons.

## Storage

Best fresh. Freeze sliced or whole, well wrapped, and thaw at room
temperature.
