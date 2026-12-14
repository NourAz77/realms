"use client";

import { useEffect, useState } from "react";

/** Cycles through roles like a terminal prompt. */
export function RoleTicker({ roles, prompt }: { roles: string[]; prompt: string }) {
  const [i, setI] = useState(0);

  useEffect(() => {
    if (roles.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setI((n) => (n + 1) % roles.length), 2600);
    return () => clearInterval(id);
  }, [roles.length]);

  if (!roles.length) return null;
  return (
    <p className="font-mono text-sm md:text-base text-foreground/60">
      <span className="text-primary">{prompt}</span>
      <span className="text-foreground/30"> $ </span>
      <span key={i} className="caret ticker-in inline-block text-foreground/90">
        {roles[i]}
      </span>
    </p>
  );
}

/** Local time in Tunis, rendered after mount to avoid hydration mismatch. */
export function LocalTime({ timeZone = "Africa/Tunis" }: { timeZone?: string }) {
  const [now, setNow] = useState<string | null>(null);

  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone,
    });
    const tick = () => setNow(fmt.format(new Date()));
    tick();
    const id = setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, [timeZone]);

  return <span className="tabular-nums">{now ?? "--:--"}</span>;
}

/** Copies the email address and shows brief confirmation. */
export function CopyEmail({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      window.location.href = `mailto:${email}`;
    }
  };

  return (
    <button
      type="button"
      onClick={copy}
      className="label-mono rounded-md border hairline px-3 py-2 hover:border-primary hover:text-primary transition-colors"
      aria-live="polite"
    >
      {copied ? "✓ copied" : "copy"}
    </button>
  );
}
