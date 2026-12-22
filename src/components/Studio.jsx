import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Header, { ModeSwitch } from './Header';
import InputBar from './InputBar';
import QRCard from './QRCard';
import FloatingDock from './FloatingDock';
import LinksDrawer from './LinksDrawer';
import PreviewModal from './PreviewModal';
import Toast from './Toast';
import { evaluateScannability } from '../utils/contrast';
import { buildDynamicShortUrl, buildQrPayload, sanitizeHttpUrl } from '../utils/validators';
import { copyFramedImage, exportFramedPng, exportFramedSvg } from '../utils/qrExport';
import { loadSavedLinks, mergeLinks, saveLinks } from '../utils/storage';
import { burstSparks } from '../utils/sparks';

export default function Studio() {
  const [mode, setMode] = useState('static');
  const [kind, setKind] = useState('url');
  const [url, setUrl] = useState('https://kitaedu.com');
  const [wifiSsid, setWifiSsid] = useState('KITA Wi-Fi');
  const [wifiPass, setWifiPass] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('info@kitaedu.com');
  const [emailSubject, setEmailSubject] = useState('');
  const [text, setText] = useState('');

  const [look, setLook] = useState('kita');
  const [caption, setCaption] = useState('SCAN ME');
  const [fgColor, setFgColor] = useState('#006299');
  const [bgColor, setBgColor] = useState('#FFFFFF');
  const [showLogo, setShowLogo] = useState(true);
  const [pulseKey, setPulseKey] = useState(0);

  const [openPop, setOpenPop] = useState(null);
  const [linksOpen, setLinksOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const [savedLinks, setSavedLinks] = useState(() => loadSavedLinks());
  const [activeDynamic, setActiveDynamic] = useState(null);
  const [creatingDynamic, setCreatingDynamic] = useState(false);

  const [toast, setToast] = useState({ message: '', visible: false });
  const toastTimerRef = useRef(null);
  const urlInputRef = useRef(null);
  const savedLinksRef = useRef(savedLinks);

  useEffect(() => {
    savedLinksRef.current = savedLinks;
  }, [savedLinks]);

  const notify = useCallback((message) => {
    setToast({ message, visible: true });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToast((prev) => ({ ...prev, visible: false }));
    }, 2200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    saveLinks(savedLinks);
  }, [savedLinks]);

  // Refresh live scan counts lazily when opening Links drawer
  useEffect(() => {
    const ids = savedLinksRef.current.map((item) => item.id);
    if (!linksOpen || ids.length === 0) return;
    let cancelled = false;
    (async () => {
      try {
        const { refreshScanCounts } = await import('../services/dynamicQrService');
        const map = await refreshScanCounts(ids);
        if (cancelled) return;
        setSavedLinks((prev) =>
          prev.map((item) => {
            const fresh = map[item.id];
            if (!fresh) return item;
            return {
              ...item,
              scanCount: fresh.scanCount,
              url: sanitizeHttpUrl(fresh.url).ok ? fresh.url : item.url,
            };
          })
        );
      } catch {
        // Keep local cache if offline
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [linksOpen]);

  // Keyboard shortcuts: `/` focuses URL bar, `Esc` closes overlays
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpenPop(null);
        setLinksOpen(false);
        setPreviewOpen(false);
      } else if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        urlInputRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  const bumpPulse = () => setPulseKey((k) => k + 1);

  const handleModeChange = (nextMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    setOpenPop(null);
    bumpPulse();
  };

  const handleKindChange = (nextKind) => {
    if (nextKind === kind) return;
    setKind(nextKind);
    bumpPulse();
  };

  const handleUrlChange = (nextUrl) => {
    setUrl(nextUrl);
    if (activeDynamic && activeDynamic.url !== nextUrl) {
      setActiveDynamic(null);
    }
  };

  const handlePasteUrl = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip && clip.trim()) {
        handleUrlChange(clip.trim());
        bumpPulse();
        notify('Pasted');
      }
    } catch {
      urlInputRef.current?.focus();
    }
  };

  const handleSelectLook = (item) => {
    setLook(item.id);
    setFgColor(item.defaultFg);
    setBgColor(item.defaultBg);
    bumpPulse();
  };

  const handleSelectPalette = (fg, bg) => {
    setFgColor(fg);
    setBgColor(bg);
    bumpPulse();
  };

  const handleToggleLogo = () => {
    setShowLogo((prev) => {
      const next = !prev;
      notify(next ? 'Logo on' : 'Logo off');
      return next;
    });
    bumpPulse();
  };

  const urlValidation = useMemo(() => {
    const activeUrlField = mode === 'dynamic' || kind === 'url';
    if (!activeUrlField) return { ok: true, error: '' };
    if (!url.trim()) return { ok: false, error: '' };
    return sanitizeHttpUrl(url);
  }, [mode, kind, url]);

  const payload = useMemo(
    () =>
      buildQrPayload({
        mode,
        kind,
        url,
        wifiSsid,
        wifiPass,
        phone,
        email,
        emailSubject,
        text,
        activeDynamicUrl: activeDynamic?.shortUrl,
      }),
    [mode, kind, url, wifiSsid, wifiPass, phone, email, emailSubject, text, activeDynamic]
  );

  const contrast = useMemo(() => evaluateScannability(fgColor, bgColor), [fgColor, bgColor]);

  const exportOptions = useMemo(
    () => ({ payload, look, caption, fgColor, bgColor, showLogo }),
    [payload, look, caption, fgColor, bgColor, showLogo]
  );

  const handleCreateDynamic = async (label, btnEl) => {
    const check = sanitizeHttpUrl(url);
    if (!check.ok) {
      notify(check.error);
      return;
    }
    setCreatingDynamic(true);
    try {
      const { createDynamicQr } = await import('../services/dynamicQrService');
      const created = await createDynamicQr({ url: check.url, label });
      setActiveDynamic(created);
      setSavedLinks((prev) => [created, ...prev]);
      burstSparks(btnEl);
      bumpPulse();
      notify('Link created');
    } catch (error) {
      notify(error?.message || 'Unable to create link');
    } finally {
      setCreatingDynamic(false);
    }
  };

  const handleCopyShortUrl = async (btnEl) => {
    if (!activeDynamic?.shortUrl) return;
    try {
      await navigator.clipboard.writeText(activeDynamic.shortUrl);
      burstSparks(btnEl);
      notify('Copied');
    } catch {
      notify('Copy failed');
    }
  };

  const handleSaveDestination = async (item, newUrl, btnEl) => {
    const check = sanitizeHttpUrl(newUrl);
    if (!check.ok) {
      notify(check.error);
      return;
    }
    try {
      const { updateDynamicQrDestination } = await import('../services/dynamicQrService');
      const savedUrl = await updateDynamicQrDestination({
        id: item.id,
        editSecret: item.editSecret,
        newUrl: check.url,
      });
      setSavedLinks((prev) => prev.map((entry) => (entry.id === item.id ? { ...entry, url: savedUrl } : entry)));
      if (activeDynamic?.id === item.id) {
        setActiveDynamic((prev) => ({ ...prev, url: savedUrl }));
        setUrl(savedUrl);
      }
      burstSparks(btnEl);
      notify('Updated');
    } catch (error) {
      notify(error?.message || 'Update failed');
    }
  };

  const handleLoadLink = (item) => {
    const shortUrl = item.shortUrl || buildDynamicShortUrl(item.id);
    setMode('dynamic');
    setUrl(item.url);
    setActiveDynamic({ ...item, shortUrl });
    setLinksOpen(false);
    bumpPulse();
  };

  const handleImportLinks = (incoming) => {
    setSavedLinks((prev) => mergeLinks(prev, incoming));
    notify('Imported');
  };

  const handleExportPng = async (targetWidth, btnEl) => {
    try {
      await exportFramedPng({ ...exportOptions, targetWidth });
      burstSparks(btnEl);
      setOpenPop(null);
      notify('PNG saved');
    } catch {
      notify('Export failed');
    }
  };

  const handleExportSvg = async (btnEl) => {
    try {
      await exportFramedSvg(exportOptions);
      burstSparks(btnEl);
      setOpenPop(null);
      notify('SVG saved');
    } catch {
      notify('Export failed');
    }
  };

  const handleCopyImage = async (btnEl) => {
    try {
      await copyFramedImage(exportOptions);
      burstSparks(btnEl);
      setOpenPop(null);
      notify('Copied');
    } catch {
      notify('Copy unavailable');
    }
  };

  const exportDisabled = mode === 'dynamic' && !activeDynamic;

  return (
    <div className="flex flex-col min-h-screen justify-between relative">
      <div className="studio-aura" aria-hidden="true">
        <div className="aura-orb aura-1" />
        <div className="aura-orb aura-2" />
      </div>

      <Header
        mode={mode}
        onModeChange={handleModeChange}
        linksCount={savedLinks.length}
        onOpenLinks={() => setLinksOpen(true)}
      />

      <main className="relative z-10 flex-1 w-full max-w-2xl mx-auto px-5 sm:px-8 pt-5 sm:pt-7 pb-28 flex flex-col items-center justify-center gap-6 sm:gap-7">
        <ModeSwitch mode={mode} onChange={handleModeChange} className="enter-1 inline-grid sm:hidden" />

        <InputBar
          mode={mode}
          kind={kind}
          onKindChange={handleKindChange}
          url={url}
          onUrlChange={handleUrlChange}
          urlError={urlValidation.error}
          wifiSsid={wifiSsid}
          onWifiSsidChange={setWifiSsid}
          wifiPass={wifiPass}
          onWifiPassChange={setWifiPass}
          phone={phone}
          onPhoneChange={setPhone}
          email={email}
          onEmailChange={setEmail}
          emailSubject={emailSubject}
          onEmailSubjectChange={setEmailSubject}
          text={text}
          onTextChange={setText}
          urlInputRef={urlInputRef}
          onPasteUrl={handlePasteUrl}
        />

        <QRCard
          payload={payload}
          look={look}
          caption={caption}
          onCaptionChange={setCaption}
          fgColor={fgColor}
          bgColor={bgColor}
          showLogo={showLogo}
          pulseKey={pulseKey}
          isDynamic={mode === 'dynamic'}
          activeDynamic={activeDynamic}
          creatingDynamic={creatingDynamic}
          onCreateDynamic={handleCreateDynamic}
          onCopyShortUrl={handleCopyShortUrl}
          onResetDynamic={() => setActiveDynamic(null)}
          contrastWarning={contrast.ok ? '' : contrast.message}
        />
      </main>

      <FloatingDock
        openPop={openPop}
        setOpenPop={setOpenPop}
        look={look}
        onSelectLook={handleSelectLook}
        fgColor={fgColor}
        bgColor={bgColor}
        onFgChange={setFgColor}
        onBgChange={setBgColor}
        onSelectPalette={handleSelectPalette}
        showLogo={showLogo}
        onToggleLogo={handleToggleLogo}
        onOpenPreview={() => {
          setOpenPop(null);
          setPreviewOpen(true);
        }}
        exportDisabled={exportDisabled}
        onExportPng={handleExportPng}
        onExportSvg={handleExportSvg}
        onCopyImage={handleCopyImage}
      />

      <LinksDrawer
        open={linksOpen}
        links={savedLinks}
        onClose={() => setLinksOpen(false)}
        onSaveDestination={handleSaveDestination}
        onLoadLink={handleLoadLink}
        onImportLinks={handleImportLinks}
        onNotify={notify}
      />

      <PreviewModal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        payload={payload}
        destinationUrl={mode === 'dynamic' && activeDynamic ? activeDynamic.url : url}
        caption={caption}
        fgColor={fgColor}
        bgColor={bgColor}
        showLogo={showLogo}
      />

      <Toast message={toast.message} visible={toast.visible} />
    </div>
  );
}
