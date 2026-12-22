const COLORS = ['#00A8E8', '#0077B3', '#18181B', '#38BDF8'];

export function burstSparks(originEl) {
  if (typeof window === 'undefined') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

  const rect = originEl?.getBoundingClientRect?.() ?? {
    left: window.innerWidth / 2,
    top: window.innerHeight - 60,
    width: 0,
    height: 0,
  };
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;

  for (let i = 0; i < 12; i += 1) {
    const dot = document.createElement('span');
    dot.className = 'spark-dot';
    const angle = (Math.PI * 2 * i) / 12 + (Math.random() - 0.5) * 0.3;
    const dist = 36 + Math.random() * 42;
    dot.style.left = `${cx}px`;
    dot.style.top = `${cy}px`;
    dot.style.background = COLORS[i % COLORS.length];
    dot.style.setProperty('--dx', `${(Math.cos(angle) * dist).toFixed(1)}px`);
    dot.style.setProperty('--dy', `${(Math.sin(angle) * dist - 14).toFixed(1)}px`);
    document.body.appendChild(dot);
    setTimeout(() => dot.remove(), 760);
  }
}
