"use client";
import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { gate, onPace, sharpness } from "@/lib/pace";

/** Runs a three.js canvas at the site's pace and keeps it inside its pixel budget (see lib/pace). */
export default function Tick({ live, millions, most, least = 0, rest, roll }: { live: boolean; millions: number; most: number; /** never softer than this, however slow the phone: for scenes with words in them */ least?: number; rest?: number; roll?: number }) {
  const invalidate = useThree((s) => s.invalidate), setDpr = useThree((s) => s.setDpr), size = useThree((s) => s.size);
  useEffect(() => { const fit = () => setDpr(Math.max(Math.min(least, devicePixelRatio || 1), sharpness(size.width, size.height, millions, most))); fit(); return onPace(fit); }, [setDpr, size.width, size.height, millions, most, least]);
  useEffect(() => {
    if (!live) return;
    const go = gate(rest, roll); let raf = 0;
    const loop = (t: number) => { raf = requestAnimationFrame(loop); if (go(t)) invalidate(); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [live, rest, roll, invalidate]);
  return null;
}
