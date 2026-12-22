import React from 'react';
import { LOGO_URL } from '../utils/qrEngine';

export function ModeSwitch({ mode, onChange, className = '' }) {
  const isDynamic = mode === 'dynamic';

  return (
    <div
      role="tablist"
      aria-label="QR mode"
      className={`mode-track ${isDynamic ? 'is-dynamic' : ''} ${className}`}
    >
      <div className="mode-thumb" aria-hidden="true" />
      <button
        type="button"
        role="tab"
        aria-selected={!isDynamic}
        onClick={() => onChange('static')}
        className={`relative z-10 px-5 py-1.5 rounded-full text-xs font-semibold cursor-pointer silk ${
          !isDynamic ? 'text-[#18181B]' : 'text-zinc-500 hover:text-zinc-800'
        }`}
      >
        Static
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={isDynamic}
        onClick={() => onChange('dynamic')}
        className={`relative z-10 px-5 py-1.5 rounded-full text-xs font-semibold cursor-pointer silk ${
          isDynamic ? 'text-white' : 'text-zinc-500 hover:text-zinc-800'
        }`}
      >
        Dynamic
      </button>
    </div>
  );
}

export default function Header({ mode, onModeChange, linksCount, onOpenLinks }) {
  return (
    <header className="enter-1 w-full max-w-5xl mx-auto px-5 sm:px-8 pt-5 sm:pt-7 flex items-center justify-between gap-3 relative z-30">
      <div className="brand-mark flex items-center gap-2.5 shrink-0 cursor-default">
        <div className="w-9 h-9 rounded-xl bg-white border border-black/10 shadow-xs flex items-center justify-center p-1 overflow-hidden">
          <img src={LOGO_URL} alt="KITA Edu" className="w-full h-full object-contain" />
        </div>
        <span className="font-semibold tracking-tight text-[15px] text-[#18181B]">KITA QR</span>
      </div>

      <ModeSwitch mode={mode} onChange={onModeChange} className="hidden sm:inline-grid" />

      <button
        type="button"
        onClick={onOpenLinks}
        className="spring press flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/95 border border-black/10 hover:border-black/25 hover:-translate-y-0.5 text-xs font-semibold text-zinc-700 cursor-pointer shadow-xs shrink-0"
      >
        <span>Links</span>
        <span className="min-w-5 h-5 px-1.5 rounded-full bg-[#0099DC]/15 text-[#0077B3] text-[11px] font-bold flex items-center justify-center tabular-nums">
          {linksCount}
        </span>
      </button>
    </header>
  );
}
