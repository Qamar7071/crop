/* Original CropDoc GB mark: two stylized leaves with mid-ribs (no third-party artwork). */
import { useId } from "react";

export function LeafMark({ className = "h-11 w-11", mono = false }: { className?: string; mono?: boolean }) {
  const gradient = useId();
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gradient} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor={mono ? "#ffffff" : "#1d7a4e"} />
          <stop offset="1" stopColor={mono ? "#c6ecd4" : "#63c58e"} />
        </linearGradient>
      </defs>
      <path d="M24 44C12 40 5 30 6 14c11 1 19 8 19 20 0 4-0.5 7-1 10z" fill={`url(#${gradient})`} />
      <path d="M25 44c1-15 8-27 19-32 2 15-5 27-19 32z" fill={`url(#${gradient})`} opacity="0.92" />
      <path d="M23.5 42C20 32 15 24 9 17" stroke={mono ? "#124a33" : "#0b2e20"} strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <path d="M26 42c4-10 9-18 15-25" stroke={mono ? "#124a33" : "#0b2e20"} strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </svg>
  );
}

/** App-icon style tile: the leaf mark on a deep green rounded square. */
export function AppMark({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <span
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-brand-700 via-brand-800 to-brand-950 shadow-glow ring-1 ring-white/10 ${className}`}
      aria-hidden="true"
    >
      <span className="absolute -top-3 -end-3 h-8 w-8 rounded-full bg-apricot-400/30 blur-md" />
      <LeafMark mono className="relative h-[62%] w-[62%]" />
    </span>
  );
}

export function Logo({ compact = false, tagline, tone = "dark" }: { compact?: boolean; tagline: string; tone?: "dark" | "light" }) {
  const light = tone === "light";
  return (
    <span className="flex items-center gap-2.5">
      <AppMark className={compact ? "h-9 w-9" : "h-10 w-10"} />
      <span className="flex flex-col leading-tight">
        <span className={`font-display text-lg font-extrabold tracking-tight latin ${light ? "text-white" : "text-gray-900"}`} dir="ltr">
          CropDoc <span className={light ? "text-brand-400" : "text-brand-600"}>GB</span>
        </span>
        {!compact && <span className={`text-xs font-medium ${light ? "text-white/70" : "text-gray-500"}`}>{tagline}</span>}
      </span>
    </span>
  );
}
