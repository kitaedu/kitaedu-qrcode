import React from 'react';
import { Check } from 'lucide-react';

export default function Toast({ message, visible }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed top-6 left-1/2 z-50 pointer-events-none spring bg-[#18181B] text-white px-4 py-2 rounded-full text-xs font-medium shadow-xl flex items-center gap-2 ${
        visible
          ? 'opacity-100 -translate-x-1/2 translate-y-0 scale-100'
          : 'opacity-0 -translate-x-1/2 -translate-y-2 scale-95'
      }`}
    >
      <span className="w-4 h-4 rounded-full bg-[#0099DC] text-white flex items-center justify-center">
        <Check size={10} strokeWidth={3} />
      </span>
      <span>{message}</span>
    </div>
  );
}
