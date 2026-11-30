"use client";
import { useEffect, useRef, useState } from "react";
import Image, { type StaticImageData } from "next/image";
import { money, offerConfig, unitLabel, type OfferId } from "@/config/offers";
import type { Angle, AngleImage } from "@/config/angles";
import { FORMULA, PRODUCT } from "@/lib/site";
import { track } from "@/lib/track";
import { captureAttribution } from "@/lib/attribution";
import { useCart } from "./Cart";
import { useBag } from "./Bag";
import { WaitlistForm } from "./WaitlistForm";
import strip from "@/assets/gen-strip.webp";
import tennis from "@/assets/gen-tennis.webp";
import boxer from "@/assets/gen-boxer.webp";
import box from "@/assets/render-box.webp";
import open from "@/assets/render-open.webp";

const IMAGES: Record<AngleImage, StaticImageData> = { strip, tennis, boxer, box };
const SHIPS = process.env.NEXT_PUBLIC_PREORDER_SHIPS?.trim() || null;

/** Plain-language pre-order terms, shown next to every buy button. */
function PreorderNote({ className = "" }: { className?: string }) {
  return (
    <p className={`text-[13px] leading-snug text-grey ${className}`}>
      <strong className="font-bold text-ink">Pre-order.</strong> {SHIPS ? `Ships ${SHIPS}.` : "We email your ship date as soon as the stock lands."} If it’s delayed, you can cancel for a full refund. Secure checkout by Shopify.
    </p>
  );
}

/**
 * One ad angle, one page, one action. Short on purpose: headline → why → buy.
 * Shopify on: pick a bundle, pre-order (bag → Shopify checkout, the order is tagged with this angle).
 * Shopify off: the same page collects waitlist emails tagged with this angle.
 */
export function AngleLanding({ angle }: { angle: Angle }) {
  const { commerce } = useCart();
  const bag = useBag();
  const shop = commerce.mode === "shopify" ? commerce : null;
  const offers = (shop ? shop.offers : offerConfig.offers).filter((o) => o.oneTimePrice > 0);
  const currency = shop ? shop.currency : offerConfig.currency;
  const [pick, setPick] = useState<OfferId>(offerConfig.defaultOffer);
  const offer = offers.find((o) => o.id === pick) ?? offers[0];
  const from = Math.min(...offers.map((o) => o.oneTimePrice));
  const hero = useRef<HTMLElement>(null);
  const buy = useRef<HTMLElement>(null);
  const [sticky, setSticky] = useState(false);

  useEffect(() => {
    captureAttribution(angle.slug);
    track("angle_view", { angle: angle.slug });
    const seen = new Map<Element, boolean>();
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => seen.set(e.target, e.isIntersecting));
      setSticky(![...seen.values()].some(Boolean));
    });
    if (hero.current) io.observe(hero.current);
    if (buy.current) io.observe(buy.current);
    return () => io.disconnect();
  }, [angle.slug]);

  const preorder = () => {
    track("add_to_bag", { offer: offer.id, purchase_type: "one-time", source: `angle-${angle.slug}` });
    bag.add({ offer: offer.id, type: "one-time", interval: null });
  };
  const [caf, the, b12] = FORMULA;

  return (
    <div className="bg-white text-ink">
      {/* 1. Angle + product + one button */}
      <section ref={hero} className="wrap grid gap-8 pt-[calc(var(--header-h)+12px)] pb-12 md:min-h-[92svh] md:grid-cols-[1.1fr_1fr] md:items-center md:gap-14 md:pb-16">
        <div className="order-2 -mt-2 md:order-1 md:mt-0">
          <p className="eyebrow mb-4 flex items-center gap-2 text-grey">
            <span className="inline-block h-2 w-2 rounded-full bg-pink" /> {shop ? "Pre-order open" : "Coming soon"} · {PRODUCT.number} Energy strips
          </p>
          <h1 className="text-[14vw] leading-[0.88] font-black tracking-[-0.045em] uppercase md:text-[5.6vw]" data-testid="angle-headline">
            {angle.headline.map((l) => (
              <span key={l} className="block">
                {l}
              </span>
            ))}
          </h1>
          <p className="mt-4 max-w-[34ch] text-[17px] leading-snug font-medium text-ink/80 md:text-[20px]">{angle.sub}</p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center md:mt-8">
            <a href="#buy" className="btn btn-pink min-h-[58px] px-9 text-[14px]" onClick={() => track("hero_cta_click", { cta: shop ? "preorder" : "waitlist", angle: angle.slug })}>
              {shop ? `Pre-order · from ${money(from, currency)}` : "Get it first"}
            </a>
            <span className="text-[14px] font-semibold text-grey">30 strips per box · Mint · No sugar</span>
          </div>
        </div>
        <div className="relative order-1 h-[38svh] overflow-hidden rounded-[24px] bg-bone md:order-2 md:h-auto md:aspect-[4/5] md:rounded-[28px]">
          <Image src={IMAGES[angle.image]} alt={angle.imageAlt} fill priority fetchPriority="high" sizes="(max-width: 768px) 100vw, 45vw" className={angle.image === "box" ? "object-contain p-[8%]" : "object-cover"} />
        </div>
      </section>

      {/* 2. Three reasons, one line each */}
      <section className="wrap border-t border-ink/10 py-14 md:py-20">
        <ul className="grid gap-8 md:grid-cols-3 md:gap-10">
          {angle.points.map((p) => (
            <li key={p.t}>
              <span className="mb-4 block h-1 w-10 bg-pink" />
              <p className="text-[22px] leading-tight font-black uppercase">{p.t}</p>
              <p className="mt-2 max-w-[32ch] text-[16px] text-grey">{p.l}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* 3. How it works: three steps */}
      <section className="wrap bg-ivory py-14 md:py-20">
        <div className="grid items-center gap-10 md:grid-cols-[1fr_1.2fr]">
          <div className="relative mx-auto aspect-[464/602] w-[62%] max-w-[300px] md:w-full">
            <Image src={open} alt="A Still ON. sachet peeled open, the strip lifting out." fill sizes="(max-width: 768px) 60vw, 300px" className="object-contain" />
          </div>
          <ol className="grid gap-6">
            {[
              ["Peel.", "Open the sachet."],
              ["On the tongue.", "Place the strip on your tongue. No water."],
              ["On.", "It dissolves. Back to it."],
            ].map(([t, l], i) => (
              <li key={t} className="flex items-baseline gap-5 border-b border-ink/10 pb-6 last:border-0">
                <span className="text-[44px] leading-none font-black text-pink tabular-nums">{i + 1}</span>
                <span>
                  <span className="block text-[26px] leading-none font-black uppercase">{t}</span>
                  <span className="mt-2 block text-[16px] text-grey">{l}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 4. Buy */}
      <section id="buy" ref={buy} className="wrap scroll-mt-[calc(var(--header-h)+12px)] py-16 md:py-24">
        <div className="mx-auto max-w-[980px]">
          <h2 className="text-[11vw] leading-[0.9] font-black tracking-[-0.04em] uppercase md:text-[4.4vw]">
            {shop ? "Pre-order yours." : "Be first in line."}
          </h2>
          {shop ? (
            <div className="mt-8 grid gap-8 md:grid-cols-[1fr_1fr] md:items-start">
              <div role="radiogroup" aria-label="Choose a bundle" className="grid gap-3" data-testid="angle-offers">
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
                        track("offer_select", { offer: o.id, source: `angle-${angle.slug}` });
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
                <p className="mt-1 text-[44px] leading-none font-black tabular-nums">{money(offer.oneTimePrice, currency)}</p>
                <button type="button" onClick={preorder} className="btn btn-pink mt-6 min-h-[58px] w-full text-[14px]" data-testid="angle-preorder">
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
              <WaitlistForm source={`angle-${angle.slug}`} tone="light" size="md" />
            </div>
          )}
        </div>
      </section>

      {/* 5. Four short answers */}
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

      {/* 6. Closer */}
      <section data-nav-tone="dark" className="bg-pink text-white">
        <div className="wrap flex flex-col items-start gap-6 py-16 md:flex-row md:items-end md:justify-between md:py-20">
          <p className="text-[14vw] leading-[0.88] font-black tracking-[-0.045em] uppercase italic md:text-[6vw]">{angle.closer}</p>
          <a href="#buy" className="btn btn-ivory min-h-[58px] px-9" onClick={() => track("hero_cta_click", { cta: "closer", angle: angle.slug })}>
            {shop ? "Pre-order now" : "Get it first"}
          </a>
        </div>
      </section>

      {/* mobile buy bar */}
      <div className={`wl-sticky md:hidden ${sticky ? "is-on" : ""}`} aria-hidden={!sticky} inert={!sticky}>
        <a href="#buy" className="btn btn-pink w-full">
          {shop ? `Pre-order · from ${money(from, currency)}` : "Get it first"}
        </a>
      </div>
    </div>
  );
}
