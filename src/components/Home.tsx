"use client";
import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { money } from "@/config/offers";
import { PRODUCT } from "@/lib/site";
import { track } from "@/lib/track";
import { captureAttribution } from "@/lib/attribution";
import { BuyBlock, ShortFaq, STEPS, StickyBuyBar, useShop, useStickyBar } from "./Preorder";
import strip from "@/assets/gen-strip.webp";
import tennis from "@/assets/gen-tennis.webp";
import boxer from "@/assets/gen-boxer.webp";
import runner from "@/assets/gen-runner.webp";
import open from "@/assets/render-open.webp";

const REASONS = [
  { t: "No water", l: "One thin strip on the tongue. It dissolves. Nothing to carry, nothing to finish." },
  { t: "40 mg. Every strip.", l: "40 mg caffeine and 40 mg L-theanine. Less caffeine than a typical cup of coffee." },
  { t: "Pocket sized", l: "Each strip sealed in its own sachet. Mint. No sugar." },
];
const MOMENTS = [
  { src: tennis, alt: "A tennis player mid-serve in a bright studio.", l: "The late session." },
  { src: boxer, alt: "A boxer between rounds, hands wrapped, holding a white strip.", l: "Between rounds." },
  { src: runner, alt: "A runner mid-stride in a bright studio.", l: "The early run." },
];

/**
 * Homepage, short on purpose: what it is → why → how → when → buy → answers → closer.
 * Same buy block as the product page and the ad-angle pages (pre-order in shop mode, waitlist otherwise).
 * No ratings, customer counts or gifts until they are real.
 */
export function Home() {
  const { shop, currency, from } = useShop();
  const hero = useRef<HTMLElement>(null);
  const buy = useRef<HTMLElement>(null);
  const sticky = useStickyBar([hero, buy]);
  const cta = shop ? `Pre-order · from ${money(from, currency)}` : "Get early access";

  useEffect(() => {
    captureAttribution();
  }, []);

  return (
    <div className="bg-white text-ink">
      {/* 1. What it is + one button */}
      <section ref={hero} className="wrap grid gap-8 pt-[calc(var(--header-h)+12px)] pb-12 md:min-h-[92svh] md:grid-cols-[1.1fr_1fr] md:items-center md:gap-14 md:pb-16">
        <div className="order-2 -mt-2 md:order-1 md:mt-0">
          <p className="eyebrow mb-4 flex items-center gap-2 text-grey">
            <span className="inline-block h-2 w-2 rounded-full bg-pink" /> {shop ? "Pre-order open" : "Coming soon"} · {PRODUCT.number} Energy strips
          </p>
          <h1 className="text-[14vw] leading-[0.88] font-black tracking-[-0.045em] uppercase md:text-[5.6vw]">
            <span className="block">Caffeine,</span>
            <span className="block">without</span>
            <span className="block">the can.</span>
          </h1>
          <p className="mt-4 max-w-[34ch] text-[17px] leading-snug font-medium text-ink/80 md:text-[20px]">A thin mint strip that dissolves on your tongue. 40 mg caffeine, 40 mg L-theanine. No water.</p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center md:mt-8">
            <a href="#buy" className="btn btn-pink min-h-[58px] px-9 text-[14px]" onClick={() => track("hero_cta_click", { cta: shop ? "preorder" : "early_access", page: "home" })}>
              {cta}
            </a>
            <span className="text-[14px] font-semibold text-grey">30 strips per box · Mint · No sugar</span>
          </div>
        </div>
        <div className="relative order-1 h-[38svh] overflow-hidden rounded-[24px] bg-bone md:order-2 md:aspect-[4/5] md:h-auto md:rounded-[28px]">
          <Image src={strip} alt="A hand with a pink nail holds the small white Still ON. strip." fill priority fetchPriority="high" sizes="(max-width: 768px) 100vw, 45vw" className="object-cover" />
        </div>
      </section>

      {/* 2. Three reasons */}
      <section className="wrap border-t border-ink/10 py-14 md:py-20">
        <ul className="grid gap-8 md:grid-cols-3 md:gap-10" data-testid="reasons">
          {REASONS.map((p) => (
            <li key={p.t}>
              <span className="mb-4 block h-1 w-10 bg-pink" />
              <h2 className="text-[22px] leading-tight font-black uppercase">{p.t}</h2>
              <p className="mt-2 max-w-[32ch] text-[16px] text-grey">{p.l}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* 3. How it works */}
      <section className="wrap bg-ivory py-14 md:py-20">
        <div className="grid items-center gap-10 md:grid-cols-[1fr_1.2fr]">
          <div className="relative mx-auto aspect-[464/602] w-[62%] max-w-[300px] md:w-full">
            <Image src={open} alt="A Still ON. sachet peeled open, the strip lifting out." fill sizes="(max-width: 768px) 60vw, 300px" className="object-contain" />
          </div>
          <ol className="grid gap-6">
            {STEPS.map(([t, l], i) => (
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

      {/* 4. When: three photos, one line each */}
      <section className="wrap py-14 md:py-20">
        <h2 className="text-[11vw] leading-[0.9] font-black tracking-[-0.04em] uppercase md:text-[4.4vw]">The day isn’t done.</h2>
        <ul data-row className="-mx-4 mt-8 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible md:px-0">
          {MOMENTS.map((m) => (
            <li key={m.l} className="w-[72%] flex-none snap-start md:w-auto">
              <div className="relative aspect-[4/5] overflow-hidden rounded-[22px] bg-bone">
                <Image src={m.src} alt={m.alt} fill sizes="(max-width: 768px) 72vw, 30vw" className="object-cover" />
              </div>
              <p className="mt-3 text-[18px] font-black uppercase">{m.l}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* 5. Buy */}
      <section id="buy" ref={buy} className="wrap scroll-mt-[calc(var(--header-h)+12px)] border-t border-ink/10 py-16 md:py-24">
        <BuyBlock source="home" />
        <p className="mx-auto mt-8 max-w-[980px] text-[14px] text-grey">
          Want the details first?{" "}
          <Link href="/products/energy-strips" className="font-bold text-ink underline underline-offset-2">
            See the product page
          </Link>
        </p>
      </section>

      {/* 6. Answers */}
      <ShortFaq />

      {/* 7. Closer */}
      <section data-nav-tone="dark" className="bg-pink text-white">
        <div className="wrap flex flex-col items-start gap-6 py-16 md:flex-row md:items-end md:justify-between md:py-20">
          <p className="text-[14vw] leading-[0.88] font-black tracking-[-0.045em] uppercase italic md:text-[6vw]">Still ON?</p>
          <a href="#buy" className="btn btn-ivory min-h-[58px] px-9" onClick={() => track("hero_cta_click", { cta: "closer", page: "home" })}>
            {shop ? "Pre-order now" : "Get early access"}
          </a>
        </div>
      </section>

      <StickyBuyBar on={sticky} label={cta} />
    </div>
  );
}
