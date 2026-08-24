# Practical Guidance Collage Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the oversized homepage guide cards with a compact, responsive workbench collage that keeps all four guide links and real product images intact.

**Architecture:** Scope the change to the homepage with a semantic section class so the existing `learn.html` list is unaffected. Reuse the current article-card markup and source-backed media; CSS creates the collage, turns image containers into deliberate editorial tiles, and restores a simple reading-order grid below desktop width.

**Tech Stack:** Static HTML, vanilla JavaScript rendering, CSS Grid, Node built-in test runner (`node:assert`).

---

### Task 1: Lock the collage contract with a focused source test

**Files:**
- Create: `tests/js/home-practical-guidance-collage.test.js`
- Test: `tests/js/home-practical-guidance-collage.test.js`

- [ ] **Step 1: Write the failing test**

```js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..', '..');
const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'assets', 'css', 'main.css'), 'utf8');

assert.match(index, /<section class="section home-learning-section">/);
assert.match(css, /\.home-learning-section \.learn-article-grid\s*\{[^}]*display:\s*grid[^}]*grid-template-columns:\s*repeat\(12,\s*minmax\(0,\s*1fr\)\)/s);
assert.match(css, /\.home-learning-section \.article-card:nth-child\(1\)\s*\{[^}]*grid-column:\s*span 5[^}]*grid-row:\s*span 2/s);
assert.match(css, /\.home-learning-section \.article-card:nth-child\(4\)\s*\{[^}]*grid-column:\s*span 7/s);
assert.match(css, /\.home-learning-section \.article-card \.thumb img\s*\{[^}]*object-fit:\s*cover[^}]*padding:\s*0/s);
assert.match(css, /@media \(max-width: 960px\)[\s\S]*\.home-learning-section \.learn-article-grid[\s\S]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/);
assert.match(css, /@media \(max-width: 600px\)[\s\S]*\.home-learning-section \.learn-article-grid[\s\S]*grid-template-columns:\s*minmax\(0,\s*1fr\)/);

console.log('home-practical-guidance-collage.test.js: ok');
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `node tests/js/home-practical-guidance-collage.test.js`

Expected: failure because the homepage section is not yet scoped and no collage selectors exist.

### Task 2: Scope and implement the desktop workbench collage

**Files:**
- Modify: `index.html:109-120`
- Modify: `assets/css/main.css` (append a homepage-only collage block after the existing responsive overrides)
- Test: `tests/js/home-practical-guidance-collage.test.js`

- [ ] **Step 1: Add the homepage-only section hook**

Change the learning-resources section opening tag to:

```html
<section class="section home-learning-section">
```

- [ ] **Step 2: Add the desktop collage CSS**

Append a scoped block that uses the existing four `.article-card` elements in their current DOM order:

```css
/* Homepage practical-guidance workbench collage */
.home-learning-section {
  padding-block: clamp(56px, 6vw, 88px);
}

.home-learning-section .section-head {
  margin-bottom: clamp(24px, 3vw, 38px);
}

.home-learning-section .section-head .h-1 {
  max-width: 15ch;
  font-size: clamp(2.45rem, 4.3vw, 4.4rem);
}

.home-learning-section .learn-article-grid {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  grid-auto-rows: clamp(168px, 16vw, 236px);
  gap: clamp(12px, 1.55vw, 22px);
}

.home-learning-section .article-card {
  position: relative;
  min-height: 0;
  overflow: hidden;
  background: var(--beige);
  border: 1px solid var(--line-soft);
}

.home-learning-section .article-card:nth-child(1) {
  grid-column: span 5;
  grid-row: span 2;
}

.home-learning-section .article-card:nth-child(2) {
  grid-column: span 4;
}

.home-learning-section .article-card:nth-child(3) {
  grid-column: span 3;
}

.home-learning-section .article-card:nth-child(4) {
  grid-column: span 7;
}

.home-learning-section .article-card .thumb {
  display: block;
  height: 100%;
  aspect-ratio: auto;
  border: 0;
}

.home-learning-section .article-card .thumb img {
  width: 100%;
  height: 100%;
  padding: 0;
  object-fit: cover;
}

.home-learning-section .article-card .body {
  position: absolute;
  right: 12px;
  bottom: 12px;
  left: 12px;
  max-width: 34rem;
  padding: 13px 15px;
  background: rgba(255, 252, 246, 0.94);
  border: 1px solid rgba(57, 50, 42, 0.1);
}

.home-learning-section .article-card .body p {
  display: none;
}

.home-learning-section .article-card h3 {
  margin: 6px 0 0;
  font-size: clamp(1rem, 1.35vw, 1.32rem);
  line-height: 1.14;
}
```

- [ ] **Step 3: Run the focused test to verify it passes**

Run: `node tests/js/home-practical-guidance-collage.test.js`

Expected: `home-practical-guidance-collage.test.js: ok`

### Task 3: Add compact tablet and mobile fallbacks

**Files:**
- Modify: `assets/css/main.css` (directly after the desktop collage block)
- Test: `tests/js/home-practical-guidance-collage.test.js`

- [ ] **Step 1: Add the tablet layout**

```css
@media (max-width: 960px) {
  .home-learning-section .learn-article-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-auto-rows: clamp(210px, 31vw, 290px);
  }

  .home-learning-section .article-card:nth-child(n) {
    grid-column: span 1;
    grid-row: span 1;
  }

  .home-learning-section .article-card:nth-child(1),
  .home-learning-section .article-card:nth-child(4) {
    grid-column: span 2;
  }
}
```

- [ ] **Step 2: Add the mobile reading-order layout**

```css
@media (max-width: 600px) {
  .home-learning-section {
    padding-block: 52px;
  }

  .home-learning-section .section-head {
    margin-bottom: 24px;
  }

  .home-learning-section .section-head .h-1 {
    max-width: 12ch;
    font-size: clamp(2.2rem, 10vw, 3.1rem);
  }

  .home-learning-section .learn-article-grid {
    grid-template-columns: minmax(0, 1fr);
    grid-auto-rows: minmax(230px, 58vw);
  }

  .home-learning-section .article-card:nth-child(n) {
    grid-column: span 1;
    grid-row: span 1;
  }

  .home-learning-section .article-card .body {
    right: 10px;
    bottom: 10px;
    left: 10px;
    padding: 11px 13px;
  }
}
```

- [ ] **Step 3: Run the focused test to verify responsive rules pass**

Run: `node tests/js/home-practical-guidance-collage.test.js`

Expected: `home-practical-guidance-collage.test.js: ok`

### Task 4: Run regression checks and prepare the production update

**Files:**
- Modify: `index.html`
- Modify: `assets/css/main.css`
- Create: `tests/js/home-practical-guidance-collage.test.js`

- [ ] **Step 1: Run all existing Node source tests**

Run: `Get-ChildItem tests/js/*.test.js | ForEach-Object { node $_.FullName }`

Expected: every test prints its `: ok` line and the command exits 0.

- [ ] **Step 2: Serve the static site locally and verify all pages**

Run: start a temporary `python -m http.server` job bound to `127.0.0.1`, request every root-level `*.html` page, then stop the job.

Expected: all 20 pages return HTTP 200.

- [ ] **Step 3: Deploy only the changed static files and verify the live route**

Run: copy `index.html` and `assets/css/main.css` to `/var/www/nelgunnar/` through the established SSH connection, run `sudo nginx -t`, reload Nginx, and request `https://nelgunnar.com/`.

Expected: Nginx validates, the public homepage returns HTTP 200, and the existing four guide URLs remain present in the rendered page.

- [ ] **Step 4: Commit the implementation**

```bash
git add index.html assets/css/main.css tests/js/home-practical-guidance-collage.test.js
git commit -m "feat: tighten practical guidance collage"
```
