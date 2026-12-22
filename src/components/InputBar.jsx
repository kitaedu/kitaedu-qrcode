import React, { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { Link2, Phone, X } from 'lucide-react';

const CONTENT_TABS = [
  { id: 'url', label: 'Link' },
  { id: 'wifi', label: 'Wi-Fi' },
  { id: 'phone', label: 'Phone' },
  { id: 'email', label: 'Email' },
  { id: 'text', label: 'Text' },
];

export default function InputBar({
  mode,
  kind,
  onKindChange,
  url,
  onUrlChange,
  urlError,
  wifiSsid,
  onWifiSsidChange,
  wifiPass,
  onWifiPassChange,
  phone,
  onPhoneChange,
  email,
  onEmailChange,
  emailSubject,
  onEmailSubjectChange,
  text,
  onTextChange,
  urlInputRef,
  onPasteUrl,
}) {
  const isDynamic = mode === 'dynamic';
  const activeKind = isDynamic ? 'url' : kind;
  const navRef = useRef(null);
  const inkRef = useRef(null);
  const tabRefs = useRef({});

  const positionInk = useCallback(() => {
    const activeBtn = tabRefs.current[kind];
    const line = inkRef.current;
    if (!activeBtn || !line || isDynamic) return;
    line.style.width = `${activeBtn.offsetWidth}px`;
    line.style.transform = `translateX(${activeBtn.offsetLeft}px)`;
  }, [kind, isDynamic]);

  useLayoutEffect(() => {
    positionInk();
  }, [positionInk]);

  useEffect(() => {
    window.addEventListener('resize', positionInk);
    return () => window.removeEventListener('resize', positionInk);
  }, [positionInk]);

  const hasUrl = url.trim().length > 0;

  return (
    <section className="enter-2 w-full max-w-xl space-y-3">
      <div key={`${mode}-${activeKind}`} className="panel-swap">
        {activeKind === 'url' && (
          <div>
            <div className="url-surface flex items-center gap-2.5 bg-white/95 rounded-2xl border border-black/10 focus-within:border-[#0099DC] focus-within:ring-4 focus-within:ring-[#0099DC]/12 px-4 py-3.5 silk">
              <Link2 size={16} className="text-[#0099DC] shrink-0 opacity-85" />
              <input
                ref={urlInputRef}
                type="url"
                value={url}
                onChange={(e) => onUrlChange(e.target.value)}
                placeholder="https://"
                aria-label="Destination URL"
                autoComplete="off"
                spellCheck="false"
                className="flex-1 w-full text-[15px] font-medium text-[#18181B] placeholder:text-zinc-300 bg-transparent min-w-0"
              />
              {hasUrl ? (
                <button
                  type="button"
                  onClick={() => {
                    onUrlChange('');
                    urlInputRef.current?.focus();
                  }}
                  aria-label="Clear"
                  className="spring w-6 h-6 rounded-full hover:bg-black/5 text-zinc-400 hover:text-zinc-700 flex items-center justify-center cursor-pointer shrink-0"
                >
                  <X size={13} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onPasteUrl}
                  className="spring px-2.5 py-1 rounded-lg bg-[#F5F2EB] hover:bg-black/10 text-[11px] font-semibold text-zinc-600 cursor-pointer shrink-0"
                >
                  Paste
                </button>
              )}
            </div>
            {urlError && (
              <p className="mt-2 px-1 text-xs font-medium text-rose-600" role="alert">
                {urlError}
              </p>
            )}
          </div>
        )}

        {activeKind === 'wifi' && (
          <div className="url-surface bg-white/95 rounded-2xl border border-black/10 focus-within:border-[#0099DC] focus-within:ring-4 focus-within:ring-[#0099DC]/12 p-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5 silk">
            <input
              type="text"
              value={wifiSsid}
              onChange={(e) => onWifiSsidChange(e.target.value)}
              placeholder="Network name"
              aria-label="Wi-Fi network name"
              className="px-3 py-2 rounded-xl bg-[#F7F5F0] text-sm font-medium text-[#18181B] placeholder:text-zinc-400"
            />
            <input
              type="text"
              value={wifiPass}
              onChange={(e) => onWifiPassChange(e.target.value)}
              placeholder="Password"
              aria-label="Wi-Fi password"
              className="px-3 py-2 rounded-xl bg-[#F7F5F0] text-sm font-medium text-[#18181B] placeholder:text-zinc-400"
            />
          </div>
        )}

        {activeKind === 'phone' && (
          <div className="url-surface flex items-center gap-2.5 bg-white/95 rounded-2xl border border-black/10 focus-within:border-[#0099DC] focus-within:ring-4 focus-within:ring-[#0099DC]/12 px-4 py-3.5 silk">
            <Phone size={16} className="text-[#0099DC] shrink-0 opacity-85" />
            <input
              type="tel"
              value={phone}
              onChange={(e) => onPhoneChange(e.target.value)}
              placeholder="+84 ..."
              aria-label="Phone number"
              className="flex-1 text-[15px] font-medium text-[#18181B] placeholder:text-zinc-300 bg-transparent min-w-0"
            />
          </div>
        )}

        {activeKind === 'email' && (
          <div className="url-surface bg-white/95 rounded-2xl border border-black/10 focus-within:border-[#0099DC] focus-within:ring-4 focus-within:ring-[#0099DC]/12 p-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5 silk">
            <input
              type="email"
              value={email}
              onChange={(e) => onEmailChange(e.target.value)}
              placeholder="Email"
              aria-label="Email address"
              className="px-3 py-2 rounded-xl bg-[#F7F5F0] text-sm font-medium text-[#18181B] placeholder:text-zinc-400"
            />
            <input
              type="text"
              value={emailSubject}
              onChange={(e) => onEmailSubjectChange(e.target.value)}
              placeholder="Subject"
              aria-label="Email subject"
              className="px-3 py-2 rounded-xl bg-[#F7F5F0] text-sm font-medium text-[#18181B] placeholder:text-zinc-400"
            />
          </div>
        )}

        {activeKind === 'text' && (
          <div className="url-surface bg-white/95 rounded-2xl border border-black/10 focus-within:border-[#0099DC] focus-within:ring-4 focus-within:ring-[#0099DC]/12 px-4 py-3 silk">
            <textarea
              rows={2}
              value={text}
              onChange={(e) => onTextChange(e.target.value)}
              placeholder="Text"
              aria-label="Plain text"
              className="w-full text-sm font-medium text-[#18181B] placeholder:text-zinc-300 bg-transparent resize-none"
            />
          </div>
        )}
      </div>

      <div className="flex items-center justify-center min-h-[28px]">
        {!isDynamic ? (
          <nav
            ref={navRef}
            aria-label="Content type"
            className="relative flex items-center justify-center gap-5 sm:gap-7 pb-1"
          >
            {CONTENT_TABS.map((tab) => {
              const active = tab.id === kind;
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[tab.id] = el;
                  }}
                  type="button"
                  onClick={() => onKindChange(tab.id)}
                  className={`silk text-xs font-semibold cursor-pointer py-0.5 ${
                    active ? 'text-[#18181B]' : 'text-zinc-400 hover:text-zinc-700'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
            <span ref={inkRef} className="tab-ink-line" aria-hidden="true" />
          </nav>
        ) : (
          <div className="text-xs text-zinc-400 text-center panel-swap">Editable after printing</div>
        )}
      </div>
    </section>
  );
}
