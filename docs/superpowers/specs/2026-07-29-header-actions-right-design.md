# Header actions alignment design

## Goal

Keep the global search, account, and cart controls visibly grouped at the far right of the site header on every viewport, including narrow mobile screens.

## Layout

- The header has three visual regions: brand at the left, primary navigation in the available middle area, and a fixed-width action group at the right.
- On desktop, the action group is pushed to the right edge of the existing header container. The primary navigation remains visually centered in the remaining space without changing its labels or links.
- At the existing compact breakpoint, primary navigation remains hidden and the menu control is shown. Search, account, cart, and menu appear together in the right-side action group.
- At very narrow widths, the logo may reduce or omit its italic wordmark according to the existing responsive rule, but the account control must not be hidden.

## Behavior and accessibility

- Existing search, account, cart, and mobile-menu behavior, IDs, labels, handlers, and 44px minimum touch targets remain unchanged.
- The account control continues to link to `account.html`; it is not moved into the mobile menu.
- The visual order and keyboard order remain search, account, cart, then menu when the menu is visible.

## Implementation boundaries

- Change only the shared header layout styles in `assets/css/main.css` unless a minimal markup hook is required.
- Do not change `assets/js/api.js`, cart/account behavior, product data, page content, or generated images.
- Remove the compact-screen rule that hides `#accountBtn`.

## Verification

1. A regression test first confirms that the account control is not suppressed by compact-screen CSS and remains in the shared header action group.
2. Browser checks at desktop, compact, and narrow mobile widths confirm all required actions are visible, ordered correctly, 44px or larger, and do not cause horizontal overflow.
3. Existing JavaScript tests and syntax checks continue to pass.
