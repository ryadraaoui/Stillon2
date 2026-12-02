"use client";
import { useEffect, useRef, useState } from "react";

/** True while the element is well inside the viewport. Reduced motion: stays true once seen. */
function useInView<T extends Element>(threshold = 0.35) {
  const ref = useRef<T>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // reduced motion: open on first sight and stay open
    const io = new IntersectionObserver(([e]) => setOn((was) => (reduce ? was || e.isIntersecting : e.isIntersecting)), { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, on] as const;
}

/** One wavy sheet in isometric view; the three layers are this path with different fills. */
const SHEET = "M30 118 C 95 70, 150 82, 214 40 L 372 96 C 306 132, 262 118, 188 168 Z";

const LAYERS = [
  { n: "01", t: "Mint film.", d: "Melts on your tongue, no water.", fill: "url(#st-dots)", stroke: "var(--color-pink)" },
  { n: "02", t: "Same 40 mg every strip.", d: "No guessing.", fill: "#ffffff", stroke: "var(--color-pink)" },
  { n: "03", t: "Sealed one by one.", d: "Pocket-ready.", fill: "url(#st-lines)", stroke: "var(--color-ink)" },
];

/**
 * "Inside one strip." Line drawing in the brand colours. It is not a technical cutaway (the strip is one thin film):
 * the three sheets stand for what one strip gives you. Scrolling in floats them apart; out of view they settle again.
 */
export function StripLayers() {
  const [ref, open] = useInView<HTMLDivElement>();
  const gap = open ? 46 : 10;
  return (
    <section className="bg-ivory" aria-labelledby="inside-h" data-testid="pdp-inside">
      <div ref={ref} className="wrap grid items-center gap-10 py-16 md:grid-cols-[1.1fr_0.9fr] md:gap-16 md:py-24">
        <div className="relative mx-auto w-full max-w-[560px]">
          <svg viewBox="10 50 410 280" className="block w-full" role="img" aria-label="Drawing of one strip, shown as three thin sheets floating apart.">
            <defs>
              <pattern id="st-dots" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(-28)">
                <rect width="9" height="9" fill="#fff" />
                <circle cx="4.5" cy="4.5" r="1.7" fill="var(--color-pink)" />
              </pattern>
              <pattern id="st-lines" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
                <rect width="8" height="8" fill="#fff" />
                <rect width="2.4" height="8" fill="var(--color-ink)" />
              </pattern>
            </defs>
            {[...LAYERS].reverse().map((l, i) => {
              const fromTop = LAYERS.length - 1 - i; // 0 = top sheet
              const y = 70 + (fromTop - 1) * gap;
              return (
                <g key={l.n} style={{ transform: `translateY(${y}px)`, transition: "transform 1.1s cubic-bezier(0.65,0,0.35,1)" }}>
                  <path d={SHEET} fill={l.fill} stroke={l.stroke} strokeWidth="2.2" strokeLinejoin="round" opacity={fromTop === 1 ? 0.96 : 1} />
                  <g style={{ opacity: open ? 1 : 0, transition: "opacity 0.5s 0.6s" }}>
                    <circle cx="372" cy="96" r="4" fill="var(--color-ink)" />
                    <text x="384" y="100" fontSize="13" fontWeight="900" fill="var(--color-ink)" className="tabular-nums">{l.n}</text>
                  </g>
                </g>
              );
            })}
          </svg>
        </div>
        <div>
          <p className="eyebrow text-grey">Inside one strip</p>
          <h2 id="inside-h" className="display display-italic mt-3 text-[12vw] leading-[0.9] md:text-[clamp(40px,4.2vw,64px)]">
            Hour ten. One strip<span className="text-pink">.</span>
          </h2>
          <p className="mt-5 max-w-[36ch] text-[16px] leading-relaxed text-grey">Thin as paper. Smaller than a card. Gone on your tongue.</p>
          <ol className="mt-8 border-t border-ink/15">
            {LAYERS.map((l) => (
              <li key={l.n} className="flex items-baseline gap-4 border-b border-ink/15 py-4">
                <span className="text-[12px] font-black text-pinkdeep tabular-nums">{l.n}</span>
                <p className="text-[15px] md:text-[16px]">
                  <strong className="font-black uppercase">{l.t}</strong> <span className="text-grey">{l.d}</span>
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/**
 * A 3-second loop: the strip lands on the tongue, melts with a few pink sparks, "ON." pops. CSS keyframes only
 * (transform + opacity). Paused off screen; reduced motion shows one still frame with the strip in place.
 */
export function TongueLoop() {
  const [ref, on] = useInView<HTMLDivElement>(0.2);
  return (
    <div ref={ref} className={`tongue-loop ${on ? "is-on" : ""} relative aspect-[6/5] w-full overflow-hidden rounded-[14px] bg-white`}>
      <svg viewBox="0 0 240 200" className="absolute inset-0 h-full w-full" role="img" aria-label="Animation: a strip is placed on the tongue and melts away.">
        {/* lips */}
        <path d="M18 74 Q120 8 222 74 Q120 176 18 74 Z" fill="#fff" stroke="var(--color-ink)" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M44 76 Q82 52 120 64 Q158 52 196 76 Q120 112 44 76 Z" fill="var(--color-ink)" />
        {/* tongue */}
        <path d="M82 82 C84 70 156 70 158 82 L158 132 C158 178 82 178 82 132 Z" fill="#ffd6e6" stroke="var(--color-ink)" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M120 92 L120 126" stroke="var(--color-pink)" strokeWidth="2" strokeLinecap="round" opacity="0.5" />
        {/* the strip */}
        <g className="tl-strip">
          <rect x="99" y="104" width="42" height="30" rx="2" fill="#fff" stroke="var(--color-ink)" strokeWidth="1.6" />
        </g>
        {/* sparks */}
        <g className="tl-sparks" fill="var(--color-pink)">
          <path d="M120 100 l3 9 9 3 -9 3 -3 9 -3 -9 -9 -3 9 -3 Z" />
          <path d="M100 128 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2 Z" />
          <path d="M142 122 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2 Z" />
          <path d="M66 46 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2 Z" />
          <path d="M176 40 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2 Z" />
        </g>
        {/* ON. */}
        <g className="tl-on">
          <text x="230" y="190" textAnchor="end" fontSize="30" fontWeight="900" fontStyle="italic" fill="var(--color-ink)" letterSpacing="-1.5">
            ON<tspan fill="var(--color-pink)">.</tspan>
          </text>
        </g>
      </svg>
    </div>
  );
}
