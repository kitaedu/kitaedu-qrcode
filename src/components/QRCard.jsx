import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { createQrMatrix, loadLogoImage, renderWaveQr } from '../utils/qrEngine';

export default function QRCard({
  payload,
  look,
  caption,
  onCaptionChange,
  fgColor,
  bgColor,
  showLogo,
  pulseKey,
  isDynamic,
  activeDynamic,
  creatingDynamic,
  onCreateDynamic,
  onCopyShortUrl,
  onResetDynamic,
  contrastWarning,
}) {
  const canvasRef = useRef(null);
  const cardRef = useRef(null);
  const sheenRef = useRef(null);
  const rafRef = useRef(null);
  const isFirstRender = useRef(true);
  const lastPulseKeyRef = useRef(pulseKey);
  const [logoImg, setLogoImg] = useState(null);
  const [labelInput, setLabelInput] = useState('');

  const matrix = useMemo(() => createQrMatrix(payload), [payload]);

  useEffect(() => {
    let active = true;
    loadLogoImage().then((img) => {
      if (active) setLogoImg(img);
    });
    return () => {
      active = false;
    };
  }, []);

  // Re-render real QR canvas; wave-bloom on initial mount or mode/look/logo changes only
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const pulseChanged = pulseKey !== lastPulseKeyRef.current;
    const shouldAnimate = isFirstRender.current || pulseChanged;
    lastPulseKeyRef.current = pulseKey;
    isFirstRender.current = false;

    renderWaveQr(
      canvas,
      {
        matrix,
        size: 260,
        fgColor,
        bgColor,
        showLogo,
        logoImg,
        animate: shouldAnimate,
      },
      rafRef
    );
  }, [matrix, fgColor, bgColor, showLogo, logoImg, pulseKey]);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // Trigger gentle card pulse without remounting the canvas or caption input
  useEffect(() => {
    if (pulseKey === 0) return;
    const card = cardRef.current;
    if (!card) return;
    card.classList.remove('card-pulse');
    void card.offsetWidth;
    card.classList.add('card-pulse');
  }, [pulseKey]);

  const handlePointerMove = (e) => {
    if (e.pointerType === 'touch') return;
    const card = cardRef.current;
    const sheen = sheenRef.current;
    if (!card || !sheen) return;
    const rect = card.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rx = (0.5 - py) * 7.5;
    const ry = (px - 0.5) * 7.5;
    card.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-2px)`;
    sheen.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
    sheen.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
  };

  const handlePointerLeave = () => {
    if (cardRef.current) {
      cardRef.current.style.transform = 'rotateX(0deg) rotateY(0deg) translateY(0px)';
    }
  };

  const cardSurfaceClass = {
    pure: 'rounded-[20px] bg-white p-2 gap-0',
    kita: 'rounded-[28px] bg-white p-5 sm:p-6 gap-4',
    polaroid: 'rounded-2xl bg-white p-4 pb-6 gap-3.5',
    noir: 'rounded-[28px] bg-[#18181B] p-5 sm:p-6 gap-3.5',
  }[look] || 'rounded-[28px] bg-white p-5 sm:p-6 gap-4';

  const captionClass = {
    kita: 'text-xs font-bold tracking-[0.14em] uppercase py-2 px-4 rounded-full bg-[#0099DC] text-white',
    polaroid: 'font-editorial italic text-base text-zinc-700 py-1 px-3 bg-transparent',
    noir: 'text-xs font-semibold tracking-[0.15em] uppercase py-1.5 px-4 rounded-full bg-white/10 text-zinc-100',
  }[look] || '';

  const showGate = isDynamic && !activeDynamic;

  return (
    <section className="enter-3 flex flex-col items-center gap-3.5">
      <div
        className="tilt-stage"
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        <div
          ref={cardRef}
          className={`paper-stage ${cardSurfaceClass} flex flex-col items-center relative`}
        >
          <div ref={sheenRef} className="paper-sheen" aria-hidden="true" />

          {look === 'noir' && (
            <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#38BDF8] pt-0.5 relative z-10">
              KITA EDU
            </div>
          )}

          <canvas ref={canvasRef} className="rounded-[14px] block relative z-10" aria-label="QR code preview" />

          {look !== 'pure' && (
            <div className="w-full relative z-10">
              <input
                type="text"
                value={caption}
                onChange={(e) => onCaptionChange(e.target.value)}
                maxLength={24}
                aria-label="Caption"
                className={`w-full text-center cursor-text silk ${captionClass}`}
              />
            </div>
          )}

          {showGate && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onCreateDynamic(labelInput, e.nativeEvent.submitter);
                setLabelInput('');
              }}
              className="absolute inset-0 z-20 rounded-[28px] bg-[#FAF8F4]/95 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center gap-3.5 border border-black/10 panel-swap"
            >
              <div className="font-editorial text-xl text-[#18181B]">Dynamic QR</div>
              <input
                type="text"
                value={labelInput}
                onChange={(e) => setLabelInput(e.target.value)}
                placeholder="Label (optional)"
                maxLength={80}
                aria-label="Link label"
                className="w-full max-w-[215px] px-3.5 py-2 rounded-xl bg-white border border-black/10 focus:border-[#0099DC] text-xs text-center font-medium text-[#18181B]"
              />
              <button
                type="submit"
                disabled={creatingDynamic}
                className="spring press px-6 py-2.5 rounded-full bg-[#18181B] hover:bg-[#0077B3] text-white text-xs font-semibold cursor-pointer shadow-sm disabled:opacity-60 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {creatingDynamic ? <Loader2 size={14} className="animate-spin" /> : 'Create Link'}
              </button>
            </form>
          )}
        </div>
      </div>

      <div className="flex flex-col items-center gap-2 min-h-[24px]">
        {isDynamic && activeDynamic && (
          <div className="panel-swap flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/95 border border-[#0099DC]/30 shadow-xs text-xs max-w-[92vw]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#0099DC] shrink-0" />
            <span className="font-mono text-zinc-700 truncate max-w-[180px] sm:max-w-[270px]">
              {activeDynamic.shortUrl.replace(/^https?:\/\//, '')}
            </span>
            <button
              type="button"
              onClick={(e) => onCopyShortUrl(e.currentTarget)}
              className="text-[#0077B3] font-semibold hover:underline cursor-pointer shrink-0"
            >
              Copy
            </button>
            <span className="text-zinc-300">|</span>
            <button
              type="button"
              onClick={onResetDynamic}
              className="text-zinc-400 hover:text-zinc-700 cursor-pointer shrink-0"
            >
              New
            </button>
          </div>
        )}

        {contrastWarning && (
          <div
            role="status"
            className="panel-swap inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200/80 text-[11px] font-medium text-amber-800"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            <span>{contrastWarning}</span>
          </div>
        )}
      </div>
    </section>
  );
}
