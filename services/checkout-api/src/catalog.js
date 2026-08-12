import fs from 'node:fs';
import vm from 'node:vm';

function freezeDeep(value) {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value;
  Object.freeze(value);
  for (const child of Object.values(value)) freezeDeep(child);
  return value;
}

export function loadCatalogue(cataloguePath) {
  let source;
  try {
    source = fs.readFileSync(cataloguePath, 'utf8');
  } catch {
    throw new Error('Catalog could not be loaded');
  }

  const sandbox = { window: Object.create(null) };
  try {
    const context = vm.createContext(sandbox, { codeGeneration: { strings: false, wasm: false } });
    new vm.Script(source, { filename: 'products.js' }).runInContext(context, { timeout: 1000 });
  } catch {
    throw new Error('Catalog could not be loaded');
  }

  if (!Array.isArray(sandbox.window.SCS_PRODUCTS)) {
    throw new Error('Catalog data is invalid');
  }

  return freezeDeep(JSON.parse(JSON.stringify(sandbox.window.SCS_PRODUCTS)));
}
