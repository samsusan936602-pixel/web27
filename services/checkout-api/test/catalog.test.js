import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { loadCatalogue } from '../src/catalog.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

test('loads the deployed catalogue without browser capabilities', () => {
  const catalogue = loadCatalogue(path.join(root, 'data', 'products.js'));
  assert.equal(catalogue.length, 150);
  assert.equal(catalogue[0].id, 1);
  assert.equal(catalogue[0].variantItems[0].sourceId, '42896422699175');
  assert.equal(Object.isFrozen(catalogue), true);
});

test('rejects a catalogue script that does not set the expected array', () => {
  assert.throws(() => loadCatalogue(path.join(root, 'tests', 'fixtures', 'missing-catalogue.js')), /Catalog/);
});
