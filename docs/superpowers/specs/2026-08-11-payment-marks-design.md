# Payment Marks: Framed Trust Strip

## Goal

Refine the accepted-payment marks in the site footer so they read as a deliberate, compact trust element rather than six isolated badges. Preserve every current payment method and existing checkout behavior.

## Selected Direction

Use the selected **A — Framed trust strip** treatment from the approved visual comparison:

- Wrap the six existing payment brand SVGs in one low-contrast surface with a thin translucent border and a restrained 10px radius.
- Reduce individual visual weight: 24px-high logos, 8px gaps, and 11px × 13px strip padding.
- Keep the current authentic brand SVGs, their accessible `role="img"` and `aria-label` values, and their source order.
- Remove the upward hover movement. A modest opacity and border-color change is sufficient; payment marks are informational rather than a primary action.

## Responsive Behavior

- Desktop: keep the single-line strip aligned with the footer’s legal and copyright content.
- Narrow layouts: allow the strip to wrap as needed, retain the same container and spacing, and center it where the existing footer centers.
- The cart summary’s centered payment marks will inherit the same treatment without adding new markup.

## Implementation Boundaries

- Edit only the existing `.payment-icons` CSS rules in `assets/css/main.css`.
- Do not change `assets/js/layout.js`, the payment-brand asset markup, payment availability, checkout copy, or backend behavior.
- No new images, fonts, libraries, or external network dependencies.

## Verification

- Add a focused Node assertion that checks the framed container, compact SVG size, subdued hover behavior, and wrapping support.
- Run the focused test, then the existing JavaScript test suite and CSS whitespace check.
- Confirm the rendered footer and cart payment group locally before deployment.
