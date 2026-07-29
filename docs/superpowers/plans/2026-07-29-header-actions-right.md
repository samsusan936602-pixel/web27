# Header Actions Right Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Keep search, account, cart, and the mobile menu grouped at the top-right of the site header, with the account button visible on every viewport.

**Architecture:** The header markup is already centralized in `assets/js/layout.js`, so this change should stay in CSS. Add one static regression test that guards the layout contract, then update `assets/css/main.css` to push `.header-actions` to the right edge and remove the mobile-only `#accountBtn` hiding rule.

**Tech Stack:** Static HTML/CSS/JavaScript, Node.js assertion tests, Playwright/Chromium visual verification.

---

## File Structure

- Modify: `tests/js/responsive-css.test.js`
  - Responsibility: CSS regression assertions for responsive layout rules.
- Modify: `assets/css/main.css`
  - Responsibility: Global visual styling, including header layout and mobile header behavior.
- Create artifacts: `output/playwright/header-actions-20260729/`
  - Responsibility: Fresh visual evidence for desktop and mobile header checks.

### Task 1: Header Action Alignment

**Files:**
- Modify: `tests/js/responsive-css.test.js`
- Modify: `assets/css/main.css`

- [ ] **Step 1: Write the failing test**

Add these assertions to `tests/js/responsive-css.test.js` after the existing CSS assertions:

```js
assert.match(
  css,
  /\.header-actions\s*\{[^}]*margin-left\s*:\s*auto\s*;/s,
  'header actions must stay pushed to the right edge of the header',
);
assert.doesNotMatch(
  css,
  /#accountBtn\s*\{[^}]*display\s*:\s*none\s*;/s,
  'account button must remain visible at mobile widths',
);
assert.match(
  css,
  /@media \(max-width:\s*600px\)[\s\S]*\.logo\s*\{[^}]*max-width\s*:\s*calc\(100% - 176px\)\s*;/,
  'mobile logo must reserve enough room for search, account, cart, and menu buttons',
);
assert.match(
  css,
  /@media \(max-width:\s*340px\)[\s\S]*\.site-header \.logo\s*\{[^}]*font-size\s*:\s*0\s*;/,
  'extra-narrow headers must visually collapse logo text to prevent overflow',
);
```

- [ ] **Step 2: Run the test to verify it fails**

Run:

```powershell
node tests/js/responsive-css.test.js
```

Expected: FAIL because `.header-actions` does not yet declare `margin-left: auto` in the base rule and `#accountBtn` is still hidden on mobile.
If the first two assertions already pass during later iterations, the extra-narrow assertion must still fail before adding the 340px CSS guard.

- [ ] **Step 3: Write minimal implementation**

In `assets/css/main.css`, change the base header actions rule from:

```css
.header-actions { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
```

to:

```css
.header-actions { display: flex; align-items: center; gap: 6px; flex-shrink: 0; margin-left: auto; }
```

In the first `@media (max-width: 600px)` block, remove this rule:

```css
#accountBtn { display: none; }
```

In the later `@media (max-width: 600px)` block, change the mobile logo reservation from:

```css
.logo {
  max-width: calc(100% - 126px);
  gap: 7px;
  font-size: 1.08rem;
  line-height: 1;
}
```

In the `@media (max-width: 340px)` block, change the logo fallback from:

```css
.site-header .logo em {
  display: none;
}
```

to:

```css
.site-header .logo {
  max-width: 28px;
  gap: 0;
  font-size: 0;
}

.site-header .logo .mark {
  flex: 0 0 28px;
}

.site-header .logo em {
  display: none;
}
```

to:

```css
.logo {
  max-width: calc(100% - 176px);
  gap: 7px;
  font-size: 1.08rem;
  line-height: 1;
}
```

- [ ] **Step 4: Run focused tests to verify green**

Run:

```powershell
node tests/js/responsive-css.test.js
node tests/js/mobile-product.test.js
```

Expected: both commands exit 0 and print their `: ok` messages.

- [ ] **Step 5: Run all JS tests**

Run:

```powershell
Get-ChildItem tests/js/*.test.js | ForEach-Object { node $_.FullName }
```

Expected: all 12 JS tests exit 0.

- [ ] **Step 6: Capture fresh browser evidence**

Create fresh desktop and mobile header screenshots in `output/playwright/header-actions-20260729/` using a local HTTP server and Chromium.

Expected evidence:
- `home-1440.png`
- `home-390.png`
- `home-320.png`

Verify in browser measurement output:
- Search, account, cart are visible.
- Hamburger is visible at mobile widths.
- Header action group sits on the right side of the header.
- No horizontal overflow at 320px.

- [ ] **Step 7: Review diff and commit**

Run:

```powershell
git diff -- assets/css/main.css tests/js/responsive-css.test.js docs/superpowers/plans/2026-07-29-header-actions-right.md
git status --short --branch
git add docs/superpowers/plans/2026-07-29-header-actions-right.md tests/js/responsive-css.test.js assets/css/main.css
git commit -m "fix: align header actions right"
```

Expected: commit includes only the plan, the focused CSS regression test, and the CSS header fix.

## Self-Review

- Spec coverage: The test and CSS changes cover top-right grouping, always-visible account button, compact header spacing, unchanged markup behavior, and 44px action buttons.
- Placeholder scan: No TBD/TODO/later placeholders are present.
- Type consistency: CSS selectors and test file paths match the existing codebase: `.header-actions`, `#accountBtn`, `.logo`, and `tests/js/responsive-css.test.js`.
