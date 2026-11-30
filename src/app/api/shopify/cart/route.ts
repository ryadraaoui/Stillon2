import { NextResponse } from "next/server";
import { getOffer } from "@/config/offers";
import { cartAttributesUpdate, cartCreate, cartLinesAdd, cartLinesRemove, cartLinesUpdate, getCart, resolveVariantId, shopifyEnabled, type Cart } from "@/lib/shopify";

/**
 * The cart lives in Shopify. The browser keeps only its id; every read and change goes through here, and every
 * response is Shopify's own cart (lines, quantities, subtotal), so the site never shows a total Shopify disagrees with.
 * Checkout is Shopify's hosted checkoutUrl from that cart. No payment is handled here.
 */
const MAX_QTY = 5;
const ATTR_KEYS = ["angle", "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
const out = (cart: Cart | null) => NextResponse.json({ cart }, { headers: { "Cache-Control": "no-store" } });
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
const validCartId = (v: unknown): v is string => typeof v === "string" && /^gid:\/\/shopify\/Cart\/[\w?=&.-]{1,200}$/.test(v);
const validLineId = (v: unknown): v is string => typeof v === "string" && /^gid:\/\/shopify\/CartLine\/[\w?=&.-]{1,200}$/.test(v);

function attributesFrom(a: unknown) {
  const list: { key: string; value: string }[] = [];
  if (a && typeof a === "object")
    for (const k of ATTR_KEYS) {
      const v = (a as Record<string, unknown>)[k];
      if (typeof v === "string" && v.trim()) list.push({ key: k, value: v.trim().slice(0, 80) });
    }
  return list;
}

export async function GET(req: Request) {
  if (!shopifyEnabled()) return fail("The shop isn't open yet.", 503);
  const id = new URL(req.url).searchParams.get("id");
  if (!validCartId(id)) return fail("Unknown cart.", 400);
  try {
    return out(await getCart(id));
  } catch (e) {
    console.error("[shopify/cart] get", e);
    return fail("We couldn't load your cart. Please try again.", 502);
  }
}

export async function POST(req: Request) {
  if (!shopifyEnabled()) return fail("The shop isn't open yet.", 503);
  let b: Record<string, unknown>;
  try {
    b = await req.json();
  } catch {
    return fail("Invalid request.", 400);
  }
  const cartId = b.cartId === undefined || b.cartId === null ? null : b.cartId;
  if (cartId !== null && !validCartId(cartId)) return fail("Unknown cart.", 400);
  try {
    switch (b.action) {
      case "add": {
        const offer = typeof b.offer === "string" ? getOffer(b.offer) : undefined;
        if (!offer) return fail("That bundle doesn't exist.", 400);
        const quantity = b.quantity === undefined ? 1 : Number(b.quantity);
        if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QTY) return fail(`Quantity must be between 1 and ${MAX_QTY}.`, 400);
        const merchandiseId = await resolveVariantId(offer.id);
        if (!merchandiseId) return fail("This bundle isn't set up in the shop yet.", 503);
        const attributes = attributesFrom(b.attribution);
        if (!cartId) return out(await cartCreate([{ merchandiseId, quantity }], attributes));
        const current = await getCart(cartId);
        // the old cart was checked out or expired: start a new one
        if (!current) return out(await cartCreate([{ merchandiseId, quantity }], attributes));
        const existing = current.lines.find((l) => l.merchandiseId === merchandiseId);
        if (existing && existing.quantity + quantity > MAX_QTY) return fail(`You can add up to ${MAX_QTY} of each bundle.`, 400);
        if (attributes.length) await cartAttributesUpdate(cartId, attributes);
        return out(await cartLinesAdd(cartId, [{ merchandiseId, quantity }]));
      }
      case "update": {
        const quantity = Number(b.quantity);
        if (!cartId || !validLineId(b.lineId)) return fail("Unknown cart line.", 400);
        if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QTY) return fail(`Quantity must be between 1 and ${MAX_QTY}.`, 400);
        return out(await cartLinesUpdate(cartId, [{ id: b.lineId, quantity }]));
      }
      case "remove": {
        if (!cartId || !validLineId(b.lineId)) return fail("Unknown cart line.", 400);
        return out(await cartLinesRemove(cartId, [b.lineId]));
      }
      case "swap": {
        // "Make it two": the same line becomes the 2-box bundle, quantity 1. Priced by Shopify.
        const offer = typeof b.offer === "string" ? getOffer(b.offer) : undefined;
        if (!cartId || !validLineId(b.lineId) || !offer) return fail("Unknown cart line.", 400);
        const merchandiseId = await resolveVariantId(offer.id);
        if (!merchandiseId) return fail("This bundle isn't set up in the shop yet.", 503);
        return out(await cartLinesUpdate(cartId, [{ id: b.lineId, quantity: 1, merchandiseId }]));
      }
      default:
        return fail("Unknown action.", 400);
    }
  } catch (e) {
    console.error("[shopify/cart]", e);
    return fail("We couldn't update your cart. Nothing was charged. Please try again.", 502);
  }
}
