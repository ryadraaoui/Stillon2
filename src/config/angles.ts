/**
 * The four ad angles. Each one has its own landing page at /go/<slug>, so every ad can point at exactly one angle
 * and Shopify orders / Klaviyo signups record which angle sold (see src/lib/attribution.ts).
 * Same product, same checkout. Only the message and the picture change.
 * Every fact here must match brand/PRODUCT_AND_CLAIMS.md (stillonnn repo). No sleep, performance or "no crash" claims.
 */
export type AngleImage = "strip" | "tennis" | "boxer" | "box";
export type Angle = {
  slug: string;
  /** the question this angle answers, for the team (not shown) */
  question: string;
  name: string;
  headline: string[];
  sub: string;
  points: { t: string; l: string }[];
  image: AngleImage;
  imageAlt: string;
  closer: string;
};

export const ANGLES: Angle[] = [
  {
    slug: "no-can",
    question: "Why switch?",
    name: "No can. No cup. No water.",
    headline: ["No can.", "No cup.", "No water."],
    sub: "Caffeine in a thin strip that dissolves on your tongue. Nothing to carry, nothing to finish.",
    points: [
      { t: "Nothing to carry", l: "A sachet smaller than a credit card. It lives in your pocket." },
      { t: "Nothing to finish", l: "One strip on the tongue. It dissolves. That’s it." },
      { t: "No sugar", l: "40 mg caffeine and 40 mg L-theanine. Mint." },
    ],
    image: "strip",
    imageAlt: "A woman holds a small white Still ON. strip between two fingers, pink nail.",
    closer: "Leave the can.",
  },
  {
    slug: "day-isnt-done",
    question: "When do I need it?",
    name: "The day isn’t done.",
    headline: ["The day", "isn’t done."],
    sub: "For the 3 PM wall, the second shift and the late session. A lighter dose you can take later in the day.",
    points: [
      { t: "3 PM, not a third coffee", l: "One strip when the afternoon drops. No line, no cup." },
      { t: "A lighter dose", l: "40 mg. Less caffeine than a typical cup of coffee." },
      { t: "With you when it hits", l: "In your pocket, your bag, your locker." },
    ],
    image: "tennis",
    imageAlt: "A tennis player mid-serve, racket high, in a bright studio.",
    closer: "Still going?",
  },
  {
    slug: "not-done-yet",
    question: "Who am I when I use it?",
    name: "Not done yet.",
    headline: ["Not done", "yet."],
    sub: "For the people who keep going after everyone else calls it.",
    points: [
      { t: "The early ones", l: "5:40 alarm. First one in. Lights still off." },
      { t: "The late ones", l: "Last rep, last train, last page." },
      { t: "The ones who finish", l: "One strip. Then back to it." },
    ],
    image: "boxer",
    imageAlt: "A boxer sits forward between rounds, hands wrapped, holding a white strip.",
    closer: "Neither are we.",
  },
  {
    slug: "40mg",
    question: "Why trust the product?",
    name: "40 mg. No guesswork.",
    headline: ["40 mg.", "No guesswork."],
    sub: "Every strip has exactly 40 mg of caffeine and 40 mg of L-theanine. It’s printed on every sachet.",
    points: [
      { t: "The same every time", l: "40 mg caffeine. 40 mg L-theanine. 2.4 mcg vitamin B12." },
      { t: "Less than a coffee", l: "A typical cup of coffee has more caffeine than one strip." },
      { t: "Sealed one by one", l: "Each strip in its own sachet. 30 to a box. No sugar." },
    ],
    image: "box",
    imageAlt: "The Still ON. box with two sachets beside it.",
    closer: "Know what you take.",
  },
];

export const getAngle = (slug: string) => ANGLES.find((a) => a.slug === slug);
