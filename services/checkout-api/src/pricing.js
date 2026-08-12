import { createHash } from 'node:crypto';

import { z } from 'zod';

const itemSchema = z.object({
  productId: z.number().int().positive(),
  variantId: z.string().trim().min(1).max(128),
  quantity: z.number().int().positive(),
}).strip();

const cartSchema = z.array(itemSchema).min(1);

function centsFromDollars(value) {
  const dollars = Number(value);
  if (!Number.isFinite(dollars) || dollars < 0) {
    throw new Error('Catalog price is invalid');
  }
  return Math.round(dollars * 100);
}

function shippingRate(displayName, amount, minimum, maximum) {
  return {
    shipping_rate_data: {
      type: 'fixed_amount',
      display_name: displayName,
      fixed_amount: { amount, currency: 'usd' },
      tax_behavior: 'exclusive',
      tax_code: 'txcd_92010001',
      delivery_estimate: {
        minimum: { unit: 'business_day', value: minimum },
        maximum: { unit: 'business_day', value: maximum },
      },
    },
  };
}

function lineItem(product, variant, quantity, priceCents, taxCode) {
  const productData = {
    name: String(product.title || '').trim() || 'Nel Gunnar product',
    description: String(variant.title || 'Standard').trim(),
    metadata: {
      product_id: String(product.id),
      variant_id: String(variant.sourceId),
      sku: String(variant.sku || product.sku || ''),
    },
  };
  if (taxCode) productData.tax_code = taxCode;

  return {
    quantity,
    price_data: {
      currency: 'usd',
      unit_amount: priceCents,
      tax_behavior: 'exclusive',
      product_data: productData,
    },
  };
}

export function buildCart(catalogue, rawItems, config) {
  const parsed = cartSchema.safeParse(rawItems);
  if (!parsed.success) throw new Error('Cart items must have valid product IDs, variant IDs, and quantities');
  if (parsed.data.length > config.maxLineItems) throw new Error(`Cart can contain at most ${config.maxLineItems} items`);

  const products = new Map(catalogue.map(product => [Number(product.id), product]));
  const selected = [];
  const keys = new Set();

  for (const item of parsed.data) {
    if (item.quantity > config.maxQuantity) {
      throw new Error(`Item quantity cannot exceed ${config.maxQuantity}`);
    }
    const key = `${item.productId}:${item.variantId}`;
    if (keys.has(key)) throw new Error('Cart cannot contain duplicate product variants');
    keys.add(key);

    const product = products.get(item.productId);
    if (!product) throw new Error(`Product ${item.productId} was not found`);
    const variant = (product.variantItems || []).find(candidate => String(candidate.sourceId) === item.variantId);
    if (!variant) throw new Error(`Variant ${item.variantId} was not found`);
    if (!variant.available) throw new Error(`Variant ${item.variantId} is unavailable`);

    const priceCents = centsFromDollars(variant.price);
    selected.push({ product, variant, quantity: item.quantity, priceCents });
  }

  const subtotalCents = selected.reduce((total, item) => total + item.priceCents * item.quantity, 0);
  const standardAmount = subtotalCents >= 7500 ? 0 : 695;
  const digestInput = selected.map(({ product, variant, quantity }) => [product.id, variant.sourceId, quantity]);

  return {
    subtotalCents,
    digest: createHash('sha256').update(JSON.stringify(digestInput)).digest('hex'),
    items: selected.map(({ product, variant, quantity, priceCents }) => ({
      productId: product.id,
      variantId: variant.sourceId,
      title: product.title,
      variant: variant.title,
      sku: variant.sku || product.sku || null,
      quantity,
      unitAmount: priceCents,
      processingTime: product.processingTime || null,
    })),
    lineItems: selected.map(({ product, variant, quantity, priceCents }) =>
      lineItem(product, variant, quantity, priceCents, config.stripeProductTaxCode)),
    shippingOptions: [
      shippingRate(standardAmount === 0 ? 'Standard shipping — Free' : 'Standard shipping', standardAmount, 3, 5),
      shippingRate('Express shipping', 1295, 2, 2),
      shippingRate('Priority shipping', 2495, 1, 1),
    ],
  };
}
