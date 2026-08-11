# Practical guidance collage design

## Goal

Refine the homepage `Practical guidance` section so it reads as a compact editorial entry point rather than a large hero. Preserve the existing four source-backed guide images, guide links, copy, typography family, and workshop palette.

## Approved direction: workbench collage

- Reduce the section heading scale by about 20% and tighten the heading-to-grid and section vertical space.
- Replace the current equal-card grid with a 12-column desktop collage.
  - Guide one is the visual anchor: a medium-large portrait tile at the left.
  - Guides two and three form a staggered, unequal-height pair on the right.
  - Guide four is a short, wide tile across the lower part of the composition.
- Keep the reading sequence explicit in DOM order: 1, 2, 3, 4. The visual arrangement may be asymmetric, but every guide remains a complete, clearly linked card.
- Use the existing article titles, metadata, excerpts, and real product photographs. Images use `object-fit: cover` with per-tile focal positions rather than padding each product image inside an oversized frame.
- Retain the existing hover affordance, with only a restrained image scale and no layout shift.

## Responsive behavior

- At tablet widths, use a compact two-column layout: the anchor spans the first row and the remaining three cards follow in balanced tiles.
- At mobile widths, return to one column in the same 1–4 reading order. Use a fixed, modest media height so no guide image dominates the screen.
- Preserve visible keyboard focus, whole-card links, image alternative text, and readable contrast.

## Acceptance criteria

- The section is visibly shorter than the existing implementation at desktop width.
- All four guide cards remain visible, clickable, and visually distinct without an oversized image block.
- The collage has a deliberate Z-shaped eye path, not a random masonry arrangement.
- Desktop, tablet, and mobile layouts have no overlap, clipped copy, or inaccessible target.
- Existing pages, guide URLs, article data, and source-backed product imagery are unchanged.
