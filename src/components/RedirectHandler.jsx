import React, { useEffect, useState } from 'react';
import { fetchDynamicQr, incrementScanCount } from '../services/dynamicQrService';
import { LOGO_URL } from '../utils/qrEngine';
import { sanitizeHttpUrl } from '../utils/validators';

function extractRedirectId() {
  const searchParams = new URLSearchParams(window.location.search);
  const direct = searchParams.get('id');
  if (direct) return direct;

  const hash = window.location.hash || '';
  const queryIndex = hash.indexOf('?');
  if (queryIndex !== -1) {
    const hashParams = new URLSearchParams(hash.slice(queryIndex + 1));
    return hashParams.get('id');
  }
  return null;
}

export default function RedirectHandler() {
  const [status, setStatus] = useState('loading');
  const [destination, setDestination] = useState('');

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      const id = extractRedirectId();
      if (!id) {
        await Promise.resolve();
        if (!cancelled) setStatus('error');
        return;
      }

      try {
        const record = await fetchDynamicQr(id);
        if (cancelled) return;

        if (!record || record.invalid) {
          setStatus('error');
          return;
        }

        const safe = sanitizeHttpUrl(record.url);
        if (!safe.ok) {
          setStatus('error');
          return;
        }

        setDestination(safe.url);
        setStatus('redirecting');

        // Best-effort metric bump with short timeout so mobile redirects stay snappy
        await incrementScanCount(record.id);
        if (!cancelled) {
          window.location.replace(safe.url);
        }
      } catch {
        if (!cancelled) setStatus('error');
      }
    };

    run();
    return () => {
      cancelled = true;
    };
  }, []);

  if (status === 'error') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
        <div className="paper-stage w-full max-w-sm rounded-[28px] bg-white p-8 space-y-5">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-[#F5F2EB] border border-black/10 p-1.5 flex items-center justify-center">
            <img src={LOGO_URL} alt="KITA Edu" className="w-full h-full object-contain" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-editorial text-2xl text-[#18181B]">Link unavailable</h1>
            <p className="text-sm text-zinc-500">This QR code is invalid or no longer active.</p>
          </div>
          <a
            href={import.meta.env.BASE_URL}
            className="spring press inline-flex items-center justify-center px-6 py-2.5 rounded-full bg-[#18181B] hover:bg-[#0077B3] text-white text-xs font-semibold"
          >
            Back to KITA QR
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
      <div className="paper-stage w-full max-w-xs rounded-[28px] bg-white p-7 space-y-4">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-[#FAF8F4] border border-black/10 p-2 relative overflow-hidden flex items-center justify-center">
          <img src={LOGO_URL} alt="KITA Edu" className="w-full h-full object-contain opacity-90" />
          <div className="scan-beam" aria-hidden="true" />
        </div>
        <div className="font-editorial text-xl text-[#18181B]">Redirecting...</div>
        {destination && (
          <div className="px-3 py-2 rounded-xl bg-[#F5F2EB] text-xs font-mono text-zinc-700 truncate">
            {destination}
          </div>
        )}
      </div>
    </div>
  );
}
