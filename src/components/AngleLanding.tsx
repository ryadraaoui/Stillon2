"use client";
import { useEffect, useRef } from "react";
import Image, { type StaticImageData } from "next/image";
import { money } from "@/config/offers";
import type { Angle, AngleImage } from "@/config/angles";
import { PRODUCT } from "@/lib/site";
import { track } from "@/lib/track";
import { captureAttribution } from "@/lib/attribution";
import { BuyBlock, ShortFaq, STEPS, StickyBuyBar, useShop, useStickyBar } from "./Preorder";
import strip from "@/assets/gen-strip.webp";
import tennis from "@/assets/gen-tennis.webp";
import boxer from "@/assets/gen-boxer.webp";
import box from "@/assets/render-box.webp";
import open from "@/assets/render-open.webp";

const IMAGES: Record<AngleImage, StaticImageData> = { strip, tennis, boxer, box };

/**
 * One ad angle, one page, one action. Short on purpose: headline → why → buy.
 * Shopify on: pick a bundle, pre-order (bag → Shopify checkout, the order is tagged with this angle).
 * Shopify off: the same page collects waitlist emails tagged with this angle.
 */
export function AngleLanding({ angle }: { angle: Angle }) {
  const { buyable: shop, currency, from } = useShop();
  const hero = useRef<HTMLElement>(null);
  const buy = useRef<HTMLElement>(null);
  const sticky = useStickyBar([hero, buy]);

  useEffect(() => {
    captureAttribution(angle.slug);
    track("angle_view", { angle: angle.slug });
  }, [angle.slug]);

  return (
    <div className="bg-ivory text-ink">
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

      {/* 4. Buy */}
      <section id="buy" ref={buy} className="wrap scroll-mt-[calc(var(--header-h)+12px)] py-16 md:py-24">
        <BuyBlock source={`angle-${angle.slug}`} />
      </section>

      {/* 5. Four short answers */}
      <ShortFaq />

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
      <StickyBuyBar on={sticky} label={shop ? `Pre-order · from ${money(from, currency)}` : "Get it first"} />
    </div>
  );
}
