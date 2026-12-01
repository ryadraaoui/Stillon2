/**
 * Reviews from real buyers only, copied from the store's review app, never written by us.
 * Empty until real reviews exist: then the page shows no stars and no reviews section anywhere, previews included.
 */
export type Review = { name: string; rating: 1 | 2 | 3 | 4 | 5; title: string; body: string; date: string; verified?: boolean };

const REAL: Review[] = [];

export const REVIEWS_ARE_SAMPLE = false;
export const REVIEWS: Review[] = REAL;
export const RATING = REVIEWS.length ? Math.round((REVIEWS.reduce((n, r) => n + r.rating, 0) / REVIEWS.length) * 10) / 10 : null;
