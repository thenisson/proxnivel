export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <svg viewBox="0 0 32 32" className="size-8 shrink-0" aria-hidden="true">
        <defs>
          <linearGradient id="prn-g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#7C3AED" />
            <stop offset="1" stopColor="#9333EA" />
          </linearGradient>
        </defs>
        <rect width="32" height="32" rx="9" fill="url(#prn-g)" />
        <path d="M7 22l6-6 4 4 8-9" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="25" cy="11" r="2.4" fill="#FACC15" />
      </svg>
      {!compact && (
        <div className="leading-tight">
          <div className="font-display text-base font-bold tracking-tight">Próximo Nível</div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.25em] text-gold">PRN</div>
        </div>
      )}
    </div>
  );
}
