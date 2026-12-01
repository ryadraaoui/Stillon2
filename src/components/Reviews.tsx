import { RATING, REVIEWS, REVIEWS_ARE_SAMPLE } from "@/config/reviews";

export function Stars({ value, className = "" }: { value: number; className?: string }) {
  return (
    <span className={`inline-flex gap-[2px] text-pink ${className}`} aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} viewBox="0 0 20 20" className="h-[1em] w-[1em]" aria-hidden="true">
          <path d="M10 1.5l2.6 5.5 6 .7-4.5 4.1 1.2 5.9L10 14.8l-5.3 2.9 1.2-5.9L1.4 7.7l6-.7z" fill={i <= Math.round(value) ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.3" />
        </svg>
      ))}
    </span>
  );
}

/** Stars + count next to the product title. Renders nothing until there are reviews to show. */
export function RatingRow() {
  if (!RATING) return null;
  return (
    <a href="#reviews" className="mt-3 inline-flex items-center gap-2 text-[13px] font-semibold" data-testid="rating-row">
      <Stars value={RATING} className="text-[15px]" />
      <span>{RATING.toFixed(1)}</span>
      <span className="link-u text-grey">
        {REVIEWS.length} {REVIEWS_ARE_SAMPLE ? "sample reviews" : REVIEWS.length === 1 ? "review" : "reviews"}
      </span>
    </a>
  );
}

/** Review wall under the product. Sample reviews (previews only) are labelled as such on every card. */
export function Reviews() {
  if (!REVIEWS.length || !RATING) return null;
  return (
    <section id="reviews" className="wrap scroll-mt-28 border-t border-ink/12 bg-ivory py-16 text-ink md:py-24" aria-labelledby="reviews-h" data-testid="reviews">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="eyebrow text-grey">{REVIEWS_ARE_SAMPLE ? "Sample reviews · preview only" : "Reviews"}</p>
          <h2 id="reviews-h" className="display display-italic mt-3 text-[13vw] md:text-[4.6vw]">
            In their words<span className="text-pink">.</span>
          </h2>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[44px] leading-none font-black tabular-nums">{RATING.toFixed(1)}</span>
          <span>
            <Stars value={RATING} className="text-[18px]" />
            <span className="block text-[13px] text-grey">
              {REVIEWS.length} {REVIEWS_ARE_SAMPLE ? "sample reviews" : "reviews"}
            </span>
          </span>
        </div>
      </div>
      {REVIEWS_ARE_SAMPLE && <p className="mt-4 max-w-[60ch] text-[13px] text-grey">These are placeholders to design the layout. They are not from customers and never appear on stillonn.com. Real reviews replace them after launch.</p>}
      <ul className="mt-10 grid gap-4 md:grid-cols-3">
        {REVIEWS.map((r) => (
          <li key={r.name + r.title} className="flex flex-col gap-3 bg-white p-6">
            <Stars value={r.rating} className="text-[14px]" />
            <p className="text-[17px] leading-tight font-black uppercase">{r.title}</p>
            <p className="text-[15px] text-grey">{r.body}</p>
            <p className="mt-auto pt-2 text-[12px] font-bold tracking-[0.08em] uppercase">
              {r.name}
              {r.verified ? <span className="ml-2 text-pinkdeep">Verified buyer</span> : null}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
