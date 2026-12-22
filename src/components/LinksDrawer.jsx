import React, { useRef, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { exportLinksBackup, parseLinksBackup } from '../utils/storage';

export default function LinksDrawer({
  open,
  links,
  onClose,
  onSaveDestination,
  onLoadLink,
  onImportLinks,
  onNotify,
}) {
  const [draftUrls, setDraftUrls] = useState({});
  const [savingId, setSavingId] = useState(null);
  const fileRef = useRef(null);

  if (!open) return null;

  const handleClose = () => {
    setDraftUrls({});
    onClose();
  };

  const handleSave = async (item, btnEl) => {
    const nextUrl = draftUrls[item.id] ?? item.url;
    setSavingId(item.id);
    try {
      await onSaveDestination(item, nextUrl, btnEl);
      setDraftUrls((prev) => {
        const next = { ...prev };
        delete next[item.id];
        return next;
      });
    } finally {
      setSavingId(null);
    }
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const content = await file.text();
      const imported = parseLinksBackup(content);
      if (imported.length === 0) {
        onNotify('No valid links found');
        return;
      }
      onImportLinks(imported);
    } catch {
      onNotify('Invalid backup file');
    }
  };

  return (
    <div
      className="drawer-backdrop fixed inset-0 z-50 bg-black/25 backdrop-blur-[2px] flex justify-end"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="slide-left w-full max-w-md bg-[#FAF8F4] h-full p-6 flex flex-col gap-5 shadow-2xl border-l border-black/10">
        <div className="flex items-center justify-between">
          <h2 className="font-editorial text-xl text-[#18181B]">Links</h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full hover:bg-black/5 flex items-center justify-center text-zinc-500 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-3 pr-0.5">
          {links.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-zinc-400">
              No dynamic links yet
            </div>
          ) : (
            links.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-2xl bg-white border border-black/10 space-y-2.5 silk hover:border-black/20"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#18181B] truncate">{item.label}</div>
                    <div className="text-[11px] font-mono text-[#0077B3] truncate">#/r?id={item.id}</div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#F5F2EB] text-zinc-600 text-[11px] font-semibold shrink-0 tabular-nums">
                    {item.scanCount ?? 0}
                  </span>
                </div>

                <div className="flex gap-1.5">
                  <input
                    type="url"
                    value={draftUrls[item.id] ?? item.url}
                    onChange={(e) => setDraftUrls((prev) => ({ ...prev, [item.id]: e.target.value }))}
                    aria-label={`Destination for ${item.label}`}
                    className="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-[#F5F2EB] text-xs text-zinc-800 focus:ring-2 focus:ring-[#0099DC]/25"
                  />
                  <button
                    type="button"
                    disabled={savingId === item.id || !item.editSecret}
                    onClick={(e) => handleSave(item, e.currentTarget)}
                    className="spring press px-3.5 py-1.5 rounded-xl bg-[#18181B] hover:bg-[#0077B3] text-white text-xs font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed flex items-center justify-center min-w-[56px]"
                  >
                    {savingId === item.id ? <Loader2 size={12} className="animate-spin" /> : 'Save'}
                  </button>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => onLoadLink(item)}
                    className="text-[11px] font-semibold text-[#0077B3] hover:underline cursor-pointer"
                  >
                    Open
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="pt-4 border-t border-black/10 flex items-center justify-end gap-2 text-xs">
          <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={handleImportFile} />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="spring press px-3.5 py-1.5 rounded-full bg-white border border-black/10 hover:border-black/25 font-semibold text-zinc-700 cursor-pointer"
          >
            Import
          </button>
          <button
            type="button"
            disabled={links.length === 0}
            onClick={() => {
              exportLinksBackup(links);
              onNotify('Backup saved');
            }}
            className="spring press px-3.5 py-1.5 rounded-full bg-white border border-black/10 hover:border-black/25 font-semibold text-zinc-700 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Backup
          </button>
        </div>
      </div>
    </div>
  );
}
