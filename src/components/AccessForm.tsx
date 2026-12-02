"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCart } from "./Cart";

/** Enter the access code to open the full shop in this browser while the public site stays on the waitlist. */
export function AccessForm() {
  const { access, unlock, lock } = useCart();
  const router = useRouter();
  const params = useSearchParams();
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<"idle" | "busy" | "wrong">("idle");
  const tried = useRef(false);

  const check = async (value: string) => {
    setStatus("busy");
    const res = await fetch("/api/access", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: value }) }).catch(() => null);
    const ok = !!res && res.ok && (await res.json().catch(() => null))?.ok === true;
    if (!ok) return setStatus("wrong");
    unlock();
    router.push("/products/energy-strips");
  };

  // a shared link like /access?code=XXXX unlocks in one tap
  useEffect(() => {
    const c = params.get("code");
    if (c && !tried.current) {
      tried.current = true;
      void check(c);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once for the link's code
  }, [params]);

  if (access)
    return (
      <div data-testid="access-on">
        <p className="eyebrow text-pinkdeep">Access on</p>
        <h1 className="display display-italic mt-3 text-[14vw] leading-[0.9] md:text-[clamp(44px,4.4vw,64px)]">
          You’re in<span className="text-pink">.</span>
        </h1>
        <p className="mt-4 text-[16px] text-grey">This browser sees the full shop. Everyone else still sees the waitlist.</p>
        <div className="mt-8 flex flex-wrap items-center gap-4">
          <Link href="/products/energy-strips" className="btn btn-pink min-h-[52px] px-8">Go to the shop</Link>
          <button type="button" onClick={lock} className="link-u text-[13px] font-bold tracking-[0.06em] uppercase">Lock again</button>
        </div>
      </div>
    );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (code.trim()) void check(code);
      }}
      data-testid="access-form"
    >
      <p className="eyebrow text-grey">Early access</p>
      <h1 className="display display-italic mt-3 text-[14vw] leading-[0.9] md:text-[clamp(44px,4.4vw,64px)]">
        Got a code<span className="text-pink">?</span>
      </h1>
      <p className="mt-4 text-[16px] text-grey">Enter it to open the shop before everyone else.</p>
      <label htmlFor="access-code" className="sr-only">Access code</label>
      <div className="mt-8 flex gap-2.5">
        <input
          id="access-code"
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            setStatus("idle");
          }}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          placeholder="ON-XXXX-XXXX-XXXX"
          className="h-[56px] min-w-0 flex-1 rounded-full border border-ink/20 bg-white px-5 text-[16px] font-bold tracking-[0.06em] uppercase outline-none focus:border-ink"
        />
        <button type="submit" disabled={status === "busy"} className="btn btn-ink min-h-[56px] flex-none px-7">
          {status === "busy" ? "…" : "Enter"}
        </button>
      </div>
      <p role="status" className="mt-3 min-h-[20px] text-[14px] font-bold text-pinkdeep">{status === "wrong" ? "That code doesn’t work. Check it and try again." : ""}</p>
      <p className="mt-6 text-[14px] text-grey">
        No code? <Link href="/#buy" className="link-u font-bold text-ink">Join the waitlist</Link>
      </p>
    </form>
  );
}
