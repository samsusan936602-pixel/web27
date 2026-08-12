const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadApi() {
  const store = new Map();
  const localStorage = {
    getItem: key => store.has(key) ? store.get(key) : null,
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: key => store.delete(key),
  };
  const document = {
    dispatchEvent() {},
    querySelector() { return null; },
    createElement() {
      return { className: '', innerHTML: '', style: {}, remove() {} };
    },
    body: { appendChild() {} },
  };
  const context = {
    window: {
      SCS_PRODUCTS: [{
        id: 1,
        slug: 'real-cutter',
        title: 'Real Cutter',
        category: 'cutting',
        sub: 'Wire Cutters',
        image: 'assets/img/products/cutting/real-cutter.webp',
        price: 10,
        stock: 1,
        processingTime: 'Made to order — processing time is 5–7 business days.',
        variantGroups: [{ name: 'Size', options: ['Small', 'Large'] }],
        variantItems: [
          {
            sourceId: 'v-small',
            title: 'Small',
            options: { Size: 'Small' },
            sku: 'CUT-S',
            price: 10,
            compareAt: null,
            available: true,
          },
          {
            sourceId: 'v-large',
            title: 'Large',
            options: { Size: 'Large' },
            sku: 'CUT-L',
            price: 15,
            compareAt: 18,
            available: true,
          },
        ],
        variants: { name: 'Size', options: ['Small', 'Large'] },
        seo: 'real soap cutter',
      }],
      SCS_CATEGORIES: [{ id: 'cutting', name: 'Cutting Tools' }],
    },
    localStorage,
    document,
    CustomEvent: class CustomEvent { constructor(type) { this.type = type; } },
    setTimeout,
    clearTimeout,
    btoa: value => Buffer.from(value).toString('base64'),
    fetch: async () => { throw new Error('unexpected fetch'); },
    console,
  };
  context.window.window = context.window;
  context.window.localStorage = localStorage;
  context.window.document = document;
  vm.createContext(context);
  const source = fs.readFileSync(
    path.join(__dirname, '..', '..', 'assets', 'js', 'api.js'),
    'utf8',
  );
  vm.runInContext(source, context, { filename: 'api.js' });
  context.SCS_CONFIG = context.window.SCS_CONFIG;
  return context.window.SCS;
}

const SCS = loadApi();
const product = SCS.products.byId(1);

assert.equal(SCS.products.resolveVariant(product, 'v-large').sku, 'CUT-L');
assert.equal(SCS.products.resolveVariant(product, 'Large').sourceId, 'v-large');
assert.equal(SCS.products.resolveVariant(product).sourceId, 'v-small');

SCS.cart.add(1, 'v-large', 2);
let [line] = SCS.cart.lines();
assert.equal(line.variantId, 'v-large');
assert.equal(line.variantSku, 'CUT-L');
assert.equal(JSON.stringify(line.variantOptions), '{"Size":"Large"}');
assert.equal(line.variant, 'Large');
assert.equal(line.price, 15);
assert.equal(
  line.processingTime,
  'Made to order — processing time is 5–7 business days.',
);
assert.equal(SCS.cart.totals().sub, 30);
assert.equal(SCS.cart.totals().tax, 0);
assert.equal(SCS.cart.totals().taxPending, true);
assert.equal(SCS.cart.totals({ state: 'CO' }).tax, 0);
assert.equal(SCS.cart.totals({ state: 'CO' }).taxPending, true);
assert.equal(SCS.cart.totals().discount, 0);

SCS.cart.add(1, 'Large', 1);
[line] = SCS.cart.lines();
assert.equal(line.qty, 3, 'legacy option labels resolve to the same variant');

console.log('api-products.test.js: ok');
