"use client";
import { useEffect, useLayoutEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { money } from "@/config/offers";
import { PRODUCT } from "@/lib/site";
import { track } from "@/lib/track";
import { captureAttribution } from "@/lib/attribution";
import { BuyBlock, ShortFaq, STEPS, StickyBuyBar, useShop, useStickyBar } from "./Preorder";
import { Reveal, Line } from "./Reveal";
import { Logo } from "./Brand";
import strip from "@/assets/gen-strip.webp";
import tennis from "@/assets/gen-tennis.webp";
import boxer from "@/assets/gen-boxer.webp";
import runner from "@/assets/gen-runner.webp";
import open from "@/assets/render-open.webp";

gsap.registerPlugin(ScrollTrigger);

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
const HERO_LINES = ["Caffeine,", "without", "the can."];

/**
 * The box opens like a drawer as it scrolls into view: the sleeve slides off to the right and the pink tray
 * inside carries the line. Scrubbed by scroll (the visitor drives it), transform only.
 * Without motion (reduced motion or no JS) it renders already open.
 */
function Drawer() {
  const root = useRef<HTMLDivElement>(null);
  // layout effect: GSAP must restore the DOM before React removes it on navigation
  useLayoutEffect(() => {
    const el = root.current!;
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const q = gsap.utils.selector(el);
      gsap.set(q("[data-sleeve]"), { x: 0, xPercent: 0 });
      gsap.set(q("[data-tray-inner]"), { xPercent: -6 });
      gsap.set(q("[data-tray-shade]"), { opacity: 1 });
      gsap.set(q("[data-tray-line] > span"), { yPercent: 110 });
      gsap.set(q("[data-tray-meta]"), { opacity: 0 });
      const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: "top 62%", end: "center 42%", scrub: 0.8, invalidateOnRefresh: true } });
      tl.fromTo(q("[data-sleeve]"), { x: 0, xPercent: 0 }, { x: 0, xPercent: 86, duration: 1, ease: "power2.inOut" }, 0)
        .fromTo(q("[data-tray-inner]"), { xPercent: -6 }, { xPercent: 0, duration: 1, ease: "power2.out" }, 0)
        .fromTo(q("[data-tray-shade]"), { opacity: 1 }, { opacity: 0, duration: 0.8, ease: "none" }, 0.1)
        .to(q("[data-tray-line] > span"), { yPercent: 0, duration: 0.55, stagger: 0.12, ease: "power3.out" }, 0.35)
        .fromTo(q("[data-tray-meta]"), { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0.75);
    }, el);
    return () => mm.revert();
  }, []);

  const lines = ["The day", "isn’t", "done."];
  return (
    <div ref={root} data-clip className="relative h-[86vw] overflow-hidden rounded-[24px] bg-pink md:h-[34vw] md:max-h-[560px] md:rounded-[28px]">
      {/* the tray */}
      <div data-tray-inner className="absolute inset-0 flex flex-col justify-between p-6 pr-[18%] text-white md:p-12 md:pr-[16%]">
        <p data-tray-meta className="eyebrow flex items-center gap-2 text-white/80">
          {PRODUCT.number} · 30 strips · Mint
        </p>
        <h2 className="text-[16vw] leading-[0.86] font-black tracking-[-0.05em] uppercase italic md:text-[8.4vw]">
          {lines.map((l, i) => (
            <span key={l} data-tray-line className={`block overflow-hidden pb-[0.04em] ${i === 1 ? "md:inline-block md:pr-[0.25em]" : i === 0 ? "md:inline-block md:pr-[0.25em]" : "md:block"}`}>
              <span className="block">{l}</span>
            </span>
          ))}
        </h2>
      </div>
      {/* inner shadow cast by the sleeve while it is closed */}
      <div data-tray-shade aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(0,0,0,0.1),transparent_35%)] opacity-0" />
      {/* the sleeve: the box front, sliding off to the right */}
      <div data-sleeve aria-hidden="true" className="absolute inset-0 border-l border-ink/10 bg-[linear-gradient(100deg,#fbf9f6,#efebe5)] shadow-[-24px_0_48px_-12px_rgba(0,0,0,0.28)]" style={{ transform: "translateX(86%)" }}>
        {/* the edge that stays visible when open: a pull tab and the wordmark, read top to bottom */}
        <div className="absolute inset-y-0 left-0 flex w-[14%] flex-col items-center justify-between border-r border-ink/10 py-6 md:py-10">
          <span className="h-10 w-1.5 rounded-full bg-ink/15 md:h-14" />
          <span className="text-[3.4vw] font-black tracking-[0.18em] whitespace-nowrap text-ink uppercase [writing-mode:vertical-rl] md:text-[0.95vw]">
            Still ON. · {PRODUCT.number}
          </span>
          <span className="h-2 w-2 rounded-full bg-pink" />
        </div>
        {/* the box face, seen only while closed */}
        <div className="absolute inset-y-0 right-0 left-[14%] flex flex-col justify-between p-6 md:p-12">
          <div className="flex items-start justify-between">
            <Logo decorative className="h-auto w-[38%] max-w-[260px]" />
            <span className="text-[12px] font-extrabold md:text-[14px]">{PRODUCT.number}</span>
          </div>
          <div>
            <p className="text-[7vw] leading-none font-black tracking-[-0.03em] uppercase md:text-[3.2vw]">Energy strips</p>
            <p className="mt-2 text-[13px] font-semibold text-grey md:text-[15px]">Caffeine + L-theanine · Mint · 30 strips</p>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Homepage, short on purpose: what it is → why → how → when → buy → answers → closer.
 * Motion is a campaign, not a demo: the hero writes itself in once, the box opens as you scroll,
 * photos are revealed once. Nothing loops, nothing bounces. Transform and opacity only.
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
      {/* 1. What it is + one button. CSS keyframes, so it plays from the first paint with no script. */}
      <section ref={hero} className="wrap grid gap-8 pt-[calc(var(--header-h)+12px)] pb-12 md:min-h-[92svh] md:grid-cols-[1.1fr_1fr] md:items-center md:gap-14 md:pb-16">
        <div className="order-2 -mt-2 md:order-1 md:mt-0">
          <p className="h-fade eyebrow mb-4 flex items-center gap-2 text-grey" style={{ "--d": "250ms" } as React.CSSProperties}>
            <span className="inline-block h-2 w-2 rounded-full bg-pink" /> {shop ? "Pre-order open" : "Coming soon"} · {PRODUCT.number} Energy strips
          </p>
          <h1 className="text-[14vw] leading-[0.88] font-black tracking-[-0.045em] uppercase md:text-[5.6vw]">
            {HERO_LINES.map((l, i) => (
              <span key={l} className="h-line" style={{ "--d": `${380 + i * 110}ms` } as React.CSSProperties}>
                <span>{l}</span>
              </span>
            ))}
          </h1>
          <p className="h-fade mt-4 max-w-[34ch] text-[17px] leading-snug font-medium text-ink/80 md:text-[20px]" style={{ "--d": "820ms" } as React.CSSProperties}>
            A thin mint strip that dissolves on your tongue. 40 mg caffeine, 40 mg L-theanine. No water.
          </p>
          <div className="h-fade mt-6 flex flex-col gap-3 sm:flex-row sm:items-center md:mt-8" style={{ "--d": "960ms" } as React.CSSProperties}>
            <a href="#buy" className="btn btn-pink min-h-[58px] px-9 text-[14px]" onClick={() => track("hero_cta_click", { cta: shop ? "preorder" : "early_access", page: "home" })}>
              {cta}
            </a>
            <span className="text-[14px] font-semibold text-grey">30 strips per box · Mint · No sugar</span>
          </div>
        </div>
        <div className="relative order-1 h-[38svh] overflow-hidden rounded-[24px] bg-bone md:order-2 md:aspect-[4/5] md:h-auto md:rounded-[28px]">
          <Image src={strip} alt="A hand with a pink nail holds the small white Still ON. strip." fill priority fetchPriority="high" sizes="(max-width: 768px) 100vw, 45vw" className="h-settle object-cover" />
          <div aria-hidden="true" className="h-curtain absolute inset-0 bg-white" />
        </div>
      </section>

      {/* 2. Three reasons */}
      <section className="wrap border-t border-ink/10 py-14 md:py-20">
        <ul className="grid gap-8 md:grid-cols-3 md:gap-10" data-testid="reasons">
          {REASONS.map((p, i) => (
            <Reveal as="li" key={p.t} delay={i * 110}>
              <span className="rv-bar mb-4 block h-1 w-10 bg-pink" />
              <h2 className="text-[22px] leading-tight font-black uppercase">{p.t}</h2>
              <p className="mt-2 max-w-[32ch] text-[16px] text-grey">{p.l}</p>
            </Reveal>
          ))}
        </ul>
      </section>

      {/* 3. How it works */}
      <section className="wrap bg-ivory py-14 md:py-20">
        <div className="grid items-center gap-10 md:grid-cols-[1fr_1.2fr]">
          <Reveal className="relative mx-auto aspect-[464/602] w-[62%] max-w-[300px] md:w-full">
            <Image src={open} alt="A Still ON. sachet peeled open, the strip lifting out." fill sizes="(max-width: 768px) 60vw, 300px" className="object-contain" />
          </Reveal>
          <ol className="grid gap-6">
            {STEPS.map(([t, l], i) => (
              <Reveal as="li" key={t} delay={120 + i * 120} className="flex items-baseline gap-5 border-b border-ink/10 pb-6 last:border-0">
                <span className="text-[44px] leading-none font-black text-pink tabular-nums">{i + 1}</span>
                <span>
                  <span className="block text-[26px] leading-none font-black uppercase">{t}</span>
                  <span className="mt-2 block text-[16px] text-grey">{l}</span>
                </span>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* 4. When: the box opens on the line, then three photos */}
      <section className="wrap py-14 md:py-20">
        <Drawer />
        <ul data-row className="-mx-4 mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:mt-6 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible md:px-0">
          {MOMENTS.map((m, i) => (
            <li key={m.l} className="ph w-[72%] flex-none snap-start md:w-auto">
              <Reveal variant="rv-photo" delay={i * 140} className="aspect-[4/5] rounded-[22px] bg-bone">
                <Image src={m.src} alt={m.alt} fill sizes="(max-width: 768px) 72vw, 30vw" className="object-cover" />
              </Reveal>
              <p className="ph-cap mt-3 text-[18px] font-black uppercase">{m.l}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* 5. Buy */}
      <section id="buy" ref={buy} className="wrap scroll-mt-[calc(var(--header-h)+12px)] border-t border-ink/10 py-16 md:py-24">
        <Reveal>
          <BuyBlock source="home" />
        </Reveal>
        <p className="mx-auto mt-8 max-w-[980px] text-[14px] text-grey">
          Want the details first?{" "}
          <Link href="/products/energy-strips" className="link-u font-bold text-ink">
            See the product page
          </Link>
        </p>
      </section>

      {/* 6. Answers */}
      <Reveal>
        <ShortFaq />
      </Reveal>

      {/* 7. Closer */}
      <section data-nav-tone="dark" className="bg-pink text-white">
        <Reveal variant="lines" className="wrap flex flex-col items-start gap-6 py-16 md:flex-row md:items-end md:justify-between md:py-20">
          <p className="text-[14vw] leading-[0.88] font-black tracking-[-0.045em] uppercase italic md:text-[6vw]">
            <Line>Still ON?</Line>
          </p>
          <a href="#buy" className="btn btn-ivory min-h-[58px] px-9" onClick={() => track("hero_cta_click", { cta: "closer", page: "home" })}>
            {shop ? "Pre-order now" : "Get early access"}
          </a>
        </Reveal>
      </section>

      <StickyBuyBar on={sticky} label={cta} />
    </div>
  );
}
