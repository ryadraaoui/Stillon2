"use client";
import { useEffect, useState, type RefObject } from "react";
import Image from "next/image";
import { money, offerConfig, type Offer, type OfferId } from "@/config/offers";
import { launchState, SHIPS, type LaunchState } from "@/config/launch";
import { DIRECTIONS, FORMULA, PRODUCT, SPEC_LINE } from "@/lib/site";
import { track } from "@/lib/track";
import { useCart } from "./Cart";
import { useBag } from "./Bag";
import Link from "next/link";
import { WaitlistForm } from "./WaitlistForm";
import boxOpen from "@/assets/product/box-open-3q.webp";

export { SHIPS };

/** Shop state for any page: the launch state, Shopify's offers and currency (preview config without Shopify). */
export function useShop() {
  const { commerce, access } = useCart();
  const shop = commerce.mode === "shopify" ? commerce : null;
  const state = launchState(commerce, access);
  const offers = (shop ? shop.offers : offerConfig.offers).filter((o) => o.oneTimePrice > 0);
  const currency = shop ? shop.currency : offerConfig.currency;
  const from = Math.min(...offers.map((o) => o.oneTimePrice));
  /** true when a real buy button is shown */
  const buyable = state === "preorder" || state === "available";
  return { shop, state, buyable, offers, currency, from };
}

/** Button wording per launch state. One place, so "Checkout" and "Join the waitlist" are never mixed up. */
export const BUY_LABEL: Record<LaunchState, string> = { waitlist: "Get early access", preorder: "Pre-order", available: "Add to cart", sold_out: "Sold out" };
export const HERO_LABEL: Record<LaunchState, string> = { waitlist: "Get early access", preorder: "Get yours", available: "Get yours", sold_out: "Notify me" };

/** What two single boxes would cost, so the 2-box saving is real arithmetic on Shopify's prices. */
export const savingFor = (o: Offer, offers: Offer[]) => {
  const one = offers.find((x) => x.boxes === 1);
  return one && o.boxes > 1 ? Math.max(0, one.oneTimePrice * o.boxes - o.oneTimePrice) : 0;
};

/** Plain-language pre-order terms, shown next to every pre-order button. */
export function PreorderNote({ className = "" }: { className?: string }) {
  return (
    <p className={`text-[13px] leading-snug text-grey ${className}`}>
      <strong className="font-bold text-ink">Pre-order.</strong> {SHIPS ? `Ships ${SHIPS}.` : "We email your ship date as soon as the stock lands."} If it’s delayed, you can cancel for a full refund. Secure checkout by Shopify.
    </p>
  );
}

/** Bundle rows: 1 box / 2 boxes, with Shopify's prices and a saving only when the maths gives one. */
export function OfferPicker({ offers, currency, pick, onPick, source }: { offers: Offer[]; currency: string; pick: OfferId; onPick: (id: OfferId) => void; source: string }) {
  return (
    <div role="radiogroup" aria-label="Choose a bundle" className="border-y border-ink/15" data-testid="buy-offers">
      {offers.map((o) => {
        const on = o.id === pick;
        const save = savingFor(o, offers);
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => {
              onPick(o.id);
              track("offer_select", { offer: o.id, source });
            }}
            className="group flex w-full items-center justify-between gap-4 border-b border-ink/10 py-4 text-left last:border-0"
          >
            <span className="flex items-center gap-4">
              <span className={`grid h-[18px] w-[18px] flex-none place-items-center rounded-full transition-colors duration-200 ${on ? "bg-ink" : "ring-[1.5px] ring-ink/30 group-hover:ring-ink"}`}>{on && <span className="h-1.5 w-1.5 rounded-full bg-ivory" />}</span>
              <span>
                <span className="block text-[16px] font-black uppercase">
                  {o.boxes} {o.boxes === 1 ? "box" : "boxes"}
                </span>
                <span className="block text-[13px] text-grey">
                  {o.strips} strips{save > 0 ? ` · Save ${money(save, currency)}` : ""}
                </span>
              </span>
            </span>
            <span className="text-[20px] font-black tabular-nums" data-price={o.id}>
              {money(o.oneTimePrice, currency)}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * The one shop block (homepage, ad-angle pages): packshot, name, facts, bundles, one button.
 * Waitlist → email form. Pre-order / available → Shopify cart. Sold out → notify form.
 */
export function BuyBlock({ source }: { source: string }) {
  const bag = useBag();
  const { state, buyable, offers, currency } = useShop();
  const [pick, setPick] = useState<OfferId>(offers.some((o) => o.id === offerConfig.defaultOffer) ? offerConfig.defaultOffer : offers[0].id);
  const offer = offers.find((o) => o.id === pick) ?? offers[0];
  const [caf, the, b12] = FORMULA;

  const add = () => {
    track("add_to_bag", { offer: offer.id, purchase_type: "one-time", source });
    bag.add({ offer: offer.id });
  };

  return (
    <div className="mx-auto grid max-w-[1180px] items-center gap-10 md:grid-cols-[1.05fr_1fr] md:gap-16">
      <div className="relative mx-auto aspect-[1058/675] w-full max-w-[620px]">
        <Image src={boxOpen} alt="The Still ON. N°01 box with its pink drawer open and the sachets inside." fill sizes="(max-width: 768px) 92vw, 50vw" className="object-contain drop-shadow-[0_30px_40px_rgba(17,17,17,0.18)]" />
      </div>
      <div>
        <p className="eyebrow text-grey">Still ON. / {PRODUCT.number}</p>
        <h2 className="display display-italic mt-3 text-[14vw] md:text-[4.6vw]">
          {buyable ? "Shop N°01." : "Be first in line."}
        </h2>
        <p className="mt-3 text-[15px] font-semibold">{SPEC_LINE}</p>
        {buyable ? (
          <>
            <div className="mt-6">
              <OfferPicker offers={offers} currency={currency} pick={offer.id} onPick={setPick} source={source} />
            </div>
            <div className="mt-5 flex items-baseline justify-between">
              <span className="text-[13px] font-semibold text-grey">
                {offer.boxes} {offer.boxes === 1 ? "box" : "boxes"} · {offer.strips} strips
              </span>
              <span className="text-[34px] leading-none font-black tabular-nums" data-testid="buy-total">
                {money(offer.oneTimePrice, currency)}
              </span>
            </div>
            <button type="button" onClick={add} disabled={bag.busy} className="btn btn-pink mt-5 min-h-[58px] w-full text-[14px]" data-testid="buy-preorder">
              {BUY_LABEL[state]}
            </button>
            {state === "preorder" ? <PreorderNote className="mt-4" /> : <p className="mt-4 text-[13px] text-grey">Shipping and taxes at checkout. Secure checkout by Shopify.</p>}
          </>
        ) : (
          <div className="mt-6 max-w-[560px]">
            <p className="mb-5 text-[16px] text-grey">{state === "sold_out" ? "This batch is gone. Leave your email and you’ll hear first when the next one is ready." : "Leave your email. You’ll hear first when pre-orders open, with the price."}</p>
            <WaitlistForm source={state === "sold_out" ? `${source}-sold-out` : source} tone="light" size="md" />
            <p className="mt-3 text-[13px] text-grey">Have a code? <Link href="/access" className="link-u font-bold text-ink" data-testid="access-link">Enter it here</Link></p>
          </div>
        )}
        <p className="mt-5 border-t border-ink/12 pt-4 text-[12px] text-grey">
          Per strip: caffeine {caf.amount} {caf.unit} · L-theanine {the.amount} {the.unit} · vitamin B12 {b12.amount} {b12.unit}. No sugar.
        </p>
      </div>
    </div>
  );
}

/** Four short answers. Shipping is only ever what the founder has set. */
export function ShortFaq() {
  const [caf] = FORMULA;
  const items: [string, string][] = [
    ["What is Still ON.?", "Caffeine, without the can. A thin mint strip that dissolves on your tongue, each one sealed in its own sachet."],
    ["Why a strip instead of coffee?", "Coffee is great when you have the time and a cup. A strip is for when you don’t: no water, nothing to carry or finish, 0 g sugar, and the amount is printed on the sachet."],
    ["How do you use it?", DIRECTIONS.join(" ")],
    ["How much caffeine is in one strip?", `${caf.amount} mg, less than a typical cup of coffee. Do not exceed 2 strips in 24 hours (80 mg). Not for children, pregnant or nursing women, or anyone sensitive to caffeine.`],
    ["When will orders ship?", SHIPS ? `Pre-orders ship ${SHIPS}. We email you when yours leaves.` : "We’ll email your ship date as soon as the first stock lands. If a pre-order is delayed, you can cancel for a full refund."],
  ];
  return (
    <section className="wrap py-16 md:py-24">
      <div className="mx-auto grid max-w-[1180px] gap-10 md:grid-cols-[0.8fr_1.2fr]">
        <h2 className="display display-italic text-[13vw] md:text-[4.6vw]">Questions<span className="text-pink">.</span></h2>
        <div className="border-t border-ink/15">
          {items.map(([q, a]) => (
            <details key={q} className="group border-b border-ink/15">
              <summary className="flex min-h-[60px] cursor-pointer list-none items-center justify-between gap-6 py-4 text-[16px] font-black uppercase [&::-webkit-details-marker]:hidden">
                {q}
                <span aria-hidden="true" className="text-[22px] leading-none font-normal transition-transform duration-200 group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="max-w-[60ch] pb-5 text-[15px] text-grey">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Peel → on the tongue → on. */
export const STEPS = [
  ["Peel.", "Open the sachet."],
  ["On the tongue.", "Place the strip on your tongue. No water."],
  ["On.", "It dissolves. Back to it."],
] as const;

/**
 * The mobile buy bar is shown only after the visitor has scrolled past the first screen, and hidden whenever a
 * watched element (hero, the buy block, the footer) is on screen, so it never covers a buy button or the footer.
 */
export function useStickyBar(refs: RefObject<HTMLElement | null>[]) {
  const [sticky, setSticky] = useState(false);
  useEffect(() => {
    const seen = new Map<Element, boolean>();
    const footer = document.querySelector("footer");
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => seen.set(e.target, e.isIntersecting));
      setSticky(![...seen.values()].some(Boolean));
    });
    refs.forEach((r) => r.current && io.observe(r.current));
    if (footer) io.observe(footer);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return sticky;
}

export function StickyBuyBar({ on, label, href = "#buy" }: { on: boolean; label: string; href?: string }) {
  return (
    <div className={`wl-sticky md:hidden ${on ? "is-on" : ""}`} aria-hidden={!on} inert={!on}>
      <a href={href} className="btn btn-pink w-full">
        {label}
      </a>
    </div>
  );
}
