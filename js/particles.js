/**
 * NANA V15 · Calm Ambient Stardust Field
 * Keeps only quiet floating darkroom stardust motes drifting subtly with scroll inertia
 * (removed distracting cursor ribbon & spider-web lines so the true water surface stays pure!).
 */

export function initMagneticStardust(canvas) {
  if (!canvas || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return { toggle: () => false, isEnabled: () => false };
  }
  const ctx = canvas.getContext("2d");
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  let enabled = true;
  let w = 0;
  let h = 0;
  let lastScrollY = window.scrollY;
  let scrollWind = 0;

  const COUNT = window.innerWidth >= 860 ? 38 : 22;
  const PALETTE = [
    "242, 178, 198",
    "244, 212, 146",
    "214, 226, 250",
  ];

  const motes = [];

  function seedMotes() {
    motes.length = 0;
    for (let i = 0; i < COUNT; i++) {
      motes.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.22,
        vy: -0.14 - Math.random() * 0.24,
        r: 0.8 + Math.random() * 1.5,
        rgb: PALETTE[i % PALETTE.length],
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  function resize() {
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (motes.length === 0) seedMotes();
  }

  window.addEventListener("resize", resize);
  resize();

  window.addEventListener(
    "scroll",
    () => {
      const dy = window.scrollY - lastScrollY;
      lastScrollY = window.scrollY;
      scrollWind = Math.max(-10, Math.min(10, scrollWind - dy * 0.05));
    },
    { passive: true }
  );

  function frame(nowMs) {
    requestAnimationFrame(frame);
    if (document.hidden) return;
    ctx.clearRect(0, 0, w, h);
    if (!enabled) return;

    const t = nowMs * 0.001;
    scrollWind *= 0.9;

    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      m.vx += Math.sin(t * 0.65 + m.phase) * 0.004;
      m.vy += -0.003 + scrollWind * 0.025;
      m.vx *= 0.975;
      m.vy *= 0.975;
      m.x += m.vx;
      m.y += m.vy;

      if (m.x < -16) m.x = w + 16;
      if (m.x > w + 16) m.x = -16;
      if (m.y < -16) m.y = h + 16;
      if (m.y > h + 16) m.y = -16;

      const twinkle = 0.4 + 0.6 * Math.sin(t * 2.0 + m.phase);
      const alpha = 0.22 + twinkle * 0.42;

      ctx.fillStyle = `rgba(${m.rgb}, ${alpha})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  requestAnimationFrame(frame);

  return {
    toggle() {
      enabled = !enabled;
      if (!enabled) ctx.clearRect(0, 0, w, h);
      return enabled;
    },
    isEnabled: () => enabled,
  };
}
