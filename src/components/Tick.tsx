"use client";
import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { gate, onPace, sharpness } from "@/lib/pace";

/** Runs a three.js canvas at the site's pace and keeps it inside its pixel budget (see lib/pace). */
export default function Tick({ live, millions, most, least = 0, rest, roll }: { live: boolean; millions: number; most: number; /** never softer than this, however slow the phone: for scenes with words in them */ least?: number; rest?: number; roll?: number }) {
  const invalidate = useThree((s) => s.invalidate), setDpr = useThree((s) => s.setDpr), size = useThree((s) => s.size), advance = useThree((s) => s.advance), get = useThree((s) => s.get);
  useEffect(() => { 
    const want = () => Math.max(Math.min(least, devicePixelRatio || 1), sharpness(size.width, size.height, millions, most)); setDpr(want());
    // a canvas is wiped when its size changes, so draw again in the same breath or it blinks
    return onPace(() => { const d = want(); if (Math.abs(d - get().viewport.dpr) < 0.01) return; setDpr(d); if (get().frameloop !== "never") advance(performance.now()); });
  }, [setDpr, size.width, size.height, millions, most, least, advance, get]);
  useEffect(() => {
    if (!live) return;
    const go = gate(rest, roll); let raf = 0;
    const loop = (t: number) => { raf = requestAnimationFrame(loop); if (go(t)) invalidate(); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [live, rest, roll, invalidate]);
  return null;
}
