"use client";
import { useEffect, useRef, useState } from "react";
import Image, { type StaticImageData } from "next/image";
import { money, offerConfig, unitLabel, type Offer, type OfferId } from "@/config/offers";
import { FORMULA, PRODUCT } from "@/lib/site";
import { track } from "@/lib/track";
import { captureAttribution } from "@/lib/attribution";
import { useCart } from "./Cart";
import { useBag } from "./Bag";
import { WaitlistForm } from "./WaitlistForm";
import strip from "@/assets/gen-strip.webp";
import box from "@/assets/render-box.webp";
import open from "@/assets/render-open.webp";
import boxer from "@/assets/gen-boxer.webp";

const SHIPS = process.env.NEXT_PUBLIC_PREORDER_SHIPS?.trim() || null;
const SHOTS: { src: StaticImageData; alt: string; fit: string; bg: string }[] = [
  { src: strip, alt: "A hand with a pink nail holds the small white Still ON. strip.", fit: "object-cover", bg: "bg-bone" },
  { src: box, alt: "The Still ON. box with two sachets.", fit: "object-contain p-[9%]", bg: "bg-[#ecebe8]" },
  { src: open, alt: "A sachet peeled open, the strip lifting out.", fit: "object-cover", bg: "bg-pink" },
  { src: boxer, alt: "A boxer between rounds holding a strip.", fit: "object-cover", bg: "bg-bone" },
];

/* simple line icons, drawn here so nothing external loads */
const Icon = {
  bolt: <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />,
  drop: (
    <>
      <path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z" />
      <path d="M4 4l16 16" />
    </>
  ),
  pocket: (
    <>
      <rect x="5" y="3" width="14" height="18" rx="2" />
      <path d="M5 8h14M9 5.5h6" />
    </>
  ),
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  leaf: <path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14Zm0 0 7-7" />,
  zero: <circle cx="12" cy="12" r="7" />,
};
function I({ d, className = "h-6 w-6" }: { d: React.ReactNode; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {d}
    </svg>
  );
}

/** What two boxes cost if bought as single boxes: the only "was" price we show, because it's real. */
const singlesPrice = (o: Offer, offers: Offer[]) => {
  const one = offers.find((x) => x.boxes === 1);
  return one && o.boxes > 1 ? one.oneTimePrice * o.boxes : null;
};

/**
 * Product page, shop-first: photo + three fact tiles, title, chips, price, one big button.
 * Shopify on → bundle → bag → Shopify checkout (pre-order). Shopify off → the same layout collects emails.
 * No ratings, customer counts or gifts are shown until they are real.
 */
export function Pdp({ cancelled = false }: { cancelled?: boolean }) {
  const { commerce } = useCart();
  const bag = useBag();
  const shop = commerce.mode === "shopify" ? commerce : null;
  const offers = shop ? shop.offers : offerConfig.offers;
  const currency = shop ? shop.currency : offerConfig.currency;
  const [pick, setPick] = useState<OfferId>(offers.some((o) => o.id === offerConfig.defaultOffer) ? offerConfig.defaultOffer : offers[0].id);
  const offer = offers.find((o) => o.id === pick) ?? offers[0];
  const was = singlesPrice(offer, offers);
  const save = was ? was - offer.oneTimePrice : 0;
  const [shot, setShot] = useState(0);
  const buyRef = useRef<HTMLDivElement>(null);
  const [sticky, setSticky] = useState(false);
  const [caf, the, b12] = FORMULA;

  useEffect(() => {
    captureAttribution();
    track("product_page_view", { mode: shop ? "shop" : "prelaunch" });
    const el = buyRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setSticky(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, [shop]);

  const add = () => {
    track("add_to_bag", { offer: offer.id, purchase_type: "one-time", source: "pdp" });
    bag.add({ offer: offer.id, type: "one-time", interval: null });
  };
  const s = SHOTS[shot];

  return (
    <div className="bg-white text-ink">
      <div className="bg-ink pt-[calc(var(--header-h)+2px)] text-center text-[12px] font-bold tracking-[0.12em] text-ivory uppercase">
        <p className="py-2.5">{shop ? (SHIPS ? `Pre-orders open · ships ${SHIPS}` : "Pre-orders open · first boxes ship first") : "Coming soon · be first in line"}</p>
      </div>

      <section className="wrap grid gap-8 pt-5 pb-14 md:grid-cols-[1.05fr_1fr] md:gap-14 md:pt-10 md:pb-20">
        {cancelled && (
          <p role="status" className="rounded-2xl bg-bone px-5 py-4 text-sm font-semibold md:col-span-2">
            Checkout cancelled. Nothing was charged, and your bag is still here.
          </p>
        )}
        {/* gallery: main photo + three fact tiles */}
        <div className="min-w-0 md:sticky md:top-24 md:self-start">
          <div className="grid grid-cols-[1fr_27%] gap-2.5 md:gap-3">
            <div className={`relative aspect-[4/5] overflow-hidden rounded-[22px] ${s.bg}`}>
              <Image key={shot} src={s.src} alt={s.alt} fill priority={shot === 0} sizes="(max-width: 768px) 70vw, 40vw" className={`${s.fit} page-in`} />
              <span className="absolute top-3 left-3 rounded-full bg-pink px-3 py-1.5 text-[12px] font-black tracking-[0.06em] text-white uppercase">{PRODUCT.number} · Mint</span>
            </div>
            <ul className="grid grid-rows-3 gap-2.5 md:gap-3" aria-label="Key facts">
              {[
                [Icon.bolt, `${caf.amount} mg`, "Caffeine"],
                [Icon.drop, "No water", "needed"],
                [Icon.pocket, "Pocket", "sized"],
              ].map(([icon, a, b], i) => (
                <li key={i} className="flex flex-col items-center justify-center rounded-[18px] bg-bone px-1 text-center">
                  <I d={icon} className="h-7 w-7 text-pink md:h-9 md:w-9" />
                  <span className="mt-1.5 text-[12px] leading-tight font-black uppercase md:text-[14px]">{a}</span>
                  <span className="text-[11px] leading-tight text-grey md:text-[13px]">{b as string}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-3 flex gap-2" role="tablist" aria-label="Photos">
            {SHOTS.map((x, i) => (
              <button key={i} type="button" role="tab" aria-selected={i === shot} aria-label={`Photo ${i + 1}`} onClick={() => setShot(i)} className={`relative h-14 w-14 overflow-hidden rounded-xl ${x.bg} ${i === shot ? "ring-2 ring-ink" : "opacity-70 hover:opacity-100"}`}>
                <Image src={x.src} alt="" fill sizes="56px" className={x.fit.replace(/p-\[[^\]]+\]/, "p-1")} />
              </button>
            ))}
          </div>
        </div>

        {/* buy column */}
        <div className="min-w-0">
          <p className="text-[14px] font-semibold text-grey">
            <span className="text-pink">●</span> {PRODUCT.count} strips per box · Mint · No sugar
          </p>
          <h1 className="mt-2 text-[11vw] leading-[0.92] font-black tracking-[-0.04em] uppercase md:text-[3.8vw]">Energy strips</h1>
          <p className="mt-2 text-[18px] font-semibold">Caffeine, without the can.</p>
          <ul className="mt-4 flex flex-wrap gap-2">
            {["Dissolves on your tongue", "No can, no cup"].map((c) => (
              <li key={c} className="rounded-full px-3 py-1.5 text-[13px] font-bold shadow-[inset_0_0_0_1.5px_var(--color-pink)]">
                {c}
              </li>
            ))}
          </ul>

          <div ref={buyRef} id="buy" className="mt-6 scroll-mt-28">
            {shop ? (
              <>
                <p className="flex flex-wrap items-baseline gap-3">
                  <span className="text-[40px] leading-none font-black tabular-nums" data-testid="pdp-price">
                    {money(offer.oneTimePrice, currency)}
                  </span>
                  {was && save > 0 && (
                    <>
                      <span className="text-[20px] font-semibold text-grey line-through tabular-nums">{money(was, currency)}</span>
                      <span className="rounded-full bg-pink px-3 py-1 text-[13px] font-black text-white uppercase" data-testid="pdp-save">
                        Save {money(save, currency)}
                      </span>
                    </>
                  )}
                </p>
                <p className="mt-1 text-[13px] text-grey">{unitLabel(offer, "one-time", currency)}{was && save > 0 ? ` · vs. ${offer.boxes} single boxes` : ""}</p>
              </>
            ) : null}

            <ul className="mt-5 grid grid-cols-2 gap-2">
              {[
                `${caf.amount} mg caffeine`,
                `${the.amount} mg L-theanine`,
                "No sugar",
                "Less caffeine than coffee",
              ].map((t) => (
                <li key={t} className="flex items-center gap-2 rounded-[14px] bg-bone px-3 py-3 text-[14px] font-bold">
                  <span className="grid h-5 w-5 flex-none place-items-center rounded-full bg-ink text-white">
                    <I d={Icon.check} className="h-3.5 w-3.5" />
                  </span>
                  {t}
                </li>
              ))}
            </ul>

            {shop ? (
              <>
                <div role="radiogroup" aria-label="How many boxes" className={`mt-5 grid gap-2.5 ${offers.length === 2 ? "grid-cols-2" : "grid-cols-3"}`} data-testid="pdp-offers">
                  {offers.map((o) => {
                    const on = o.id === offer.id;
                    const w = singlesPrice(o, offers);
                    return (
                      <button
                        key={o.id}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => {
                          setPick(o.id);
                          track("offer_select", { offer: o.id, source: "pdp" });
                        }}
                        className={`relative rounded-[16px] p-4 text-left transition-[box-shadow,background-color] ${on ? "bg-white shadow-[inset_0_0_0_2px_var(--color-ink)]" : "bg-bone hover:bg-[#e7e5e1]"}`}
                      >
                        {o.label === "recommended" && <span className="absolute -top-2.5 right-3 rounded-full bg-pink px-2 py-0.5 text-[10px] font-black tracking-[0.06em] text-white uppercase">Most picked</span>}
                        <span className="block text-[16px] font-black uppercase">
                          {o.boxes} {o.boxes === 1 ? "box" : "boxes"}
                        </span>
                        <span className="block text-[13px] text-grey">{o.strips} strips</span>
                        <span className="mt-2 block text-[18px] font-black tabular-nums" data-price={o.id}>
                          {money(o.oneTimePrice, currency)}
                          {w && w > o.oneTimePrice && <span className="ml-2 text-[13px] font-semibold text-grey line-through">{money(w, currency)}</span>}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <button type="button" onClick={add} className="btn btn-pink mt-5 min-h-[60px] w-full text-[15px]" data-testid="pdp-add">
                  Pre-order <span aria-hidden="true">·</span> {money(offer.oneTimePrice, currency)}
                </button>
                <p className="mt-3 text-[13px] leading-snug text-grey">
                  <strong className="text-ink">Pre-order.</strong> {SHIPS ? `Ships ${SHIPS}.` : "We email your ship date as soon as the stock lands."} If it’s delayed, you can cancel for a full refund. Secure checkout by Shopify. Shipping and taxes at checkout.
                </p>
              </>
            ) : (
              <div className="mt-6">
                <p className="mb-4 text-[16px] text-grey">Not on sale yet. Leave your email and you’ll hear first, with the price.</p>
                <WaitlistForm source="pdp" tone="light" size="md" />
              </div>
            )}
          </div>

          {/* short details, closed by default */}
          <div className="mt-8 border-t border-ink/15">
            {[
              ["How to use", "Peel the sachet open. Place one strip on your tongue. Let it dissolve. No water."],
              ["What’s in one strip", `Caffeine ${caf.amount} mg · L-theanine ${the.amount} mg · vitamin B12 ${b12.amount} ${b12.unit} (100% DV). No sugar. Mint.`],
              ["In the box", `${PRODUCT.count} strips, each sealed in its own sachet. Box ${PRODUCT.box.w} × ${PRODUCT.box.h} × ${PRODUCT.box.d} mm.`],
              ["Safety", "Contains caffeine: 40 mg per strip. Do not exceed 2 strips in 24 hours (80 mg). Not recommended for children, people who are pregnant or nursing, or those sensitive to caffeine."],
              ["Shipping & pre-orders", SHIPS ? `Pre-orders ship ${SHIPS}. We email you when yours leaves. If it’s delayed, you can cancel for a full refund.` : "We email your ship date as soon as the stock lands. If it’s delayed, you can cancel for a full refund."],
            ].map(([q, a], i) => (
              <details key={q} className="group border-b border-ink/15" open={i === 0}>
                <summary className="flex cursor-pointer list-none items-center justify-between py-4 text-[15px] font-black uppercase">
                  {q}
                  <span className="text-xl transition-transform group-open:rotate-45" aria-hidden="true">
                    +
                  </span>
                </summary>
                <p className="pb-4 text-[15px] text-grey" data-testid={i === 1 ? "usage" : undefined}>
                  {a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {shop && (
        <div className={`wl-sticky md:hidden ${sticky ? "is-on" : ""}`} aria-hidden={!sticky} inert={!sticky}>
          <button type="button" onClick={add} className="btn btn-pink w-full">
            Pre-order · {money(offer.oneTimePrice, currency)}
          </button>
        </div>
      )}
    </div>
  );
}
