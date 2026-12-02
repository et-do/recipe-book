---
title: Layer Cake
description: Several sub-assemblies and a long main chain, for a wide chart.
tags: [cake, test]
yield: { qty: 1, unit: cake }
time: { active: 90, total: 240 }
ingredients:
  - { id: flour, item: flour, qty: 300, unit: g }
  - { id: cocoa, item: cocoa, qty: 60, unit: g }
  - { id: soda, item: baking soda, qty: 6, unit: g, alt: 1 tsp }
  - { id: sugar, item: sugar, qty: 300, unit: g }
  - { id: eggs, item: eggs, qty: 150, unit: g, alt: 3 large }
  - { id: oil, item: oil, qty: 120, unit: g }
  - { id: buttermilk, item: buttermilk, qty: 240, unit: g }
  - { id: coffee, item: hot coffee, qty: 240, unit: g }
  - { id: syrup-sugar, item: sugar, qty: 100, unit: g, ref: sugar }
  - { id: syrup-water, item: water, qty: 100, unit: g }
  - { id: butter, item: butter, qty: 250, unit: g }
  - { id: icing, item: icing sugar, qty: 400, unit: g }
  - { id: vanilla, item: vanilla, qty: 5, unit: g }
steps:
  - { do: sift, use: [flour, cocoa, soda], id: dry, minutes: 2 }
  - { do: whisk, use: [sugar, eggs], start: true, minutes: 2 }
  - { do: stream in, use: [oil], minutes: 2 }
  - { do: beat, detail: 2 min }
  - { do: fold in, use: [dry], minutes: 2 }
  - { do: stir in, use: [buttermilk], minutes: 2 }
  - { do: whisk in, use: [coffee], minutes: 2 }
  - { do: rest, detail: 10 min }
  - { do: pour, detail: two pans }
  - { do: bake, detail: 175 °C · 30 min, id: sponges }
  - { do: boil, use: [syrup-sugar, syrup-water], start: true, id: syrup, minutes: 2 }
  - { do: beat, use: [butter, icing, vanilla], start: true, id: frosting, minutes: 2 }
  - { do: soak, use: [sponges, syrup], start: true, minutes: 2 }
  - { do: stack and frost, use: [frosting], minutes: 30 }
  - { do: chill, minutes: 60 }
---

Text before the first heading, as an introduction.
