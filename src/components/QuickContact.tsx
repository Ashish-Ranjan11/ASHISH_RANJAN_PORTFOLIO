"use client";
import { CONTACT } from "@/data/projects";
import { sfx } from "@/lib/audio";

export const RESUME = CONTACT.resume;

/** For busy visitors: a soft contact panel pinned to the top of every screen. Icons open into labels on hover. */
export default function QuickContact() {
  const h = { onMouseEnter: () => sfx.hover(), onClick: () => sfx.click(), "data-cursor": "open" };
  return (
    <nav className="qc" aria-label="Contact Ashish">
      <a href={`mailto:${CONTACT.email}`} className="qc-i" aria-label={`Email ${CONTACT.email}`} title={CONTACT.email} {...h}>
        <svg viewBox="52 42 88 66" aria-hidden>
          <path fill="#4285f4" d="M58 108h14V74L52 59v43c0 3.32 2.69 6 6 6" />
          <path fill="#34a853" d="M120 108h14c3.32 0 6-2.69 6-6V59l-20 15" />
          <path fill="#fbbc04" d="M120 48v26l20-15v-8c0-7.42-8.47-11.65-14.4-7.2" />
          <path fill="#ea4335" d="M72 74V48l24 18 24-18v26L96 92" />
          <path fill="#c5221f" d="M52 51v8l20 15V48l-5.6-4.2c-5.94-4.45-14.4-.22-14.4 7.2" />
        </svg>
        <span className="qc-l mono">Email</span>
      </a>
      <a href={CONTACT.linkedin} target="_blank" rel="noreferrer" className="qc-i" aria-label="LinkedIn" title="LinkedIn" {...h}>
        <svg viewBox="0 0 24 24" aria-hidden><path fill="#0a66c2" d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.889 1.637-1.832 3.37-1.832 3.601 0 4.267 2.37 4.267 4.455v6.248zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" /></svg>
        <span className="qc-l mono">LinkedIn</span>
      </a>
      <a href={RESUME} target="_blank" rel="noreferrer" className="qc-i qc-r" aria-label="View resume" {...h}>
        <svg viewBox="0 0 24 24" aria-hidden><path d="M6 2h9l5 5v15H6z M15 2v5h5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /><path d="M9 12h8M9 15.5h8M9 19h5" stroke="currentColor" strokeWidth="2" /></svg>
        <span className="qc-l mono">Resume ↗</span>
      </a>
    </nav>
  );
}
