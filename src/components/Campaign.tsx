"use client";
import { useLayoutEffect, useRef } from "react";
import Image, { type StaticImageData } from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { track } from "@/lib/track";
import { Logo } from "./Brand";
import cyclist from "@/assets/bw-cyclist.webp";
import boxer from "@/assets/bw-boxer.webp";
import runner from "@/assets/bw-runner.webp";
import shades from "@/assets/bw-shades.webp";
import sachet from "@/assets/product/sachet.webp";

gsap.registerPlugin(ScrollTrigger);
const H = "h-[58svh] md:h-[74svh]";

function Photo({ src, alt, n, label }: { src: StaticImageData; alt: string; n: string; label: string }) {
  return (
    <figure className={`relative ${H} overflow-hidden bg-bone`} style={{ aspectRatio: `${src.width} / ${src.height}` }}>
      {/* wider than its frame so it can drift while the reel moves */}
      <div data-drift className="absolute inset-y-0 -left-[9%] w-[118%]">
        <Image src={src} alt={alt} fill sizes="(max-width: 768px) 80vw, 40vw" className="object-cover" />
      </div>
      <figcaption className="absolute bottom-4 left-4 flex items-center gap-2 bg-ivory px-3 py-2 text-[12px] font-black tracking-[0.04em] uppercase">
        <span className="text-pinkdeep">{n}</span> {label}
      </figcaption>
    </figure>
  );
}

/**
 * The lifestyle moment, recovered from the original site: the campaign as a horizontal reel.
 * Desktop: the section pins and vertical scroll moves the reel; photos drift inside their frames.
 * Phones, tablets and reduced motion: a native swipeable row that snaps. Nothing traps the scroll.
 */
export function CampaignReel({ cta }: { cta: string }) {
  const root = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = root.current!;
    const mm = gsap.matchMedia();
    mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
      const track$ = el.querySelector<HTMLElement>("[data-track]")!;
      track$.classList.add("is-pinned");
      const dist = () => track$.scrollWidth - window.innerWidth;
      const reel = gsap.to(track$, {
        x: () => -dist(),
        ease: "none",
        scrollTrigger: { trigger: el, start: "top top", end: () => `+=${dist() * 0.85}`, pin: true, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1 },
      });
      el.querySelectorAll<HTMLElement>("[data-drift]").forEach((d) => {
        gsap.fromTo(d, { xPercent: -5 }, { xPercent: 5, ease: "none", scrollTrigger: { trigger: d.parentElement, containerAnimation: reel, start: "left right", end: "right left", scrub: true } });
      });
      gsap.to(el.querySelector("[data-reel-bar]"), { scaleX: 1, ease: "none", scrollTrigger: { trigger: el, start: "top top", end: () => `+=${dist() * 0.85}`, scrub: true } });
      return () => {
        track$.classList.remove("is-pinned");
        gsap.set(track$, { clearProps: "transform" });
      };
    }, el);
    return () => mm.revert();
  }, []);

  return (
    <section ref={root} aria-label="Campaign: not made to stop" className="relative overflow-hidden bg-ivory py-16 md:py-20 lg:flex lg:h-[100svh] lg:flex-col lg:justify-center lg:py-0 lg:pt-[var(--header-h)]">
      <div data-track className="hscroll scroll-px-[var(--gutter)] items-stretch gap-3 px-[var(--gutter)] md:gap-5" tabIndex={0} role="group" aria-label="Campaign photographs. Swipe or scroll sideways.">
        <div className={`flex ${H} w-[76vw] flex-col justify-between md:w-[46vw]`}>
          <p className="eyebrow text-grey">Campaign 01</p>
          <h2 className="display display-italic text-[14vw] whitespace-nowrap md:text-[9.4vw]">
            Not made
            <br />
            to stop<span className="text-pink">.</span>
          </h2>
          <p className="eyebrow flex items-center gap-3 text-grey">
            <span className="lg:hidden">Swipe</span>
            <span className="max-lg:hidden">Keep scrolling</span>
            <span className="inline-block h-px w-16 bg-ink" />
          </p>
        </div>

        <Photo n="01" label="Early start" src={cyclist} alt="Black-and-white, direct flash: a cyclist in a silver helmet and dark wraparound glasses stares into the lens, jersey soaked." />

        <div className={`flex ${H} aspect-[4/5] flex-col justify-between bg-white p-6 md:p-9`}>
          <p className="display text-[10vw] md:text-[4.4vw]">
            Small strip.
            <br />
            <span className="display-italic">Big attitude</span>
            <span className="text-pink">.</span>
          </p>
          <div className="relative mx-auto aspect-[615/1129] w-[34%] rotate-[8deg]">
            <Image src={sachet} alt="One Still ON. sachet: peel to open, one strip inside." fill sizes="(max-width: 768px) 30vw, 10vw" className="object-contain drop-shadow-[14px_22px_16px_rgba(0,0,0,0.18)]" />
          </div>
          <Logo decorative className="h-6 w-auto self-start" />
        </div>

        <Photo n="02" label="One more round" src={boxer} alt="Black-and-white, direct flash: a boxer sits forward between rounds, hands wrapped, one pink band at the wrist, a white strip held between two fingers." />

        <div className={`flex ${H} aspect-[4/5] flex-col justify-end overflow-hidden bg-pink p-6 text-white md:p-9`}>
          <p className="display display-italic text-[13vw] leading-[0.82] md:text-[5.6vw]">
            The day
            <br />
            isn’t
            <br />
            done.
          </p>
          <p className="eyebrow mt-5 text-white/80">Printed inside every drawer</p>
        </div>

        <Photo n="03" label="Still going" src={runner} alt="Black-and-white, direct flash: a sprinter runs straight at the camera, both feet off the ground, a blank pink bib on her top." />

        <Photo n="04" label="On the tongue" src={shades} alt="Black-and-white, direct flash: a woman in sport sunglasses places a strip on her tongue." />

        <div className={`flex ${H} w-[78vw] flex-col justify-center gap-7 md:w-[30vw] md:pl-6`}>
          <p className="max-w-[16ch] text-2xl leading-tight font-black md:text-4xl">Goes where you go. Fits in a pocket.</p>
          <a href="#buy" className="btn btn-pink self-start" onClick={() => track("hero_cta_click", { cta: "campaign", page: "home" })}>
            {cta}
          </a>
        </div>
      </div>
      <div aria-hidden="true" className="wrap mt-8 hidden lg:block">
        <div className="h-[2px] bg-ink/10">
          <div data-reel-bar className="h-full origin-left scale-x-0 bg-ink" />
        </div>
      </div>
    </section>
  );
}
