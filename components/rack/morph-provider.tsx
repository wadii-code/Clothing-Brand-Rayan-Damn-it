"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

// Shared-element route transition.
//
// The rack's clicked garment is lifted into a fixed "flying" image that lives in this provider.
// Because the provider is mounted in the store layout it survives the route change, so the same
// image can glide from the rack into the product hero and cross-fade into the front-facing shot.
// `begin` is called on the rack; the destination hero calls `land` with where it should finish.

type Rect = { top: number; left: number; width: number; height: number };

type Flying = {
  id: number;
  slug: string;
  src: string;
  from: Rect;
  to: Rect;
  flying: boolean;
};

type MorphApi = {
  begin: (input: { slug: string; src: string; rect: DOMRect }) => void;
  land: (slug: string, rect: DOMRect) => void;
  isPending: (slug: string) => boolean;
};

const MorphContext = createContext<MorphApi | null>(null);

const toRect = (rect: DOMRect): Rect => ({
  top: rect.top,
  left: rect.left,
  width: rect.width,
  height: rect.height,
});

const MORPH_SECONDS = 0.5;

export function MorphProvider({ children }: { children: React.ReactNode }) {
  const [flying, setFlying] = useState<Flying | null>(null);
  const reduce = useReducedMotion();
  const idRef = useRef(0);
  const fallbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = () => {
    if (fallbackTimer.current) {
      clearTimeout(fallbackTimer.current);
      fallbackTimer.current = null;
    }
  };

  const begin = useCallback(
    ({ slug, src, rect }: { slug: string; src: string; rect: DOMRect }) => {
      // Reduced-motion users skip the flying image entirely; the destination hero just appears.
      if (reduce) return;
      clearTimer();
      idRef.current += 1;
      const r = toRect(rect);
      setFlying({ id: idRef.current, slug, src, from: r, to: r, flying: false });
      // If the destination never lands (navigation blocked, slow network), the floating image
      // must not linger over the page forever.
      fallbackTimer.current = setTimeout(() => setFlying(null), 2600);
    },
    [reduce],
  );

  const land = useCallback(
    (slug: string, rect: DOMRect) => {
      if (reduce) return;
      clearTimer();
      const r = toRect(rect);
      setFlying((current) => (current && current.slug === slug ? { ...current, to: r, flying: true } : current));
    },
    [reduce],
  );

  const isPending = useCallback((slug: string) => flying?.slug === slug, [flying]);

  const value = useMemo<MorphApi>(() => ({ begin, land, isPending }), [begin, land, isPending]);

  return (
    <MorphContext.Provider value={value}>
      {children}
      {flying && (
        <motion.img
          key={flying.id}
          src={flying.src}
          alt=""
          aria-hidden
          draggable={false}
          initial={false}
          animate={{
            top: flying.to.top,
            left: flying.to.left,
            width: flying.to.width,
            height: flying.to.height,
          }}
          transition={flying.flying ? { duration: MORPH_SECONDS, ease: [0.16, 1, 0.3, 1] } : { duration: 0 }}
          onAnimationComplete={() => {
            if (flying.flying) setFlying(null);
          }}
          style={{ position: "fixed", objectFit: "cover", pointerEvents: "none" }}
          className="z-[65] shadow-[0_40px_120px_-20px_rgba(0,0,0,0.9)] will-change-transform"
        />
      )}
    </MorphContext.Provider>
  );
}

export function useMorph() {
  const context = useContext(MorphContext);
  if (!context) throw new Error("useMorph must be used inside <MorphProvider>");
  return context;
}
