"use client";
import { useEffect, useState, type RefObject } from "react";
import { money, offerConfig, unitLabel, type OfferId } from "@/config/offers";
import { FORMULA } from "@/lib/site";
import { track } from "@/lib/track";
import { useCart } from "./Cart";
import { useBag } from "./Bag";
import { WaitlistForm } from "./WaitlistForm";

export const SHIPS = process.env.NEXT_PUBLIC_PREORDER_SHIPS?.trim() || null;

/** Shopify on → the store's offers and currency. Shopify off → null (pages collect emails instead). */
export function useShop() {
  const { commerce } = useCart();
  const shop = commerce.mode === "shopify" ? commerce : null;
  const offers = (shop ? shop.offers : offerConfig.offers).filter((o) => o.oneTimePrice > 0);
  const currency = shop ? shop.currency : offerConfig.currency;
  const from = Math.min(...offers.map((o) => o.oneTimePrice));
  return { shop, offers, currency, from };
}

/** Plain-language pre-order terms, shown next to every buy button. */
export function PreorderNote({ className = "" }: { className?: string }) {
  return (
    <p className={`text-[13px] leading-snug text-grey ${className}`}>
      <strong className="font-bold text-ink">Pre-order.</strong> {SHIPS ? `Ships ${SHIPS}.` : "We email your ship date as soon as the stock lands."} If it’s delayed, you can cancel for a full refund. Secure checkout by Shopify.
    </p>
  );
}

/**
 * The one buy block: pick 1 or 2 boxes, pre-order (bag → Shopify checkout).
 * Without Shopify it is a waitlist signup. `source` tags the analytics and the signup.
 */
export function BuyBlock({ source }: { source: string }) {
  const bag = useBag();
  const { shop, offers, currency } = useShop();
  const [pick, setPick] = useState<OfferId>(offerConfig.defaultOffer);
  const offer = offers.find((o) => o.id === pick) ?? offers[0];
  const [caf, the, b12] = FORMULA;

  const preorder = () => {
    track("add_to_bag", { offer: offer.id, purchase_type: "one-time", source });
    bag.add({ offer: offer.id, type: "one-time", interval: null });
  };

  return (
    <div className="mx-auto max-w-[980px]">
      <h2 className="text-[11vw] leading-[0.9] font-black tracking-[-0.04em] uppercase md:text-[4.4vw]">{shop ? "Pre-order yours." : "Be first in line."}</h2>
      {shop ? (
        <div className="mt-8 grid gap-8 md:grid-cols-[1fr_1fr] md:items-start">
          <div role="radiogroup" aria-label="Choose a bundle" className="grid gap-3" data-testid="buy-offers">
            {offers.map((o) => {
              const on = o.id === offer.id;
              return (
                <button
                  key={o.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => {
                    setPick(o.id);
                    track("offer_select", { offer: o.id, source });
                  }}
                  className={`flex items-center justify-between gap-4 rounded-[18px] p-5 text-left transition-[box-shadow,background-color] duration-200 ${on ? "bg-white shadow-[inset_0_0_0_2px_var(--color-ink)]" : "bg-bone hover:bg-[#e7e5e1]"}`}
                >
                  <span className="flex items-center gap-4">
                    <span className={`grid h-5 w-5 flex-none place-items-center rounded-full ${on ? "bg-pink" : "ring-[1.5px] ring-ink/30"}`}>{on && <span className="h-2 w-2 rounded-full bg-white" />}</span>
                    <span>
                      <span className="block text-[17px] font-black uppercase">
                        {o.boxes} {o.boxes === 1 ? "box" : "boxes"}
                        {o.label === "recommended" && <span className="ml-2 rounded-full bg-pink px-2 py-0.5 align-middle text-[10px] tracking-[0.08em] text-white">Most picked</span>}
                      </span>
                      <span className="block text-[13px] text-grey">
                        {o.strips} strips · {unitLabel(o, "one-time", currency)}
                      </span>
                    </span>
                  </span>
                  <span className="text-[22px] font-black tabular-nums" data-price={o.id}>
                    {money(o.oneTimePrice, currency)}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="rounded-[22px] bg-ivory p-6 md:p-8">
            <p className="text-[15px] font-semibold text-grey">
              {offer.boxes} {offer.boxes === 1 ? "box" : "boxes"} · {offer.strips} strips
            </p>
            <p className="mt-1 text-[44px] leading-none font-black tabular-nums" data-testid="buy-total">
              {money(offer.oneTimePrice, currency)}
            </p>
            <button type="button" onClick={preorder} className="btn btn-pink mt-6 min-h-[58px] w-full text-[14px]" data-testid="buy-preorder">
              Pre-order now
            </button>
            <PreorderNote className="mt-4" />
            <p className="mt-4 border-t border-ink/10 pt-4 text-[13px] text-grey">
              Per strip: caffeine {caf.amount} {caf.unit} · L-theanine {the.amount} {the.unit} · vitamin B12 {b12.amount} {b12.unit}. Shipping and taxes at checkout.
            </p>
          </div>
        </div>
      ) : (
        <div className="mt-8 max-w-[600px]">
          <p className="mb-6 text-[17px] text-grey">Leave your email. You’ll hear first when pre-orders open, with the price.</p>
          <WaitlistForm source={source} tone="light" size="md" />
        </div>
      )}
    </div>
  );
}

/** Four short answers: what's in it, how many, when it ships, can I cancel. */
export function ShortFaq() {
  const [caf, the, b12] = FORMULA;
  return (
    <section className="wrap border-t border-ink/10 py-14 md:py-20">
      <div className="mx-auto grid max-w-[980px] gap-x-12 gap-y-8 md:grid-cols-2">
        {[
          ["What’s in one strip?", `Caffeine ${caf.amount} mg, L-theanine ${the.amount} mg and vitamin B12 ${b12.amount} mcg. No sugar. Mint.`],
          ["How many can I take?", "Up to 2 strips in 24 hours (80 mg caffeine). Not for children, people who are pregnant or nursing, or anyone sensitive to caffeine."],
          ["When does it ship?", SHIPS ? `Pre-orders ship ${SHIPS}. We email you when yours leaves.` : "As soon as the stock lands. We email your ship date first."],
          ["Can I cancel?", "Yes. If your pre-order is delayed, you can cancel for a full refund."],
        ].map(([q, a]) => (
          <div key={q}>
            <p className="text-[17px] font-black uppercase">{q}</p>
            <p className="mt-2 text-[15px] text-grey">{a}</p>
          </div>
        ))}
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

/** True while none of the watched sections is on screen: drives the mobile buy bar. */
export function useStickyBar(refs: RefObject<HTMLElement | null>[]) {
  const [sticky, setSticky] = useState(false);
  useEffect(() => {
    const seen = new Map<Element, boolean>();
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => seen.set(e.target, e.isIntersecting));
      setSticky(![...seen.values()].some(Boolean));
    });
    refs.forEach((r) => r.current && io.observe(r.current));
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return sticky;
}

export function StickyBuyBar({ on, label }: { on: boolean; label: string }) {
  return (
    <div className={`wl-sticky md:hidden ${on ? "is-on" : ""}`} aria-hidden={!on} inert={!on}>
      <a href="#buy" className="btn btn-pink w-full">
        {label}
      </a>
    </div>
  );
}
