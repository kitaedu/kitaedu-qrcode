import React, { useEffect, useRef } from 'react';
import { Download, Eye, LayoutTemplate } from 'lucide-react';
import { COLOR_PRESETS, LOOKS } from '../utils/qrEngine';

function LookThumbnail({ id }) {
  if (id === 'kita') {
    return (
      <div className="w-8 h-9 rounded-lg border border-[#0099DC]/40 bg-white flex flex-col items-center justify-between p-1">
        <div className="w-4 h-4 bg-[#006299] rounded-[2px]" />
        <div className="w-5 h-1.5 rounded-full bg-[#0099DC]" />
      </div>
    );
  }
  if (id === 'polaroid') {
    return (
      <div className="w-8 h-9 rounded-md border border-black/15 bg-white flex flex-col items-center justify-between p-1 pb-1.5">
        <div className="w-4 h-4 bg-zinc-800 rounded-[1px]" />
        <div className="w-4 h-0.5 bg-zinc-400" />
      </div>
    );
  }
  if (id === 'noir') {
    return (
      <div className="w-8 h-9 rounded-lg bg-zinc-900 flex flex-col items-center justify-between p-1">
        <div className="w-4 h-4 bg-white rounded-[2px]" />
        <div className="w-4 h-1 rounded-full bg-sky-400" />
      </div>
    );
  }
  return (
    <div className="w-8 h-9 rounded-lg border border-dashed border-zinc-300 bg-white flex items-center justify-center">
      <div className="w-4 h-4 bg-zinc-800 rounded-[1px]" />
    </div>
  );
}

export default function FloatingDock({
  openPop,
  setOpenPop,
  look,
  onSelectLook,
  fgColor,
  bgColor,
  onFgChange,
  onBgChange,
  onSelectPalette,
  showLogo,
  onToggleLogo,
  onOpenPreview,
  exportDisabled,
  onExportPng,
  onExportSvg,
  onCopyImage,
}) {
  const wrapRef = useRef(null);

  useEffect(() => {
    const onPointerDown = (e) => {
      if (openPop && wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpenPop(null);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [openPop, setOpenPop]);

  const toggle = (name) => {
    setOpenPop((prev) => (prev === name ? null : name));
  };

  return (
    <div className="fixed bottom-4 sm:bottom-5 inset-x-0 z-30 flex flex-col items-center px-3 pointer-events-none">
      <div ref={wrapRef} className="flex flex-col items-center w-full max-w-fit pointer-events-auto">
        {openPop && (
          <div
            key={openPop}
            className="pop-up mb-3 w-[min(336px,92vw)] warm-glass rounded-2xl p-4 space-y-3"
          >
            {openPop === 'look' && (
              <div className="grid grid-cols-4 gap-2">
                {LOOKS.map((item) => {
                  const active = item.id === look;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectLook(item)}
                      className={`spring press p-2.5 rounded-xl border flex flex-col items-center gap-1.5 cursor-pointer ${
                        active
                          ? 'bg-white border-[#0099DC] ring-2 ring-[#0099DC]/15'
                          : 'bg-white/70 border-black/10 hover:bg-white hover:-translate-y-0.5'
                      }`}
                    >
                      <LookThumbnail id={item.id} />
                      <span className="text-[11px] font-semibold text-[#18181B]">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {openPop === 'color' && (
              <>
                <div className="flex items-center justify-between gap-2">
                  {COLOR_PRESETS.map((preset) => (
                    <button
                      key={`${preset.fg}-${preset.bg}`}
                      type="button"
                      aria-label={`Color ${preset.fg}`}
                      onClick={() => onSelectPalette(preset.fg, preset.bg)}
                      className="w-8 h-8 rounded-full border-2 border-white shadow-sm cursor-pointer spring hover:scale-110 active:scale-95"
                      style={{ background: preset.fg }}
                    />
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2.5 pt-2.5 border-t border-black/10">
                  <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-black/10 text-xs font-medium cursor-pointer">
                    <input
                      type="color"
                      value={fgColor}
                      onChange={(e) => onFgChange(e.target.value)}
                      className="w-5 h-5 border-0 bg-transparent cursor-pointer"
                    />
                    <span>Foreground</span>
                  </label>
                  <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-black/10 text-xs font-medium cursor-pointer">
                    <input
                      type="color"
                      value={bgColor}
                      onChange={(e) => onBgChange(e.target.value)}
                      className="w-5 h-5 border-0 bg-transparent cursor-pointer"
                    />
                    <span>Background</span>
                  </label>
                </div>
              </>
            )}

            {openPop === 'export' && (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={(e) => onExportPng(2048, e.currentTarget)}
                  className="spring press w-full py-2.5 px-4 rounded-xl bg-[#18181B] hover:bg-[#0077B3] text-white text-xs font-semibold cursor-pointer flex items-center justify-between"
                >
                  <span>PNG · Print</span>
                  <span className="opacity-70 font-mono">2048px</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => onExportPng(1024, e.currentTarget)}
                  className="spring press w-full py-2.5 px-4 rounded-xl bg-white border border-black/10 hover:border-[#0099DC] text-[#18181B] text-xs font-semibold cursor-pointer flex items-center justify-between"
                >
                  <span>PNG · Web</span>
                  <span className="text-zinc-400 font-mono">1024px</span>
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={(e) => onExportSvg(e.currentTarget)}
                    className="spring press py-2.5 px-3 rounded-xl bg-white border border-black/10 hover:border-[#0099DC] text-xs font-semibold text-[#18181B] cursor-pointer"
                  >
                    SVG
                  </button>
                  <button
                    type="button"
                    onClick={(e) => onCopyImage(e.currentTarget)}
                    className="spring press py-2.5 px-3 rounded-xl bg-white border border-black/10 hover:border-[#0099DC] text-xs font-semibold text-[#18181B] cursor-pointer"
                  >
                    Copy
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="enter-4 warm-glass rounded-full p-1.5 flex items-center gap-0.5 sm:gap-1 max-w-full">
          <button
            type="button"
            onClick={() => toggle('look')}
            className="dock-item spring px-2.5 sm:px-3.5 py-2 rounded-full text-xs font-semibold text-zinc-700 hover:bg-black/5 cursor-pointer flex items-center gap-1.5"
          >
            <LayoutTemplate size={14} className="text-zinc-500 shrink-0" />
            <span>Look</span>
          </button>

          <button
            type="button"
            onClick={() => toggle('color')}
            className="dock-item spring px-2.5 sm:px-3.5 py-2 rounded-full text-xs font-semibold text-zinc-700 hover:bg-black/5 cursor-pointer flex items-center gap-1.5"
          >
            <span
              className="w-3.5 h-3.5 rounded-full border border-black/15 silk shrink-0"
              style={{ background: fgColor }}
            />
            <span>Color</span>
          </button>

          <button
            type="button"
            onClick={onToggleLogo}
            className="dock-item spring px-2.5 sm:px-3.5 py-2 rounded-full text-xs font-semibold text-zinc-700 hover:bg-black/5 cursor-pointer flex items-center gap-1.5"
          >
            <span
              className={`w-2 h-2 rounded-full silk shrink-0 ${
                showLogo ? 'bg-[#0099DC] scale-100' : 'bg-zinc-300 scale-75'
              }`}
            />
            <span>Logo</span>
          </button>

          <button
            type="button"
            onClick={onOpenPreview}
            aria-label="Preview"
            title="Preview"
            className="dock-item spring px-2.5 sm:px-3.5 py-2 rounded-full text-xs font-semibold text-zinc-700 hover:bg-black/5 cursor-pointer flex items-center gap-1.5"
          >
            <Eye size={14} className="text-zinc-500 shrink-0" />
            <span className="hidden sm:inline">Preview</span>
          </button>

          <div className="w-px h-5 bg-black/10 mx-0.5 sm:mx-1 shrink-0" />

          <button
            type="button"
            disabled={exportDisabled}
            onClick={() => toggle('export')}
            className="dock-item spring px-3.5 sm:px-5 py-2 rounded-full bg-[#18181B] hover:bg-[#0077B3] text-white text-xs font-semibold cursor-pointer flex items-center gap-1.5 shadow-xs shrink-0 disabled:opacity-40 disabled:pointer-events-none"
          >
            <Download size={14} className="shrink-0" />
            <span>Export</span>
          </button>
        </div>
      </div>
    </div>
  );
}
