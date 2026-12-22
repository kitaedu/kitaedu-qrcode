import React, { Suspense, lazy, useEffect, useState } from 'react';
import './styles/index.css';

const Studio = lazy(() => import('./components/Studio'));
const RedirectHandler = lazy(() => import('./components/RedirectHandler'));

function isRedirectRoute() {
  if (typeof window === 'undefined') return false;
  return (window.location.hash || '').startsWith('#/r');
}

function RouteFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-6 h-6 rounded-full border-2 border-[#0099DC]/25 border-t-[#0099DC] animate-spin" />
    </div>
  );
}

export default function App() {
  const [redirecting, setRedirecting] = useState(isRedirectRoute);

  useEffect(() => {
    const syncRoute = () => setRedirecting(isRedirectRoute());
    window.addEventListener('hashchange', syncRoute);
    return () => window.removeEventListener('hashchange', syncRoute);
  }, []);

  return (
    <Suspense fallback={<RouteFallback />}>
      {redirecting ? <RedirectHandler /> : <Studio />}
    </Suspense>
  );
}
