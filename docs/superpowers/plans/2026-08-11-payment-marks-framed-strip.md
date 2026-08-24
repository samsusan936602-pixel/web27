# Payment Marks Framed Strip Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make footer and cart payment marks read as one compact, framed trust strip without changing accepted methods or payment behavior.

**Architecture:** Keep `assets/js/layout.js` unchanged so its accessible brand SVGs remain the single source. Refine shared `.payment-icons` CSS so the footer and cart summary inherit the presentation. Add a focused static Node test for the shared styling contract.

**Tech Stack:** Static HTML, CSS custom properties, vanilla JavaScript, Node `assert` tests.

---

### Task 1: Lock the shared payment-mark presentation contract

**Files:**
- Create: `tests/js/payment-marks-framed-strip.test.js`
- Test: `tests/js/payment-marks-framed-strip.test.js`

- [ ] **Step 1: Write the failing test**

```js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const css = fs.readFileSync('assets/css/main.css', 'utf8');
assert.match(css, /\.payment-icons\s*\{[^}]*gap:\s*8px[^}]*padding:\s*11px 13px[^}]*border:\s*1px solid rgba\(250,246,239,0\.16\)[^}]*border-radius:\s*10px/s);
assert.match(css, /\.payment-icons svg\s*\{[^}]*height:\s*24px[^}]*opacity:\s*0\.94/s);
assert.match(css, /\.payment-icons svg:hover\s*\{[^}]*transform:\s*none[^}]*opacity:\s*1/s);
assert.match(css, /\.payment-icons\s*\{[^}]*flex-wrap:\s*wrap/s);
console.log('payment-marks-framed-strip.test.js: ok');
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node tests/js/payment-marks-framed-strip.test.js`

Expected: assertion failure because the shared strip does not yet have the selected frame, size, and hover rules.

### Task 2: Apply the selected framed trust strip

**Files:**
- Modify: `assets/css/main.css:204-206`
- Test: `tests/js/payment-marks-framed-strip.test.js`

- [ ] **Step 1: Replace the shared payment-mark rules**

```css
.payment-icons {
  display: flex; min-width: 0; flex-wrap: wrap; gap: 8px; align-items: center;
  padding: 11px 13px; border: 1px solid rgba(250,246,239,0.16);
  border-radius: 10px; background: rgba(250,246,239,0.035);
}
.payment-icons svg { width: auto; height: 24px; opacity: 0.94; transition: opacity .2s ease; }
.payment-icons svg:hover { opacity: 1; transform: none; }
```

- [ ] **Step 2: Run focused test to verify it passes**

Run: `node tests/js/payment-marks-framed-strip.test.js`

Expected: `payment-marks-framed-strip.test.js: ok`.

- [ ] **Step 3: Run full regression suite and CSS whitespace check**

Run: `Get-ChildItem tests/js/*.test.js | ForEach-Object { node $_.FullName; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE } }; git diff --check`

Expected: every test prints `ok`; `git diff --check` exits 0.

- [ ] **Step 4: Commit the implementation**

```powershell
git add assets/css/main.css tests/js/payment-marks-framed-strip.test.js
git commit -m "feat: frame payment method marks"
```

### Task 3: Deploy and verify the public stylesheet

**Files:**
- Modify: production `/var/www/nelgunnar/assets/css/main.css`

- [ ] **Step 1: Upload and install the verified stylesheet**

```powershell
$deployKey = 'C:\Users\app\Desktop\新建文件夹\nelgunnar.com-web-key.pem'
scp -i $deployKey assets/css/main.css 'ubuntu@18.144.1.18:/tmp/nelgunnar-main.css'
ssh -i $deployKey 'ubuntu@18.144.1.18' "sudo install -o root -g root -m 644 /tmp/nelgunnar-main.css /var/www/nelgunnar/assets/css/main.css && sudo nginx -t && sudo systemctl reload nginx"
```

- [ ] **Step 2: Verify the public asset**

```powershell
$css = Invoke-WebRequest -UseBasicParsing -Headers @{ 'Cache-Control' = 'no-cache' } -Uri 'https://nelgunnar.com/assets/css/main.css?v=20260811' -TimeoutSec 30
if ($css.StatusCode -ne 200 -or $css.Content -notmatch '\.payment-icons\s*\{[\s\S]*border-radius:\s*10px') { throw 'Public payment strip CSS missing.' }
```

Expected: public stylesheet is HTTP 200 and contains the framed-strip rule.
