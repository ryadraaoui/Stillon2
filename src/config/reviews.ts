import { DEMO_SHOP } from "./launch";

/**
 * Reviews. REAL holds reviews from real buyers only (copied from the store's review app, never written by us).
 * SAMPLE exists so the layout can be designed before launch: it shows on preview deployments only, always labelled
 * "Sample", and never on stillonn.com. With no real reviews, production shows no stars and no reviews section.
 */
export type Review = { name: string; rating: 1 | 2 | 3 | 4 | 5; title: string; body: string; date: string; verified?: boolean };

const REAL: Review[] = [];

const SAMPLE: Review[] = [
  { name: "Sample · Jordan", rating: 5, title: "Lives in my gym bag", body: "No more half-finished cans rolling around. One sachet in the side pocket and that’s it.", date: "Sample" },
  { name: "Sample · Maya", rating: 5, title: "Easier than a coffee run", body: "Back-to-back meetings, no time to queue. Peel, on the tongue, done.", date: "Sample" },
  { name: "Sample · Chris", rating: 4, title: "Mint is clean", body: "Dissolves fast. I’d like a second flavor one day.", date: "Sample" },
  { name: "Sample · Dani", rating: 5, title: "Night shift staple", body: "Small enough for a scrub pocket. I like knowing exactly what’s in one strip.", date: "Sample" },
  { name: "Sample · Sam", rating: 4, title: "Good for study days", body: "Library, no drinks allowed at the desk. This solved that.", date: "Sample" },
  { name: "Sample · Theo", rating: 5, title: "The box is great", body: "Ivory sleeve, pink drawer. Looks good on the desk too.", date: "Sample" },
];

export const REVIEWS_ARE_SAMPLE = REAL.length === 0 && DEMO_SHOP;
export const REVIEWS: Review[] = REAL.length ? REAL : DEMO_SHOP ? SAMPLE : [];
export const RATING = REVIEWS.length ? Math.round((REVIEWS.reduce((n, r) => n + r.rating, 0) / REVIEWS.length) * 10) / 10 : null;
