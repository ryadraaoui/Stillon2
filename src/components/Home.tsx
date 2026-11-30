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
import hero from "@/assets/campaign-tongue.webp";
import cyclist from "@/assets/bw-cyclist.webp";
import boxer from "@/assets/bw-boxer.webp";
import runner from "@/assets/bw-runner.webp";
import closing from "@/assets/bw-closing.webp";
import box3q from "@/assets/product/box-3q.webp";
import sleeve from "@/assets/product/drawer-sleeve.webp";
import tray from "@/assets/product/drawer-tray.webp";

gsap.registerPlugin(ScrollTrigger);

const DIFFERENCE = [
  { t: "No water.", l: "One strip on the tongue. It dissolves." },
  { t: "40 mg caffeine.", l: "Plus 40 mg L-theanine. Less caffeine than a typical coffee." },
  { t: "Pocket-sized.", l: "Each strip sealed in a sachet smaller than a card." },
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
          ? { trigger: q("[data-stage]")[0], start: "center center", end: "+=70%", pin: el, scrub: 0.6, anticipatePin: 1, invalidateOnRefresh: true }
          : { trigger: q("[data-stage]")[0], start: "top 70%", end: "bottom 55%", scrub: 0.6, invalidateOnRefresh: true },
      });
      tl.to(q("[data-tray]"), { xPercent: 0, duration: 1 }, 0)
        .to(q("[data-box]"), { xPercent: 0, duration: 1 }, 0)
        .to(q("[data-dr-cap]"), { autoAlpha: 1, y: 0, duration: 0.35, ease: "power2.out" }, 0.75);
    });
    return () => mm.revert();
  }, []);

  return (
    <section ref={root} data-nav-tone="dark" className="relative overflow-hidden bg-ink text-ivory" aria-labelledby="drawer-h">
      <div className="wrap flex min-h-[86svh] flex-col items-center justify-center gap-10 py-20 md:min-h-[100svh] md:gap-14">
        <div className="text-center">
          <p className="eyebrow text-ivory/60">{PRODUCT.number} · The box</p>
          <h2 id="drawer-h" className="mt-3 text-[9vw] leading-[0.9] font-black tracking-[-0.04em] uppercase md:text-[3.2vw]">
            Slide it open.
          </h2>
        </div>
        {/* sleeve + drawer, sized from the render: drawer = 72.9% of the sleeve's width */}
        <div data-stage className="relative w-[min(78vw,560px)] md:w-[min(44vw,600px)]">
          <div data-box className="relative grid grid-cols-[1fr_0.729fr] drop-shadow-[0_40px_50px_rgba(0,0,0,0.45)]">
            <div className="relative z-0 overflow-hidden">
              <div data-tray className="relative mt-[2.7%] aspect-[446/710] w-full">
                <Image src={tray} alt="" fill sizes="(max-width: 768px) 33vw, 20vw" className="object-cover" />
                <p className="sr-only">Printed inside the drawer: The day isn’t done.</p>
              </div>
            </div>
            <div className="relative z-10 col-start-1 row-start-1 aspect-[612/732] w-full">
              <Image src={sleeve} alt="The Still ON. N°01 box: ivory sleeve, F— the ordinary." fill sizes="(max-width: 768px) 46vw, 26vw" className="object-cover" />
            </div>
          </div>
        </div>
        <p data-dr-cap className="max-w-[34ch] text-center text-[15px] text-ivory/70">
          Ivory sleeve. Pink drawer. 30 strips, each in its own sachet.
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
      {/* 1. Hero. The photograph is painted at once; the type arrives in three beats (CSS keyframes, no script needed). */}
      <section ref={heroRef} className="relative isolate overflow-hidden md:min-h-[100svh]">
        <div className="relative h-[64svh] min-h-[420px] md:absolute md:inset-y-0 md:right-0 md:h-auto md:w-[57%]">
          <Image src={hero} alt="Close portrait: a woman looks into the camera, a Still ON. strip on her tongue, one nail painted hot pink." fill priority fetchPriority="high" sizes="(max-width: 768px) 100vw, 57vw" className="h-settle object-cover object-[50%_30%]" />
          <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[38%] bg-gradient-to-t from-ivory via-ivory/70 to-transparent md:inset-y-0 md:right-auto md:left-0 md:h-full md:w-[22%] md:bg-gradient-to-r md:via-ivory/40" />
        </div>

        <div className="wrap relative z-10 -mt-[26vw] pb-14 md:mt-0 md:flex md:min-h-[100svh] md:flex-col md:justify-end md:pt-[var(--header-h)] md:pb-[9svh]">
          <p className="h-fade eyebrow mb-4 flex items-center gap-2" style={{ "--d": "60ms" } as React.CSSProperties}>
            <span className="inline-block h-2 w-2 rounded-full bg-pink" /> {PRODUCT.number} Energy strips · Mint
          </p>
          <h1 className="text-[16.5vw] leading-[0.84] font-black tracking-[-0.055em] uppercase md:text-[8.6vw]">
            {HERO_LINES.map((l, i) => (
              <span key={l} className="h-line" style={{ "--d": `${100 + i * 120}ms` } as React.CSSProperties}>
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
          <p className="h-fade mt-5 max-w-[30ch] text-[17px] leading-snug font-semibold md:text-[19px]" style={{ "--d": "560ms" } as React.CSSProperties}>
            40 mg caffeine. 40 mg L-theanine. No water required.
          </p>
          <div className="h-fade mt-6 flex flex-wrap items-center gap-x-6 gap-y-3" style={{ "--d": "720ms" } as React.CSSProperties}>
            <a href="#buy" className="btn btn-pink min-h-[56px] px-9 text-[14px]" onClick={() => track("hero_cta_click", { cta: state, page: "home" })}>
              {cta}
            </a>
            <Link href="/products/energy-strips" className="link-u py-2 text-[13px] font-extrabold tracking-[0.08em] uppercase" onClick={() => track("product_discovery", { from: "hero" })}>
              Discover N°01
            </Link>
          </div>
        </div>

        {/* the product, overlapping the photograph */}
        <div className="h-fade pointer-events-none absolute top-[calc(64svh-66vw)] right-[5vw] z-20 w-[22vw] max-w-[130px] md:top-auto md:right-auto md:bottom-[7svh] md:left-[44.5%] md:w-[10.5vw] md:max-w-[190px]" style={{ "--d": "420ms" } as React.CSSProperties}>
          <div className="relative aspect-[715/1013]">
            <Image src={box3q} alt="The Still ON. N°01 box." fill sizes="(max-width: 768px) 24vw, 11vw" className="object-contain drop-shadow-[0_24px_30px_rgba(17,17,17,0.35)]" />
          </div>
        </div>
      </section>

      {/* 2. The difference: three lines, hairlines, nothing else */}
      <section className="wrap border-t border-ink/12 py-14 md:py-20">
        <ul className="mx-auto grid max-w-[1180px] md:grid-cols-3" data-testid="reasons">
          {DIFFERENCE.map((p, i) => (
            <Reveal as="li" key={p.t} delay={i * 90} className="border-b border-ink/12 py-6 first:pt-0 md:border-b-0 md:border-l md:px-8 md:py-2 md:first:border-l-0 md:first:pl-0">
              <span className="text-[12px] font-bold text-pinkdeep tabular-nums">0{i + 1}</span>
              <h2 className="mt-2 text-[30px] leading-[0.95] font-black tracking-[-0.035em] uppercase md:text-[2.5vw]">{p.t}</h2>
              <p className="mt-2 max-w-[30ch] text-[15px] text-grey">{p.l}</p>
            </Reveal>
          ))}
        </ul>
      </section>

      {/* 3. Signature moment: the box opens */}
      <DrawerReveal />

      {/* 4. Editorial: three crops, three sizes, three lines */}
      <section className="wrap py-16 md:py-28" aria-label="Campaign">
        <div className="mx-auto grid max-w-[1280px] grid-cols-12 gap-x-4 gap-y-10 md:gap-x-8">
          <figure className="ph col-span-12 md:col-span-7">
            <Reveal variant="rv-photo" className="aspect-[4/5] bg-bone md:aspect-[5/6]">
              <Image src={cyclist} alt="Black-and-white portrait of a road cyclist in helmet and dark glasses, sweat on her skin." fill sizes="(max-width: 768px) 92vw, 55vw" className="object-cover" />
            </Reveal>
            <figcaption className="ph-cap mt-3 flex gap-3 text-[15px] font-black uppercase">
              <span className="text-pinkdeep">01</span> Early start.
            </figcaption>
          </figure>
          <div className="col-span-12 grid grid-cols-12 gap-x-4 gap-y-10 md:col-span-4 md:col-start-9 md:flex md:flex-col md:gap-16 md:pt-[14vw]">
            <figure className="ph col-span-9 col-start-4 md:w-full">
              <Reveal variant="rv-photo" delay={80} className="aspect-[3/4] bg-bone">
                <Image src={boxer} alt="Black-and-white: a boxer between rounds, hands wrapped, holding a white strip." fill sizes="(max-width: 768px) 70vw, 30vw" className="object-cover" />
              </Reveal>
              <figcaption className="ph-cap mt-3 flex gap-3 text-[15px] font-black uppercase">
                <span className="text-pinkdeep">02</span> One more round.
              </figcaption>
            </figure>
            <figure className="ph col-span-10 md:w-[82%]">
              <Reveal variant="rv-photo" delay={80} className="aspect-[4/3] bg-bone">
                <Image src={runner} alt="Black-and-white: a runner mid-stride in a bright studio." fill sizes="(max-width: 768px) 80vw, 26vw" className="object-cover object-[50%_35%]" />
              </Reveal>
              <figcaption className="ph-cap mt-3 flex gap-3 text-[15px] font-black uppercase">
                <span className="text-pinkdeep">03</span> Still going.
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* 5. Shop N°01 */}
      <section id="buy" ref={buy} className="wrap scroll-mt-[calc(var(--header-h)+12px)] border-t border-ink/12 bg-white py-16 md:py-24">
        <Reveal>
          <BuyBlock source="home" />
        </Reveal>
      </section>

      {/* 6. Questions */}
      <ShortFaq />

      {/* 7. Closer: one photograph, one line, one button */}
      <section data-nav-tone="dark" className="grid bg-pink text-white md:grid-cols-[0.8fr_1.2fr]">
        <div className="relative h-[46svh] md:h-auto md:min-h-[78svh]">
          <Image src={closing} alt="Black-and-white close portrait, wet hair, direct gaze." fill sizes="(max-width: 768px) 100vw, 40vw" className="object-cover object-[50%_25%]" />
        </div>
        <Reveal variant="lines" className="wrap flex flex-col items-start justify-end gap-8 py-14 md:py-20">
          <p className="text-[19vw] leading-[0.84] font-black tracking-[-0.055em] uppercase italic md:text-[8vw]">
            <Line>Not done</Line>
            <Line delay={90}>yet.</Line>
          </p>
          <a href="#buy" className="btn btn-ivory min-h-[56px] px-9" onClick={() => track("hero_cta_click", { cta: "closer", page: "home" })}>
            {cta}
          </a>
        </Reveal>
      </section>

      <StickyBuyBar on={sticky} label={cta} />
    </div>
  );
}
