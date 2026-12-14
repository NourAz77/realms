"use client";

/**
 * Keeps Ashen Realm content (graphic gore) hidden on the concept pages until
 * the visitor has read the content warning and opted in for this session.
 */

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { CONSENT_EVENT, hasAshenConsent } from "@/lib/chronicle/consent";
import { EclipseWarning } from "./ui";

export function useAshenGate() {
  const [ok, setOk] = useState(false);
  const [pending, setPending] = useState<null | (() => void)>(null);
  useEffect(() => {
    const sync = () => setOk(hasAshenConsent());
    sync();
    window.addEventListener(CONSENT_EVENT, sync);
    return () => window.removeEventListener(CONSENT_EVENT, sync);
  }, []);

  /** run `then` once the visitor has agreed (straight away if they already have) */
  const request = useCallback((then: () => void = () => {}) => {
    if (hasAshenConsent()) {
      setOk(true);
      then();
    } else setPending(() => then);
  }, []);

  const modal = pending ? (
    <EclipseWarning
      fixed
      onYes={() => {
        setOk(true);
        const then = pending;
        setPending(null);
        then();
      }}
      onNo={() => setPending(null)}
    />
  ) : null;

  return { ok, request, modal };
}

export function AshenGate({ children, label = "Ashen Realm preview", minHeight = 240 }: { children: ReactNode; label?: string; minHeight?: number }) {
  const { ok, request, modal } = useAshenGate();
  if (ok) return <>{children}</>;
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-md border-2 border-[#5a0f0f] bg-[#0d0b0a] p-6 text-center text-[#e8dcc4]" style={{ minHeight, fontFamily: "var(--font-pixel)" }}>
      <p className="text-xs uppercase tracking-[0.3em] text-[#c42020]" style={{ fontFamily: "var(--font-silkscreen)" }}>
        Hidden · graphic content
      </p>
      <p className="text-2xl" style={{ fontFamily: "var(--font-pirata)" }}>
        {label}
      </p>
      <p className="max-w-sm text-sm text-[#e8dcc4]/70">This shows blood, gore and mutilated bodies. It stays hidden until you choose to see it.</p>
      <button className="rounded-sm border-2 border-[#c42020] bg-[#5a0f0f] px-4 py-2 text-sm" onClick={() => request()}>
        Read the warning
      </button>
      {modal}
    </div>
  );
}
