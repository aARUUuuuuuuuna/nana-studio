/**
 * Ultra-Silky 60/120fps Crystal-Clear Water-Ripple Trail ("水面拖尾")
 * Crisp razor-thin specular water rings + micro-droplets with ZERO milky radial haze
 * so darkroom obsidian blacks stay 100% velvety on mobile & desktop.
 */

export function initWaterRipple(canvas) {
  if (!canvas) return { toggle: () => false, isEnabled: () => false, pulse: () => {} };
  const ctx = canvas.getContext("2d");
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  let enabled = true;
  let suppressed = false;
  let w = 0;
  let h = 0;
  let raf = null;

  const ripples = [];
  const ribbon = [];
  let lastMoveTime = 0;

  function resize() {
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function addRipple(x, y, power = 1, tint = "sakura") {
    if (!enabled) return;
    ripples.push({
      x,
      y,
      r: 6 * power,
      maxR: (58 + Math.random() * 38) * power,
      life: 1,
      decay: 0.022 + Math.random() * 0.008,
      tint,
    });
    if (ripples.length > 18) ripples.shift();
  }

  function addRibbonPoint(x, y) {
    if (!enabled) return;
    ribbon.push({ x, y, life: 1 });
    if (ribbon.length > 22) ribbon.shift();
  }

  function onPointerMove(e) {
    if (!enabled || suppressed) return;
    const now = performance.now();
    addRibbonPoint(e.clientX, e.clientY);
    if (now - lastMoveTime > 58) {
      lastMoveTime = now;
      addRipple(e.clientX, e.clientY, 0.7, Math.random() > 0.45 ? "sakura" : "silver");
    }
  }

  function onPointerDown(e) {
    if (!enabled || suppressed) return;
    addRipple(e.clientX, e.clientY, 1.25, "sakura");
    setTimeout(() => addRipple(e.clientX, e.clientY, 0.9, "gold"), 95);
  }

  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("pointerdown", onPointerDown, { passive: true });
  window.addEventListener("resize", resize);

  resize();

  function render() {
    raf = requestAnimationFrame(render);
    if (document.hidden) return;
    ctx.clearRect(0, 0, w, h);
    if (!enabled && ripples.length === 0 && ribbon.length === 0) return;

    // Delicate razor-thin liquid-silver & sakura caustic trail (zero foggy washout)
    if (ribbon.length > 1) {
      for (let i = 1; i < ribbon.length; i++) {
        const prev = ribbon[i - 1];
        const curr = ribbon[i];
        const dist = Math.hypot(curr.x - prev.x, curr.y - prev.y);
        if (dist < 120) {
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(curr.x, curr.y);
          ctx.strokeStyle = `rgba(232, 168, 188, ${curr.life * 0.34})`;
          ctx.lineWidth = Math.max(0.6, curr.life * 2.2);
          ctx.lineCap = "round";
          ctx.stroke();
        }
      }
      for (let i = ribbon.length - 1; i >= 0; i--) {
        ribbon[i].life -= 0.055;
        if (ribbon[i].life <= 0) ribbon.splice(i, 1);
      }
    }

    // Crisp concentric specular water rings (pure strokes, zero foggy fill discs)
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.r += (rp.maxR - rp.r) * 0.085;
      rp.life -= rp.decay;
      if (rp.life <= 0) {
        ripples.splice(i, 1);
        continue;
      }

      const rgb =
        rp.tint === "gold"
          ? "235, 201, 138"
          : rp.tint === "silver"
          ? "218, 228, 248"
          : "232, 168, 188";

      // Primary specular ring
      ctx.strokeStyle = `rgba(${rgb}, ${rp.life * 0.44})`;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();

      // Secondary inner harmonic echo ring
      if (rp.r > 14) {
        ctx.strokeStyle = `rgba(${rgb}, ${rp.life * 0.18})`;
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r * 0.72, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  raf = requestAnimationFrame(render);

  return {
    toggle() {
      enabled = !enabled;
      if (!enabled) {
        ripples.length = 0;
        ribbon.length = 0;
        ctx.clearRect(0, 0, w, h);
      } else {
        addRipple(w * 0.5, h * 0.45, 1.3, "sakura");
      }
      return enabled;
    },
    setSuppressed(flag) {
      suppressed = Boolean(flag);
      if (suppressed) {
        ripples.length = 0;
        ribbon.length = 0;
        ctx.clearRect(0, 0, w, h);
      }
    },
    isEnabled: () => enabled,
    pulse(x = w * 0.5, y = h * 0.46) {
      addRipple(x, y, 1.35, "sakura");
      setTimeout(() => addRipple(x, y, 1.0, "gold"), 105);
    },
  };
}
