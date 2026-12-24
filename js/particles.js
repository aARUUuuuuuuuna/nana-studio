/**
 * NANA V10 · Interactive Magnetic Stardust & Gossamer Constellation Field
 * Alive from millisecond 0: 54 floating sakura/gold/silver light motes swirl organically
 * around NANA, accelerate & orbit gently toward the user's cursor/finger, connect with
 * whisper-thin starlight threads, and stream physically with page scroll velocity!
 * Pure transparent clearRect overlay — ZERO milky haze, ZERO scroll blocking.
 */

export function initMagneticStardust(canvas) {
  if (!canvas) return { toggle: () => false, isEnabled: () => false };
  const ctx = canvas.getContext("2d");
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  let enabled = true;
  let w = 0;
  let h = 0;
  let ptrX = -9999;
  let ptrY = -9999;
  let ptrActive = false;
  let lastScrollY = window.scrollY;
  let scrollWind = 0;

  const COUNT = window.innerWidth >= 860 ? 54 : 30;
  const PALETTE = [
    "242, 178, 198", // sakura pink
    "244, 212, 146", // warm moonlight gold
    "214, 226, 250", // liquid chrome silver
  ];

  const motes = [];
  const trail = [];

  function seedMotes() {
    motes.length = 0;
    for (let i = 0; i < COUNT; i++) {
      motes.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.35,
        vy: -0.18 - Math.random() * 0.32,
        r: 0.9 + Math.random() * 1.9,
        rgb: PALETTE[i % PALETTE.length],
        phase: Math.random() * Math.PI * 2,
        orbitDir: i % 2 === 0 ? 1 : -1,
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
    "pointermove",
    (e) => {
      ptrX = e.clientX;
      ptrY = e.clientY;
      ptrActive = true;
      if (enabled) {
        trail.push({ x: e.clientX, y: e.clientY, life: 1 });
        if (trail.length > 20) trail.shift();
      }
    },
    { passive: true }
  );

  window.addEventListener(
    "pointerdown",
    (e) => {
      ptrX = e.clientX;
      ptrY = e.clientY;
      ptrActive = true;
      if (!enabled) return;
      // Gentle outward stardust burst impulse at tap point
      for (const m of motes) {
        const dx = m.x - e.clientX;
        const dy = m.y - e.clientY;
        const d = Math.hypot(dx, dy);
        if (d < 160 && d > 1) {
          const push = (1 - d / 160) * 3.4;
          m.vx += (dx / d) * push;
          m.vy += (dy / d) * push;
        }
      }
    },
    { passive: true }
  );

  window.addEventListener(
    "pointerleave",
    () => {
      ptrActive = false;
    },
    { passive: true }
  );

  window.addEventListener(
    "scroll",
    () => {
      const dy = window.scrollY - lastScrollY;
      lastScrollY = window.scrollY;
      scrollWind = Math.max(-14, Math.min(14, scrollWind - dy * 0.08));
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

    // 1. Delicate vanishing cursor silk-light filament
    if (trail.length > 1) {
      for (let i = 1; i < trail.length; i++) {
        const a = trail[i - 1];
        const b = trail[i];
        const dist = Math.hypot(b.x - a.x, b.y - a.y);
        if (dist < 130) {
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = `rgba(238, 178, 198, ${b.life * 0.34})`;
          ctx.lineWidth = Math.max(0.5, b.life * 2.0);
          ctx.lineCap = "round";
          ctx.stroke();
        }
      }
      for (let i = trail.length - 1; i >= 0; i--) {
        trail[i].life -= 0.055;
        if (trail[i].life <= 0) trail.splice(i, 1);
      }
    }

    // 2. Magnetic floating stardust motes + gossamer threads near cursor
    const interactRadius = window.innerWidth >= 860 ? 185 : 135;

    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];

      // Ambient organic drift + scroll-wind inertia
      m.vx += Math.sin(t * 0.8 + m.phase) * 0.008;
      m.vy += -0.004 + scrollWind * 0.035;

      if (ptrActive) {
        const dx = ptrX - m.x;
        const dy = ptrY - m.y;
        const dist = Math.hypot(dx, dy);
        if (dist < interactRadius && dist > 6) {
          const pull = (1 - dist / interactRadius) * 0.24;
          // Combine gentle magnetic attraction + graceful orbital swirl around cursor!
          const nx = dx / dist;
          const ny = dy / dist;
          m.vx += (nx * 0.55 - ny * m.orbitDir * 0.72) * pull;
          m.vy += (ny * 0.55 + nx * m.orbitDir * 0.72) * pull;

          // Gossamer constellation filament linking mote to cursor
          const lineAlpha = (1 - dist / interactRadius) * 0.24;
          ctx.strokeStyle = `rgba(${m.rgb}, ${lineAlpha})`;
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.moveTo(m.x, m.y);
          ctx.lineTo(ptrX, ptrY);
          ctx.stroke();
        }
      }

      // Smooth viscous damping
      m.vx *= 0.965;
      m.vy *= 0.965;
      m.x += m.vx;
      m.y += m.vy;

      // Wrap seamlessly around viewport edges
      if (m.x < -16) m.x = w + 16;
      if (m.x > w + 16) m.x = -16;
      if (m.y < -16) m.y = h + 16;
      if (m.y > h + 16) m.y = -16;

      const twinkle = 0.45 + 0.55 * Math.sin(t * 2.4 + m.phase);
      const alpha = 0.28 + twinkle * 0.52;

      // Crisp starlight core
      ctx.fillStyle = `rgba(${m.rgb}, ${alpha})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();

      // Tiny soft halo on brightest motes
      if (m.r > 1.7) {
        ctx.fillStyle = `rgba(${m.rgb}, ${alpha * 0.22})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r * 3.0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  requestAnimationFrame(frame);

  return {
    toggle() {
      enabled = !enabled;
      if (!enabled) {
        trail.length = 0;
        ctx.clearRect(0, 0, w, h);
      }
      return enabled;
    },
    isEnabled: () => enabled,
  };
}
