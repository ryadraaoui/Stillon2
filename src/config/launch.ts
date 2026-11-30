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

export function launchState(commerce: Commerce): LaunchState {
  if (commerce.mode !== "shopify") return "waitlist";
  if (commerce.soldOut || ASKED === "sold_out") return "sold_out";
  if (ASKED === "waitlist") return "waitlist";
  return ASKED === "available" ? "available" : "preorder";
}
/** Ships window for pre-orders, only if the founder set one. Never invented. */
export const SHIPS = process.env.NEXT_PUBLIC_PREORDER_SHIPS?.trim() || null;
