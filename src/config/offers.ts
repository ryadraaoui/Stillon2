/**
 * The one source of truth for bundles and prices. Homepage and product page both read from here.
 *
* Proposed prices (founder brief 2026-12-01): 1 box $41, 2 boxes $72, optional 3 boxes $99 (off). Shopify's own
 * prices replace these whenever the store is connected.
 *
 * pricingStatus "preview": these are provisional prices for design and market-interest testing only.
 * Nothing here takes payment. When real commerce is connected, replace this file's values with the
 * store's authoritative product and selling-plan data (see docs/OFFERS.md) and set pricingStatus to "live".
 */
export type OfferId = "intro" | "everyday" | "stockup";
export type PurchaseType = "one-time" | "repeat";

export type Offer = {
  id: OfferId;
  name: string;
  line: string;
  boxes: number;
  strips: number;
  oneTimePrice: number;
  subscriptionPrice: number | null;
  includesOnTag: boolean;
  subscriptionEligible: boolean;
  /** small typographic label; "value" is only shown if the maths below agrees */
  label?: "entry" | "recommended" | "value";
  /** set from Shopify: whether the store will sell it, and the variant behind it */
  available?: boolean;
  variantId?: string;
};

/**
 * Launch offer, kept simple on purpose (website audit, 2026-11-30): one box or two boxes, two pre-selected.
 * The Stockup, the ON Tag and ON Repeat. stay defined below but are switched off until the founder turns them on:
 * add "stockup" to ON_SALE, set ON_TAG / SUBSCRIPTIONS to true.
 */
const ON_SALE: string[] = (process.env.NEXT_PUBLIC_OFFERS ?? "intro,everyday").split(",").map((s) => s.trim());
const ON_TAG = process.env.NEXT_PUBLIC_ON_TAG === "true";
const SUBSCRIPTIONS = process.env.NEXT_PUBLIC_SUBSCRIPTIONS === "true";

const ALL_OFFERS: Offer[] = [
  { id: "intro", name: "Try N°01.", line: "One box to try the format.", boxes: 1, strips: 30, oneTimePrice: 41, subscriptionPrice: null, includesOnTag: false, subscriptionEligible: false, label: "entry" },
  { id: "everyday", name: "Better value.", line: ON_TAG ? "Two boxes and the ON Tag to carry them in." : "Two boxes. A month of afternoons, twice.", boxes: 2, strips: 60, oneTimePrice: 72, subscriptionPrice: 62, includesOnTag: ON_TAG, subscriptionEligible: SUBSCRIPTIONS, label: "recommended" },
  { id: "stockup", name: "Stock up.", line: "Three boxes. More on hand, less per strip.", boxes: 3, strips: 90, oneTimePrice: 99, subscriptionPrice: 80, includesOnTag: ON_TAG, subscriptionEligible: SUBSCRIPTIONS, label: "value" },
];

export const offerConfig = {
  currency: "USD",
  pricingStatus: "preview" as "preview" | "live",
  defaultOffer: "everyday" as OfferId,
  intervals: [30, 60, 90] as const, // days between deliveries
  offers: ALL_OFFERS.filter((o) => ON_SALE.includes(o.id)),
  subscriptions: SUBSCRIPTIONS,
};
/**
 * Free U.S. shipping threshold, in the checkout currency. PROPOSAL ONLY ($70, founder brief 2026-12-01): it is not set
 * in Shopify yet, so it stays off on the live site. It is shown only when NEXT_PUBLIC_FREE_SHIPPING_US is set (which
 * must match the Shopify shipping rate exactly) or on demo previews, where it is labelled as proposed.
 */
export const FREE_SHIPPING_US = Number(process.env.NEXT_PUBLIC_FREE_SHIPPING_US) || null;
export const PROPOSED_FREE_SHIPPING_US = 70;

export type Interval = (typeof offerConfig.intervals)[number];

export const getOffer = (id: string) => offerConfig.offers.find((o) => o.id === id);
export const money = (n: number, currency: string = offerConfig.currency) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency, minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 }).format(n);
/** Price for the chosen purchase type. Falls back to one-time when the offer cannot repeat. */
export const priceFor = (o: Offer, type: PurchaseType) => (type === "repeat" && o.subscriptionEligible && o.subscriptionPrice != null ? o.subscriptionPrice : o.oneTimePrice);
/** Always derived, never typed in. */
export const unitPrice = (o: Offer, type: PurchaseType = "one-time") => priceFor(o, type) / o.strips;
export const unitLabel = (o: Offer, type: PurchaseType = "one-time", currency: string = offerConfig.currency) => `${money(unitPrice(o, type), currency).replace(/(\.\d)$/, "$10")} per strip`;
/** Saving per delivery when repeating, derived from the two configured prices. 0 when not applicable. */
export const repeatSaving = (o: Offer) => (o.subscriptionEligible && o.subscriptionPrice != null ? o.oneTimePrice - o.subscriptionPrice : 0);
/** True only for the offer(s) whose one-time unit price is genuinely the lowest. */
export const isBestUnitValue = (o: Offer, list: Offer[] = offerConfig.offers) => unitPrice(o) <= Math.min(...list.map((x) => unitPrice(x))) + 1e-9;
export const contents = (o: Offer) => `${o.strips} strips${o.includesOnTag ? " + ON Tag" : ""}`;
