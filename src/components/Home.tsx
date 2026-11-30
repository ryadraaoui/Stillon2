"use client";
import { useEffect, useLayoutEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { PRODUCT } from "@/lib/site";
import { track } from "@/lib/track";
import { captureAttribution } from "@/lib/attribution";
import { BuyBlock, HERO_LABEL, ShortFaq, StickyBuyBar, useShop, useStickyBar } from "./Preorder";
import { Reveal, Line } from "./Reveal";
import { CampaignReel } from "./Campaign";
import hero from "@/assets/bw-hero.webp";
import closing from "@/assets/bw-closing.webp";
import box3q from "@/assets/product/box-3q.webp";
import stripHand from "@/assets/bw-strip-hand.webp";
import sleeve from "@/assets/product/drawer-sleeve.webp";
import tray from "@/assets/product/drawer-tray.webp";

gsap.registerPlugin(ScrollTrigger);

/** Angle 01, the practical argument: why the format beats carrying a drink. */
const DIFFERENCE = [
  { t: "No water.", l: "On the tongue, it dissolves. On the train, the flight, the gym floor." },
  { t: "No sugar.", l: "0 g sugar per strip. Mint." },
  { t: "40 mg caffeine.", l: "Plus 40 mg L-theanine. Printed on every sachet." },
  { t: "Pocket-sized.", l: "Each strip sealed in its own sachet, smaller than a card." },
];
/** Angle 02, personal relevance: moments people recognise. No promises about what the strip does to them. */
const MOMENTS = [
  { at: "3:00 PM", t: "The meeting after the meeting." },
  { at: "4:30 PM", t: "Library, hour four." },
  { at: "6:15 PM", t: "Shift two starts now." },
  { at: "7:00 PM", t: "Practice, straight from work." },
];
const HERO_LINES = ["Caffeine,", "without", "the can."];

/**
 * The N°01 box opening, built from the founder's real render (front view): the ivory sleeve and the pink drawer are two
 * crops of the same photograph, so scale, perspective and artwork stay exact. Scrolling slides the drawer out of the
 * sleeve to reveal the line printed inside it. Transform only. Pinned briefly on desktop; a plain scrub on phones.
 * Reduced motion (or no script): it is simply shown open.
 */
function DrawerReveal() {
  const root = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = root.current!;
    const mm = gsap.matchMedia();
    mm.add({ wide: "(min-width: 768px) and (prefers-reduced-motion: no-preference)", narrow: "(max-width: 767px) and (prefers-reduced-motion: no-preference)" }, (ctx) => {
      const q = gsap.utils.selector(el);
      const wide = ctx.conditions?.wide;
      gsap.set(q("[data-tray]"), { xPercent: -100 });
      gsap.set(q("[data-box]"), { xPercent: 21 }); // closed, the sleeve sits centred
      gsap.set(q("[data-dr-cap]"), { autoAlpha: 0, y: 16 });
      const tl = gsap.timeline({
        defaults: { ease: "power2.inOut" },
        scrollTrigger: wide
          ? { trigger: el, start: "top top", end: "+=55%", pin: true, scrub: 0.6, anticipatePin: 1, invalidateOnRefresh: true }
          : { trigger: q("[data-stage]")[0], start: "top 75%", end: "bottom 60%", scrub: 0.6, invalidateOnRefresh: true },
      });
      tl.to(q("[data-tray]"), { xPercent: 0, duration: 1 }, 0)
        .to(q("[data-box]"), { xPercent: 0, duration: 1 }, 0)
        .to(q("[data-dr-cap]"), { autoAlpha: 1, y: 0, duration: 0.35, ease: "power2.out" }, 0.75);
    });
    return () => mm.revert();
  }, []);

  return (
    <section ref={root} data-nav-tone="dark" className="relative overflow-hidden bg-ink text-ivory" aria-labelledby="drawer-h">
      <div className="wrap flex flex-col items-center justify-center gap-7 py-16 md:h-[100svh] md:gap-8 md:py-0 md:pt-[var(--header-h)]">
        <div className="text-center">
          <p className="eyebrow text-ivory/60">{PRODUCT.number} · The box</p>
          <h2 id="drawer-h" className="display display-italic mt-3 text-[12vw] md:text-[4.2vw]">
            40 mg. No guesswork<span className="text-pink">.</span>
          </h2>
        </div>
        {/* sleeve + drawer, sized from the render: drawer = 72.9% of the sleeve's width */}
        <div data-stage className="relative w-[min(94vw,620px)] md:w-[min(58vw,calc(110svh_-_200px))]">
          <div data-box className="relative grid grid-cols-[1fr_0.729fr] drop-shadow-[0_40px_50px_rgba(0,0,0,0.45)]">
            <div className="relative z-0 overflow-hidden">
              <div data-tray className="relative mt-[2.7%] aspect-[446/710] w-full">
                <Image src={tray} alt="" fill sizes="(max-width: 768px) 40vw, 26vw" className="object-cover" />
                <p className="sr-only">Printed inside the drawer: The day isn’t done.</p>
              </div>
            </div>
            <div className="relative z-10 col-start-1 row-start-1 aspect-[612/732] w-full">
              <Image src={sleeve} alt="The Still ON. N°01 box: ivory sleeve, F— the ordinary." fill sizes="(max-width: 768px) 56vw, 34vw" className="object-cover" />
            </div>
          </div>
        </div>
        <p data-dr-cap className="max-w-[46ch] text-center text-[15px] text-ivory/75">
          40 mg caffeine · 40 mg L-theanine · 2.4 mcg vitamin B12 · 0 g sugar, printed on every sachet. 30 strips per box.
        </p>
      </div>
    </section>
  );
}

/**
 * Homepage: desire first, then one clear way to buy.
 * Hero → the difference → the box opening → editorial → shop N°01 → questions → closer.
 * Motion: the hero writes itself in once (CSS, from first paint), the box opens on scroll, photos are revealed once.
 * Nothing loops or bounces; transform and opacity only.
 */
export function Home() {
  const { state } = useShop();
  const heroRef = useRef<HTMLElement>(null);
  const buy = useRef<HTMLElement>(null);
  const sticky = useStickyBar([heroRef, buy]);
  const cta = HERO_LABEL[state];

  useEffect(() => {
    captureAttribution();
  }, []);

  return (
    <div className="bg-ivory text-ink">
      {/* 1. Hero. Black-and-white campaign portrait, the line set big and italic, the product beside it, one button. */}
      <section ref={heroRef} className="relative isolate flex min-h-[100svh] flex-col justify-end overflow-hidden bg-[#fcfcfc] pt-[var(--header-h)]">
        <div className="absolute inset-x-0 top-0 h-[58svh] overflow-hidden md:inset-y-0 md:right-0 md:left-auto md:h-full md:w-[58%]">
          <Image src={hero} alt="Black-and-white close portrait, direct flash: a woman looks into the camera with a Still ON. strip dissolving on her tongue. One fingernail is hot pink." fill priority fetchPriority="high" sizes="(max-width: 768px) 100vw, 58vw" className="h-settle object-cover object-[50%_34%] md:object-[42%_30%]" />
          <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#fcfcfc] to-transparent md:inset-y-0 md:right-auto md:left-0 md:h-full md:w-1/4 md:bg-gradient-to-r" />
        </div>

        {/* the product: the real box, beside the face */}
        <div className="h-fade pointer-events-none absolute top-[calc(var(--header-h)+7svh)] right-[5vw] z-20 w-[21vw] max-w-[120px] md:top-[21svh] md:right-auto md:left-[46%] md:w-[9.5vw] md:max-w-[170px]" style={{ "--d": "520ms" } as React.CSSProperties}>
          <div className="relative aspect-[715/1013] rotate-[-7deg]">
            <Image src={box3q} alt="The Still ON. N°01 box." fill sizes="(max-width: 768px) 22vw, 10vw" className="object-contain drop-shadow-[0_24px_30px_rgba(17,17,17,0.35)]" />
          </div>
        </div>

        <div className="wrap relative z-10 pb-9 md:pb-12">
          <p className="h-fade eyebrow mb-4 flex items-center gap-2" style={{ "--d": "60ms" } as React.CSSProperties}>
            <span className="inline-block h-2 w-2 rounded-full bg-pink" /> {PRODUCT.number} Energy strips · Mint
          </p>
          <h1 className="display display-italic text-[16.5vw] md:text-[9.6vw]">
            {HERO_LINES.map((l, i) => (
              <span key={l} className="h-line pr-[0.1em]" style={{ "--d": `${120 + i * 110}ms` } as React.CSSProperties}>
                <span>
                  {l === "the can." ? (
                    <>
                      the can<span className="text-pink">.</span>
                    </>
                  ) : (
                    l
                  )}
                </span>
              </span>
            ))}
          </h1>
          <div className="mt-5 flex flex-col gap-5 md:mt-6 md:flex-row md:items-center md:gap-12">
            <p className="h-fade max-w-[30ch] text-[17px] leading-snug font-semibold md:text-[18px]" style={{ "--d": "560ms" } as React.CSSProperties}>
              40 mg caffeine + 40 mg L-theanine.
              <br />
              No water required.
            </p>
            <div className="h-fade flex flex-wrap items-center gap-x-6 gap-y-3" style={{ "--d": "700ms" } as React.CSSProperties}>
              <a href="#buy" className="btn btn-pink min-h-[56px] px-9 text-[14px]" onClick={() => track("hero_cta_click", { cta: state, page: "home" })}>
                {cta}
              </a>
              <Link href="/products/energy-strips" className="link-u py-2 text-[13px] font-extrabold tracking-[0.08em] uppercase" onClick={() => track("product_discovery", { from: "hero" })}>
                Discover N°01
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. The day isn't done: the moments, one photograph */}
      <section className="wrap py-16 md:py-28" aria-labelledby="day-h">
        <div className="grid gap-10 md:grid-cols-[1.1fr_0.9fr] md:gap-16">
          <div className="flex flex-col justify-between gap-10">
            <div>
              <p className="eyebrow text-grey">Sound familiar?</p>
              <h2 id="day-h" className="display display-italic mt-4 text-[17vw] md:text-[7.4vw]">
                The day
                <br />
                isn’t done<span className="text-pink">.</span>
              </h2>
            </div>
            <ul className="border-t border-ink/15" data-testid="moments">
              {MOMENTS.map((m, i) => (
                <Reveal as="li" key={m.at} delay={i * 80} className="flex items-baseline gap-5 border-b border-ink/15 py-4 md:gap-8 md:py-5">
                  <span className="w-[74px] flex-none text-[13px] font-bold text-pinkdeep tabular-nums md:w-[90px] md:text-[14px]">{m.at}</span>
                  <span className="text-[19px] leading-tight font-black uppercase md:text-[24px]">{m.t}</span>
                </Reveal>
              ))}
            </ul>
            <p className="max-w-[36ch] text-[16px] font-semibold">More day than coffee break. One strip, already in your pocket.</p>
          </div>
          <Reveal variant="rv-photo" className="relative aspect-[4/5] bg-bone md:aspect-auto md:min-h-[78svh]">
            <Image src={stripHand} alt="Black-and-white: a woman in a black tank top holds one white Still ON. strip between two fingers, pink nail." fill sizes="(max-width: 768px) 92vw, 42vw" className="object-cover object-[50%_30%]" />
          </Reveal>
        </div>
      </section>

      {/* 3. No can. No cup. No water.: the format, in four lines of type */}
      <section className="wrap border-t border-ink/12 py-14 md:py-24" aria-labelledby="format-h">
        <h2 id="format-h" className="display display-italic text-[13vw] md:text-[6vw]">
          No can. <br className="md:hidden" />
          No cup.
          <br />
          No water<span className="text-pink">.</span>
        </h2>
        <ul className="mt-10 grid grid-cols-2 gap-x-5 md:mt-16 md:grid-cols-4" data-testid="reasons">
          {DIFFERENCE.map((p, i) => (
            <Reveal as="li" key={p.t} delay={i * 80} className="border-t border-ink/15 pt-4 pb-8 md:pr-6">
              <span className="text-[12px] font-bold text-pinkdeep tabular-nums">0{i + 1}</span>
              <h3 className="display display-italic mt-2 text-[7.4vw] md:text-[2.5vw]">{p.t}</h3>
              <p className="mt-2 max-w-[28ch] text-[14px] text-grey md:text-[15px]">{p.l}</p>
            </Reveal>
          ))}
        </ul>
      </section>

      {/* 4. 40 mg. No guesswork.: the box opens */}
      <DrawerReveal />

      {/* 5. Not done yet: the campaign reel */}
      <CampaignReel cta={cta} />

      {/* 6. Shop N°01 */}
      <section id="buy" ref={buy} className="wrap scroll-mt-[calc(var(--header-h)+12px)] border-t border-ink/12 bg-white py-16 md:py-24">
        <Reveal>
          <BuyBlock source="home" />
        </Reveal>
      </section>

      {/* 7. Questions */}
      <ShortFaq />

      {/* 8. Closer: one line, one photograph, one button */}
      <section data-nav-tone="dark" className="grid bg-pink text-white md:grid-cols-[1.15fr_0.85fr]">
        <Reveal variant="lines" className="wrap order-2 flex flex-col items-start justify-end gap-8 py-14 md:order-1 md:py-20">
          <p className="display display-italic text-[19vw] md:text-[9vw]">
            <Line>Not done</Line>
            <Line delay={90}>yet.</Line>
          </p>
          <a href="#buy" className="btn btn-ivory min-h-[56px] px-9" onClick={() => track("hero_cta_click", { cta: "closer", page: "home" })}>
            {cta}
          </a>
        </Reveal>
        <div className="relative order-1 h-[52svh] overflow-hidden md:order-2 md:h-auto md:min-h-[84svh]">
          <Image src={closing} alt="Black-and-white close portrait, wet hair, direct gaze." fill sizes="(max-width: 768px) 100vw, 42vw" className="object-cover object-[50%_25%]" />
        </div>
      </section>

      <StickyBuyBar on={sticky} label={cta} />
    </div>
  );
}
