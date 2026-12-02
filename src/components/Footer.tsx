import Link from "next/link";
import { PRODUCT, SITE, WARNING } from "@/lib/site";
import { Logo } from "./Brand";

/** Footer: shop, help, legal. Contact and Instagram appear only when they are configured, so nothing dead ships. */
export function Footer() {
  const l = "link-u py-1 text-[14px] font-bold";
  const col = "flex flex-col items-start gap-1.5";
  const h = "mb-2 text-[11px] font-bold tracking-[0.14em] text-grey uppercase";
  return (
    <footer className="wrap border-t border-ink/12 bg-ivory pt-14 pb-[max(32px,env(safe-area-inset-bottom))]">
      <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Link href="/" aria-label="Still ON. — home" className="inline-block">
            <Logo decorative className="h-9 w-auto" />
          </Link>
          <p className="mt-3 max-w-[26ch] text-[14px] text-grey">Caffeine, without the can. {PRODUCT.number} Energy strips, mint.</p>
        </div>
        <nav aria-label="Shop" className={col}>
          <p className={h}>Shop</p>
          <Link href="/products/energy-strips" className={l}>
            {PRODUCT.number} Energy strips
          </Link>
          <Link href="/story" className={l}>
            Our story
          </Link>
        </nav>
        <nav aria-label="Help" className={col}>
          <p className={h}>Help</p>
          <Link href="/faq" className={l}>
            FAQ
          </Link>
          <Link href="/shipping" className={l}>
            Shipping & returns
          </Link>
          <Link href="/access" className={l}>
            Access code
          </Link>
          {SITE.contactEmail && (
            <a href={`mailto:${SITE.contactEmail}`} className={l}>
              Contact
            </a>
          )}
        </nav>
        <nav aria-label="Legal" className={col}>
          <p className={h}>Legal</p>
          <Link href="/privacy" className={l}>
            Privacy Policy
          </Link>
          <Link href="/terms" className={l}>
            Terms
          </Link>
          {SITE.instagram && (
            <a href={SITE.instagram} className={l} rel="noopener noreferrer" target="_blank">
              Instagram
            </a>
          )}
        </nav>
      </div>
      <div className="mt-12 border-t border-ink/12 pt-5 text-[12px] leading-relaxed text-grey">
        <p className="max-w-[110ch]">{WARNING}</p>
        <p className="mt-3">© {new Date().getFullYear()} Still ON.</p>
      </div>
    </footer>
  );
}
