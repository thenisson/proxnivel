export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <svg viewBox="0 0 64 64" className="size-8 shrink-0" aria-hidden="true">
        <defs>
          <linearGradient id="prn-logo-purple" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#8B5CF6" />
            <stop offset="1" stopColor="#5B21B6" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="17" fill="url(#prn-logo-purple)" />
        <path d="M12 47V17h13c9 0 14 4 14 12s-5 12-14 12h-5v6H12zm8-13h5c4 0 6-2 6-5s-2-5-6-5h-5v10z" fill="#fff" />
        <path d="M39 47V17h7l10 16V17h8v30h-7L47 31v16h-8z" fill="#fff" />
        <path d="M49 12l6-6 6 6" fill="none" stroke="#DDD6FE" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {!compact && (
        <div className="leading-tight">
          <div className="font-display text-base font-bold tracking-tight">Próximo Nível</div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.25em] text-primary">PRN</div>
        </div>
      )}
    </div>
  );
}
