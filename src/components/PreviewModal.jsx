import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { createQrMatrix, drawQrToContext, loadLogoImage } from '../utils/qrEngine';
import { sanitizeHttpUrl } from '../utils/validators';

export default function PreviewModal({ open, onClose, payload, destinationUrl, caption, fgColor, bgColor, showLogo }) {
  const [tab, setTab] = useState('poster');
  const [logoImg, setLogoImg] = useState(null);
  const posterCanvasRef = useRef(null);
  const scanCanvasRef = useRef(null);

  const matrix = useMemo(() => createQrMatrix(payload), [payload]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    loadLogoImage().then((img) => {
      if (active) setLogoImg(img);
    });
    return () => {
      active = false;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const paint = (canvas, size) => {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(size * dpr);
      canvas.height = Math.round(size * dpr);
      canvas.style.width = `${size}px`;
      canvas.style.height = `${size}px`;
      const ctx = canvas.getContext('2d');
      ctx.save();
      ctx.scale(dpr, dpr);
      drawQrToContext(ctx, { matrix, size, fgColor, bgColor, showLogo, logoImg, progress: 1 });
      ctx.restore();
    };
    paint(posterCanvasRef.current, 150);
    paint(scanCanvasRef.current, 80);
  }, [open, tab, matrix, fgColor, bgColor, showLogo, logoImg]);

  if (!open) return null;

  const safeUrl = sanitizeHttpUrl(destinationUrl);
  const displayDest = safeUrl.ok ? safeUrl.url : payload;

  return (
    <div
      className="drawer-backdrop fixed inset-0 z-50 bg-black/35 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-pop w-full max-w-md bg-[#FAF8F4] rounded-[28px] border border-black/10 p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between">
          <div className="inline-flex p-1 rounded-full bg-black/[0.05]">
            <button
              type="button"
              onClick={() => setTab('poster')}
              className={`silk px-4 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                tab === 'poster' ? 'bg-white text-[#18181B] shadow-xs' : 'text-zinc-500'
              }`}
            >
              Print
            </button>
            <button
              type="button"
              onClick={() => setTab('redirect')}
              className={`silk px-4 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                tab === 'redirect' ? 'bg-white text-[#18181B] shadow-xs' : 'text-zinc-500'
              }`}
            >
              Redirect
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full hover:bg-black/5 flex items-center justify-center text-zinc-500 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {tab === 'poster' ? (
          <div className="flex flex-col items-center panel-swap">
            <div
              className="w-[260px] rounded-2xl p-6 text-white text-center space-y-4 shadow-xl silk hover:-translate-y-1 hover:rotate-1"
              style={{ background: 'linear-gradient(155deg, #0099DC 0%, #00679E 100%)' }}
            >
              <div className="text-[10px] uppercase tracking-[0.22em] font-bold opacity-90">KITA EDU</div>
              <div className="inline-block bg-white rounded-2xl p-2.5 shadow-md">
                <canvas ref={posterCanvasRef} className="block rounded-lg" />
              </div>
              <div className="text-xs font-semibold tracking-[0.14em] uppercase opacity-95 truncate">
                {(caption || 'SCAN ME').toUpperCase()}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center panel-swap">
            <div className="w-[260px] rounded-[24px] bg-white border border-black/10 p-6 text-center space-y-4 shadow-lg">
              <div className="mx-auto w-24 h-24 rounded-2xl bg-[#FAF8F4] border border-black/10 p-2 relative overflow-hidden flex items-center justify-center">
                <canvas ref={scanCanvasRef} className="rounded-md block opacity-90" />
                <div className="scan-beam" aria-hidden="true" />
              </div>
              <div className="font-editorial text-lg text-[#18181B]">Redirecting...</div>
              <div className="px-3 py-2 rounded-xl bg-[#F5F2EB] text-xs font-mono text-zinc-700 truncate">
                {displayDest}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
