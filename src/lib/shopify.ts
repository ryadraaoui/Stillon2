import "server-only";
import { offerConfig, type Interval, type Offer, type OfferId } from "@/config/offers";

/**
 * Shopify Storefront API integration (headless). Off unless explicitly enabled.
 *
 * What it does when on:
 *  - reads the real price of each bundle's variant (and the per-delivery price of its selling plan) from Shopify,
 *    so Shopify is the source of truth and src/config/offers.ts is only the preview fallback;
 *  - creates a Shopify cart for the chosen bundle (+ selling plan for ON Repeat.) and sends the visitor to
 *    Shopify's hosted checkout. Payment, tax, shipping, subscriptions and the ON Tag logic all live in Shopify.
 * Nothing here takes payment or stores card data.
 *
 * Required environment (see docs/SHOPIFY.md):
 *   SHOPIFY_CHECKOUT_ENABLED=true     explicit go-live switch. Without it the site stays in prelaunch.
 *   SHOPIFY_STORE_DOMAIN              your-store.myshopify.com
 *   SHOPIFY_STOREFRONT_PRIVATE_TOKEN  Storefront API private access token (preferred for this server-side use)
 *     or SHOPIFY_STOREFRONT_TOKEN     the public access token (works too)
 *   SHOPIFY_PRODUCT_INTRO|EVERYDAY|STOCKUP   the number at the end of each product's admin URL. Its first variant is used.
 *     or SHOPIFY_VARIANT_INTRO|EVERYDAY|STOCKUP   a specific variant id (numeric or gid://shopify/ProductVariant/…)
 *   SHOPIFY_SELLING_PLAN_30|60|90     selling-plan ids for ON Repeat. (numeric or gid://shopify/SellingPlan/…)
 * Optional: SHOPIFY_COUNTRY (default US): the market prices and carts are asked for. With a United States market in USD
 *   enabled in Shopify (Settings → Markets), Shopify returns USD prices and a USD checkout even if the store's own
 *   currency is CAD. SHOPIFY_CURRENCY (default USD): the site refuses to show prices in any other currency and
 *   stays in prelaunch instead, so CAD can never leak onto the page. Set SHOPIFY_CURRENCY=any to accept whatever comes back.
 * Optional: SHOPIFY_API_VERSION (default below). SHOPIFY_STOREFRONT_URL exists for automated tests only.
 */
export const SHOPIFY_API_VERSION = process.env.SHOPIFY_API_VERSION ?? "2026-07";
export const SHOPIFY_COUNTRY = (process.env.SHOPIFY_COUNTRY ?? "US").toUpperCase();
export const SHOPIFY_CURRENCY = (process.env.SHOPIFY_CURRENCY ?? "USD").toUpperCase();

const gid = (kind: "ProductVariant" | "SellingPlan" | "Product", v: string | undefined) => (!v ? null : v.startsWith("gid://") ? v : /^\d+$/.test(v) ? `gid://shopify/${kind}/${v}` : null);

export function shopifyEnabled() {
  return process.env.SHOPIFY_CHECKOUT_ENABLED === "true" && Boolean(process.env.SHOPIFY_STORE_DOMAIN && (process.env.SHOPIFY_STOREFRONT_PRIVATE_TOKEN || process.env.SHOPIFY_STOREFRONT_TOKEN));
}
/** The merchandise a bundle points at: an explicit variant if set, otherwise the product (its first variant is used). */
export const merchandiseFor = (id: OfferId) => gid("ProductVariant", process.env[`SHOPIFY_VARIANT_${id.toUpperCase()}`]) ?? gid("Product", process.env[`SHOPIFY_PRODUCT_${id.toUpperCase()}`]);
export const sellingPlanFor = (interval: Interval) => gid("SellingPlan", process.env[`SHOPIFY_SELLING_PLAN_${interval}`]);

export async function storefront<T>(query: string, variables: Record<string, unknown>, revalidate?: number): Promise<T> {
  const url = process.env.SHOPIFY_STOREFRONT_URL ?? `https://${process.env.SHOPIFY_STORE_DOMAIN}/api/${SHOPIFY_API_VERSION}/graphql.json`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      // a private token (server-side) is preferred when present; otherwise the public token
      ...(process.env.SHOPIFY_STOREFRONT_PRIVATE_TOKEN ? { "Shopify-Storefront-Private-Token": process.env.SHOPIFY_STOREFRONT_PRIVATE_TOKEN } : { "X-Shopify-Storefront-Access-Token": process.env.SHOPIFY_STOREFRONT_TOKEN ?? "" }),
    },
    body: JSON.stringify({ query, variables }),
    ...(revalidate !== undefined ? { next: { revalidate } } : { cache: "no-store" as const }),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || json?.errors?.length) throw new Error(json?.errors?.[0]?.message ?? `Shopify responded ${res.status}`);
  return json.data as T;
}

type VariantNode = {
  id: string;
  availableForSale: boolean;
  price: { amount: string; currencyCode: string };
  sellingPlanAllocations?: { nodes: { sellingPlan: { id: string }; priceAdjustments: { perDeliveryPrice?: { amount: string }; price?: { amount: string } }[] }[] };
};
const FIELDS = `id availableForSale price { amount currencyCode } sellingPlanAllocations(first: 10) { nodes { sellingPlan { id } priceAdjustments { price { amount } perDeliveryPrice { amount } } } }`;
const VARIANTS = `query Variants($ids: [ID!]!, $country: CountryCode) @inContext(country: $country) { nodes(ids: $ids) { ... on ProductVariant { ${FIELDS} } ... on Product { variants(first: 1) { nodes { ${FIELDS} } } } } }`;

export type ShopifyCommerce = { mode: "shopify"; currency: string; offers: Offer[]; soldOut: boolean };

/** Why the last load fell back to prelaunch (message only; never a token or value). */
let lastProblem: string | null = null;
export const lastShopifyProblem = () => lastProblem;

/**
 * Builds the bundle list from Shopify. Returns null (so the site falls back to prelaunch) if anything is missing,
 * unavailable or priced in more than one currency: a half-configured shop must never show wrong prices.
 */
export async function loadShopifyOffers(): Promise<ShopifyCommerce | null> {
  if (!shopifyEnabled()) return null;
  try {
    const ids = offerConfig.offers.map((o) => merchandiseFor(o.id));
    if (ids.some((i) => !i)) throw new Error("a SHOPIFY_PRODUCT_* or SHOPIFY_VARIANT_* id is missing or malformed");
    const data = await storefront<{ nodes: ((VariantNode & { variants?: { nodes: VariantNode[] } }) | null)[] }>(VARIANTS, { ids, country: SHOPIFY_COUNTRY }, 300);
    const planIds = offerConfig.intervals.map((d) => sellingPlanFor(d)).filter(Boolean);
    const currencies = new Set<string>();
    const offers = offerConfig.offers.map((base, i) => {
      const node = data.nodes[i];
      const v = node?.variants ? node.variants.nodes[0] : node;
      if (!v || (!node?.variants && v.id !== ids[i])) throw new Error(`${base.id} was not found in Shopify (is it published to the storefront channel?)`);
      if (!(Number(v.price.amount) > 0)) throw new Error(`${base.id} has a price of ${v.price.amount}: set a real price in Shopify`);
      currencies.add(v.price.currencyCode);
      let subscriptionPrice: number | null = null;
      if (base.subscriptionEligible) {
        const alloc = v.sellingPlanAllocations?.nodes.find((a) => planIds.includes(a.sellingPlan.id)) ?? v.sellingPlanAllocations?.nodes[0];
        const adj = alloc?.priceAdjustments[0];
        const amount = adj?.perDeliveryPrice?.amount ?? adj?.price?.amount;
        if (amount !== undefined) subscriptionPrice = Number(amount);
      }
      return { ...base, variantId: v.id, available: v.availableForSale, oneTimePrice: Number(v.price.amount), subscriptionPrice, subscriptionEligible: base.subscriptionEligible && subscriptionPrice !== null };
    });
    if (currencies.size !== 1) throw new Error("bundles are priced in different currencies");
    const currency = [...currencies][0];
    if (SHOPIFY_CURRENCY !== "ANY" && currency !== SHOPIFY_CURRENCY)
      throw new Error(`Shopify returned prices in ${currency}, not ${SHOPIFY_CURRENCY}: add a ${SHOPIFY_COUNTRY} market priced in ${SHOPIFY_CURRENCY} in Shopify (Settings → Markets)`);
    lastProblem = null;
    // a bundle that Shopify won't sell is hidden; when none can be sold the site shows "sold out" (with a notify form)
    const onSale = offers.filter((o) => o.available);
    return { mode: "shopify", currency, offers: onSale.length ? onSale : offers, soldOut: onSale.length === 0 };
  } catch (e) {
    lastProblem = e instanceof Error ? e.message : String(e);
    console.error("[shopify] falling back to prelaunch:", e);
    return null;
  }
}

/** The variant to sell for a bundle: the configured variant, or the first variant of the configured product. */
export async function resolveVariantId(id: OfferId): Promise<string | null> {
  const m = merchandiseFor(id);
  if (!m || m.includes("/ProductVariant/")) return m;
  const data = await storefront<{ node: { variants: { nodes: { id: string }[] } } | null }>(`query ProductVariant($id: ID!, $country: CountryCode) @inContext(country: $country) { node(id: $id) { ... on Product { variants(first: 1) { nodes { id } } } } }`, { id: m, country: SHOPIFY_COUNTRY }, 300);
  return data.node?.variants.nodes[0]?.id ?? null;
}

/** Creates a cart and returns Shopify's hosted checkout URL. */
export async function createCheckout(lines: { merchandiseId: string; quantity: number; sellingPlanId?: string }[], attributes: { key: string; value: string }[] = []): Promise<string> {
  const data = await storefront<{ cartCreate: { cart: { checkoutUrl: string } | null; userErrors: { message: string }[] } }>(
    `mutation CartCreate($input: CartInput!, $country: CountryCode) @inContext(country: $country) { cartCreate(input: $input) { cart { id checkoutUrl } userErrors { field message } } }`,
    { input: { lines, buyerIdentity: { countryCode: SHOPIFY_COUNTRY }, ...(attributes.length ? { attributes } : {}) }, country: SHOPIFY_COUNTRY },
  );
  const { cart, userErrors } = data.cartCreate;
  if (!cart?.checkoutUrl || userErrors?.length) throw new Error(userErrors?.[0]?.message ?? "Shopify returned no checkout URL");
  return cart.checkoutUrl;
}

/* ---------- Cart (the one cart: it lives in Shopify, the browser only keeps its id) ---------- */
export type CartLine = { id: string; offer: OfferId | null; merchandiseId: string; quantity: number; unit: number; total: number };
export type Cart = { id: string; checkoutUrl: string; totalQuantity: number; subtotal: number; currency: string; lines: CartLine[] };
const CART_FIELDS = `id checkoutUrl totalQuantity cost { subtotalAmount { amount currencyCode } } lines(first: 20) { nodes { id quantity merchandise { ... on ProductVariant { id } } cost { amountPerQuantity { amount } totalAmount { amount } } } }`;
type RawCart = { id: string; checkoutUrl: string; totalQuantity: number; cost: { subtotalAmount: { amount: string; currencyCode: string } }; lines: { nodes: { id: string; quantity: number; merchandise: { id: string }; cost: { amountPerQuantity: { amount: string }; totalAmount: { amount: string } } }[] } };
type Mut = { cart: RawCart | null; userErrors: { message: string }[] };

/** Maps Shopify variant ids back to our bundles. */
async function variantMap() {
  const out = new Map<string, OfferId>();
  for (const o of offerConfig.offers) {
    const v = await resolveVariantId(o.id).catch(() => null);
    if (v) out.set(v, o.id);
  }
  return out;
}
async function normalize(c: RawCart | null): Promise<Cart | null> {
  if (!c) return null;
  const map = await variantMap();
  return {
    id: c.id,
    checkoutUrl: c.checkoutUrl,
    totalQuantity: c.totalQuantity,
    subtotal: Number(c.cost.subtotalAmount.amount),
    currency: c.cost.subtotalAmount.currencyCode,
    lines: c.lines.nodes.map((l) => ({ id: l.id, offer: map.get(l.merchandise.id) ?? null, merchandiseId: l.merchandise.id, quantity: l.quantity, unit: Number(l.cost.amountPerQuantity.amount), total: Number(l.cost.totalAmount.amount) })),
  };
}
async function mutate(name: string, sig: string, args: string, vars: Record<string, unknown>) {
  const data = await storefront<Record<string, Mut>>(`mutation M(${sig}, $country: CountryCode) @inContext(country: $country) { ${name}(${args}) { cart { ${CART_FIELDS} } userErrors { message } } }`, { ...vars, country: SHOPIFY_COUNTRY });
  const r = data[name];
  if (r.userErrors?.length) throw new Error(r.userErrors[0].message);
  return normalize(r.cart);
}
export async function getCart(id: string) {
  const data = await storefront<{ cart: RawCart | null }>(`query C($id: ID!, $country: CountryCode) @inContext(country: $country) { cart(id: $id) { ${CART_FIELDS} } }`, { id, country: SHOPIFY_COUNTRY });
  return normalize(data.cart);
}
export const cartCreate = (lines: { merchandiseId: string; quantity: number }[], attributes: { key: string; value: string }[]) =>
  mutate("cartCreate", "$input: CartInput!", "input: $input", { input: { lines, buyerIdentity: { countryCode: SHOPIFY_COUNTRY }, ...(attributes.length ? { attributes } : {}) } });
export const cartLinesAdd = (cartId: string, lines: { merchandiseId: string; quantity: number }[]) => mutate("cartLinesAdd", "$cartId: ID!, $lines: [CartLineInput!]!", "cartId: $cartId, lines: $lines", { cartId, lines });
export const cartLinesUpdate = (cartId: string, lines: { id: string; quantity: number; merchandiseId?: string }[]) => mutate("cartLinesUpdate", "$cartId: ID!, $lines: [CartLineUpdateInput!]!", "cartId: $cartId, lines: $lines", { cartId, lines });
export const cartLinesRemove = (cartId: string, lineIds: string[]) => mutate("cartLinesRemove", "$cartId: ID!, $lineIds: [ID!]!", "cartId: $cartId, lineIds: $lineIds", { cartId, lineIds });
export const cartAttributesUpdate = (cartId: string, attributes: { key: string; value: string }[]) => mutate("cartAttributesUpdate", "$cartId: ID!, $attributes: [AttributeInput!]!", "cartId: $cartId, attributes: $attributes", { cartId, attributes });
