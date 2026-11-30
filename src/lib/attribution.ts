/**
 * Which ad angle and link brought this visitor. Set when they land on an angle page (/go/…) or any URL with utm_*,
 * kept for the browser session, and sent with signups and with the Shopify cart (as cart attributes, which show on
 * the order in Shopify admin under "Additional details"). Choices only, never personal data.
 */
const KEY = "stillon:attribution";
const UTM = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"] as const;
export type Attribution = Partial<Record<"angle" | (typeof UTM)[number], string>>;

export function readAttribution(): Attribution {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "{}");
  } catch {
    return {};
  }
}

/** Merge the current URL's utm_* (and the angle, if on an angle page) into the session's attribution. */
export function captureAttribution(angle?: string): Attribution {
  if (typeof window === "undefined") return {};
  const cur = readAttribution();
  const q = new URLSearchParams(window.location.search);
  const next: Attribution = { ...cur };
  for (const k of UTM) {
    const v = q.get(k);
    if (v) next[k] = v.slice(0, 80);
  }
  if (angle) next.angle = angle;
  try {
    sessionStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  return next;
}
