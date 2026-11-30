/** Single source of truth for product facts. Every value here comes from the founder's reference pack. */
export const SITE = {
  name: "Still ON.",
  tagline: "Dissolvable caffeine strips",
  city: "Montréal",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.stillonn.com",
  // Optional. Footer links for these appear only when the value is set, so nothing dead or invented ships.
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "",
  instagram: process.env.NEXT_PUBLIC_INSTAGRAM_URL ?? "",
};

export const EARLY_ACCESS = "/#buy";
export const CTA = "Get early access";

export const PRODUCT = {
  slug: "energy-strips",
  number: "N°01",
  nameFr: "Energy strips",
  nameEn: "Energy strips",
  flavourFr: "Mint",
  flavourEn: "Mint",
  count: 30,
  box: { w: 64, d: 20.5, h: 90 }, // mm, new Pack 5 (manufacturer, Nov 2026)
  sachet: { w: 50, h: 70 }, // mm
  // Strip dimensions are deliberately not published: the brief (3 × 3.5 cm) and the reference pack (~22 × 32 mm)
  // disagree. Add them here once the manufacturer file confirms one.
};

/** As on the final back label (brand/PRODUCT_AND_CLAIMS.md, confirmed). The two leads first. */
export const FORMULA = [
  { amount: "40", unit: "mg", fr: "Caffeine", en: "Caffeine", note: "40 mg in every strip. Less than a typical cup of coffee, and printed on every sachet." },
  { amount: "40", unit: "mg", fr: "L-theanine", en: "L-theanine", note: "An amino acid found naturally in tea leaves. 40 mg in every strip." },
  { amount: "2.4", unit: "mcg", fr: "Vitamin B12", en: "Vitamin B12", note: "100% of the daily value, as methylcobalamin." },
] as const;

/** Label text, word for word (box back, confirmed). Shown wherever safety is mentioned. */
export const WARNING = "Contains caffeine. Not recommended for children, pregnant or nursing women, or individuals sensitive to caffeine. Do not exceed 2 strips in 24 hours (80 mg caffeine). Keep out of reach of children. If you are taking medication, consult a healthcare professional.";
export const DIRECTIONS = ["Peel the sachet open.", "Place one strip on your tongue.", "Let it dissolve. No water needed."] as const;
export const INGREDIENTS_OTHER = "Pullulan, mint flavor, sucralose.";
/** One line used by the shop blocks, built from the facts above. */
export const SPEC_LINE = `${FORMULA[0].amount} ${FORMULA[0].unit} caffeine · ${FORMULA[1].amount} ${FORMULA[1].unit} L-theanine · 0 g sugar · ${PRODUCT.flavourEn}`;
/** Quantity, shown on its own line next to the spec line. */
export const QTY_LINE = `${PRODUCT.count} strips / box`;

export const NAV = [
  { href: "/products/energy-strips", label: "Shop" },
  { href: "/story", label: "Our story" },
  { href: "/faq", label: "FAQ" },
] as const;

export const FAQ = [
  { q: "What is Still ON.?", a: "Caffeine, without the can. A thin white strip that dissolves on your tongue, with 40 mg of caffeine and 40 mg of L-theanine, sealed in its own sachet." },
  { q: "Why a strip instead of coffee or an energy drink?", a: "Because sometimes you want the caffeine and not the drink. A strip needs no cup, no can and no mixing, it fits in a pocket, and the amount is printed on every sachet. Coffee and energy drinks are still coffee and energy drinks; this is a different format, not a verdict on them." },
  { q: "Do I need water?", a: "No. The directions are to place one strip on your tongue and let it dissolve." },
  { q: "How do I take it?", a: "Peel the sachet open. Place the strip on your tongue. Let it dissolve." },
  { q: "What is in one strip?", a: "Caffeine 40 mg, L-theanine 40 mg and vitamin B12 2.4 mcg. No sugar. The amounts are printed on the back of every sachet." },
  { q: "What does it taste like?", a: "Mint. One flavour, N°01." },
  { q: "How big is the sachet?", a: "5 × 7 cm, smaller than a credit card." },
  { q: "What comes in a box?", a: "30 strips, each sealed in its own sachet, in a 64 × 90 × 20.5 mm box." },
  { q: "Can I buy it now?", a: "Not yet. Still ON. is in prelaunch. Get early access and we will email you when it is available, with the price." },
  { q: "How much caffeine is that?", a: "40 mg per strip, less than a typical cup of coffee. Do not exceed 2 strips in 24 hours (80 mg). Not recommended for children, people who are pregnant or nursing, or those sensitive to caffeine." },
] as const;
