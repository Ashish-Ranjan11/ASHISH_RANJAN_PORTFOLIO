"use client";
import { useEffect, useRef } from "react";
import { arrive, refresh, useSite } from "@/lib/site";

/** How many people have come by, kept up to date while it is on screen. The digits roll like a meter. */
export default function Visitors() {
  const box = useRef<HTMLDivElement>(null), n = useSite()?.visitors;
  useEffect(() => {
    const first = window.setTimeout(arrive, 3500); // once the page has settled
    let id = 0;
    const io = new IntersectionObserver(([e]) => { clearInterval(id); if (e.isIntersecting) { refresh(); id = window.setInterval(refresh, 8000); } });
    io.observe(box.current!);
    return () => { clearTimeout(first); clearInterval(id); io.disconnect(); };
  }, []);
  const digits = String(n ?? 0).padStart(4, "0").split("");
  return (
    <div className="vs" ref={box} style={{ opacity: n === undefined ? 0 : 1 }}>
      <span className="vs-meter" role="img" aria-label={`${n ?? 0} visitors`}>{digits.map((d, i) => <span key={digits.length - i}><i style={{ transform: `translateY(${-10 * Number(d)}%)` }}>{"0123456789".split("").map((x) => <b key={x}>{x}</b>)}</i></span>)}</span>
      <span>{n === 1 ? "visitor so far" : "visitors so far"}</span>
    </div>
  );
}
