import type { Commerce } from "@/lib/commerce";

/**
 * The one commercial switch for the whole site.
 *
 *   waitlist   email capture only, no price-to-pay button anywhere
 *   preorder   real Shopify checkout, with pre-order terms next to every buy button and in the cart
 *   available  normal purchase
 *   sold_out   no buy button; a notify-me form instead
 *
 * NEXT_PUBLIC_LAUNCH_STATE asks for a state; the site only grants it if it can honour it:
 * without a working Shopify connection it is always "waitlist", and if Shopify reports nothing for sale it is "sold_out".
 * Unset, a connected shop runs as "preorder" (the founder's choice for launch, 2026-11-30).
 */
export type LaunchState = "waitlist" | "preorder" | "available" | "sold_out";
const ASKED = (process.env.NEXT_PUBLIC_LAUNCH_STATE ?? "preorder").trim().toLowerCase();

/**
 * Demo shop: on Vercel preview deployments (or with NEXT_PUBLIC_DEMO_SHOP=true) and no Shopify connected, the product
 * page and cart work with a cart kept in this browser, so the buying flow can be designed and tried before the store is
 * live. Prices are the preview prices in config/offers.ts, and checkout is a demo screen that takes no payment.
 * Never on production: NEXT_PUBLIC_VERCEL_ENV is "production" there.
 */
export const DEMO_SHOP = process.env.NEXT_PUBLIC_VERCEL_ENV !== "production" && (process.env.NEXT_PUBLIC_DEMO_SHOP === "true" || process.env.NEXT_PUBLIC_VERCEL_ENV === "preview");

/**
 * Access code (founder, 2026-12-02): the public site stays on the waitlist, and whoever enters the code on /access gets
 * the full shop in that browser. Without Shopify that is the demo shop (no payment taken); with Shopify connected and
 * NEXT_PUBLIC_LAUNCH_STATE=waitlist, it opens the real pre-order flow for code holders only.
 */
export const demoShop = (access: boolean) => DEMO_SHOP || access;

export function launchState(commerce: Commerce, access = false): LaunchState {
  if (commerce.mode !== "shopify") return demoShop(access) ? "preorder" : "waitlist";
  if (commerce.soldOut || ASKED === "sold_out") return "sold_out";
  if (ASKED === "waitlist") return access ? "preorder" : "waitlist";
  return ASKED === "available" ? "available" : "preorder";
}
/** Ships window for pre-orders, only if the founder set one. Never invented. */
export const SHIPS = process.env.NEXT_PUBLIC_PREORDER_SHIPS?.trim() || null;
