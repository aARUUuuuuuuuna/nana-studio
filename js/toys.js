/**
 * NANA V11 · Exhibition-Grade Interactive Art Installations (60fps + One-Click PNG Save!)
 * 1. 《只有你这样叫我》 — 800-Particle Fluid Voice Sculpture (Hover-Swirl + Mic + Save PNG)
 * 2. MÖR · 墨尔 — 6-Axis Kaleidoscope & Vertical Mongolian Silk-Light Brush (Save PNG!)
 * 3. 《另一边的窗》 — Rainy-Night Cross-City Window + Live Rain Ambience + Morse Light Beam
 * 4. 蒙古文 AI 交互圣诞树 — True 3D Rotating Spiral Star Tree + Wish Meteor Shower
 */
import {
  playBubble,
  playChime,
  playGlassPing,
  playMusicBoxArp,
  playWindowKnock,
  stopNightRain,
  toggleNightRain,
} from "./sound.js?v=12";

export function mountWorkToy(workId, container) {
  if (workId === "voice") return mountVoiceParticleSculpture(container);
  if (workId === "window") return mountRainyOtherWindow(container);
  if (workId === "mor") return mountKaleidoscopeMor(container);
  if (workId === "tree") return mount3DStarTree(container);
  return () => {};
}

function downloadCanvasPng(canvas, filename) {
  try {
    const link = document.createElement("a");
    link.download = filename;
    link.href = canvas.toDataURL("image/png");
    link.click();
  } catch {}
}

/* ==========================================================================
   1. 《只有你这样叫我》 — 800-Particle Living Voice Sculpture + Save PNG
   ========================================================================== */
function mountVoiceParticleSculpture(container) {
  container.innerHTML = `
    <div class="toy-stage toy-voice">
      <canvas class="toy-canvas"></canvas>
      <div class="toy-overlay-top">
        <span class="toy-status" id="voice-status">划过星海冲散粒子，按住蓄力爆发，或开麦让声音雕塑成形</span>
      </div>
      <div class="toy-controls">
        <button type="button" class="toy-btn is-accent" id="voice-mic-btn">🎙️ 开启麦克风轻唤</button>
        <div class="toy-btn-group">
          <button type="button" class="toy-btn" id="voice-pulse-btn">✨ 声波脉冲</button>
          <button type="button" class="toy-btn" id="voice-save-btn">📸 保存声波画</button>
        </div>
      </div>
    </div>
  `;

  const canvas = container.querySelector(".toy-canvas");
  const statusEl = container.querySelector("#voice-status");
  const micBtn = container.querySelector("#voice-mic-btn");
  const pulseBtn = container.querySelector("#voice-pulse-btn");
  const saveBtn = container.querySelector("#voice-save-btn");
  const ctx = canvas.getContext("2d");
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  let raf = null;
  let w = 400;
  let h = 340;
  let ptrX = -999;
  let ptrY = -999;
  let pressing = false;
  let energyBoost = 0;

  let micStream = null;
  let micCtx = null;
  let analyser = null;
  let freqData = null;

  const COUNT = window.innerWidth >= 860 ? 680 : 420;
  const pts = [];

  function initParticles() {
    pts.length = 0;
    const cx = w * 0.5;
    const cy = h * 0.48;
    const maxR = Math.min(w, h) * 0.36;
    for (let i = 0; i < COUNT; i++) {
      const ring = (i % 7) / 6;
      const theta = (i / COUNT) * Math.PI * 14 + ring * 1.4;
      const baseR = (0.24 + ring * 0.76) * maxR;
      pts.push({
        theta,
        baseR,
        ring,
        x: cx + Math.cos(theta) * baseR,
        y: cy + Math.sin(theta) * baseR * 0.84,
        vx: 0,
        vy: 0,
        r: 1.0 + (i % 3) * 0.55,
        color: i % 3 === 0 ? "#f4b2c8" : i % 3 === 1 ? "#f6d590" : "#cddcf8",
      });
    }
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    w = Math.max(rect.width, 280);
    h = Math.max(rect.height, 260);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    initParticles();
  }
  resize();

  function triggerWaveBurst(cx = w * 0.5, cy = h * 0.48) {
    energyBoost = 1.0;
    playMusicBoxArp();
    for (const p of pts) {
      const dx = p.x - cx;
      const dy = p.y - cy;
      const d = Math.hypot(dx, dy) || 1;
      const push = (1 - Math.min(1, d / (Math.min(w, h) * 0.6))) * 9.5;
      p.vx += (dx / d) * push;
      p.vy += (dy / d) * push;
    }
    if (statusEl) statusEl.textContent = "声波能量正在星海里扩散回响…";
  }

  const getLocal = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  let chimeTick = 0;
  const onDown = (e) => {
    pressing = true;
    const p = getLocal(e);
    ptrX = p.x;
    ptrY = p.y;
    playChime(chimeTick++);
    triggerWaveBurst(p.x, p.y);
  };
  const onMove = (e) => {
    const p = getLocal(e);
    ptrX = p.x;
    ptrY = p.y;
    if (statusEl && (pressing || e.pointerType === "mouse")) {
      statusEl.textContent = "正在把声波频率织成光影肖像…";
    }
  };
  const onLeave = () => {
    ptrX = -999;
    ptrY = -999;
    pressing = false;
  };

  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerleave", onLeave);
  window.addEventListener("pointerup", () => {
    pressing = false;
  });

  pulseBtn.addEventListener("click", () => triggerWaveBurst());
  saveBtn.addEventListener("click", () => {
    downloadCanvasPng(canvas, "NANA-voice-sculpture.png");
    if (statusEl) statusEl.textContent = "已定格保存你的专属声波肖像 PNG ✨";
  });

  micBtn.addEventListener("click", async () => {
    if (analyser) {
      stopMic();
      micBtn.textContent = "🎙️ 开启麦克风轻唤";
      if (statusEl) statusEl.textContent = "已关闭麦克风 · 划过或点击画布即可继续玩";
      return;
    }
    try {
      micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AC = window.AudioContext || window.webkitAudioContext;
      micCtx = new AC();
      const src = micCtx.createMediaStreamSource(micStream);
      analyser = micCtx.createAnalyser();
      analyser.fftSize = 128;
      src.connect(analyser);
      freqData = new Uint8Array(analyser.frequencyBinCount);
      micBtn.textContent = "⏹ 停止收声";
      if (statusEl) statusEl.textContent = "轻声唤一个名字，整片星海会随你的声线起舞…";
    } catch {
      triggerWaveBurst();
      if (statusEl) statusEl.textContent = "未开启麦克风 · 直接划过画布或点「声波脉冲」也能体验！";
    }
  });

  function stopMic() {
    micStream?.getTracks().forEach((t) => t.stop());
    micCtx?.close().catch(() => {});
    micStream = null;
    micCtx = null;
    analyser = null;
    freqData = null;
  }

  function tick(now) {
    raf = requestAnimationFrame(tick);
    const t = now * 0.001;
    energyBoost *= 0.94;

    let micEnergy = 0;
    if (analyser && freqData) {
      analyser.getByteFrequencyData(freqData);
      let s = 0;
      for (let i = 0; i < freqData.length; i++) s += freqData[i];
      micEnergy = Math.min(1, s / (freqData.length * 85));
    }
    const amp = Math.max(micEnergy, energyBoost, pressing ? 0.55 : 0);

    // Rich darkroom trail fade
    ctx.fillStyle = "rgba(6, 10, 24, 0.24)";
    ctx.fillRect(0, 0, w, h);

    const cx = w * 0.5;
    const cy = h * 0.48;

    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const ang = p.theta + t * (0.22 + (1 - p.ring) * 0.25);
      const harmonic =
        Math.sin(ang * 3 + t * 2.2) * (10 + amp * 34) +
        Math.cos(ang * 5 - t * 1.8) * (5 + amp * 16);
      const rad = p.baseR * (1 + amp * 0.28) + harmonic;
      const tx = cx + Math.cos(ang) * rad * 1.12;
      const ty = cy + Math.sin(ang) * rad * 0.84;

      // Spring back toward living acoustic portrait orbit
      p.vx += (tx - p.x) * 0.042;
      p.vy += (ty - p.y) * 0.042;

      // Cursor vortex repulsion & swirl!
      const dx = p.x - ptrX;
      const dy = p.y - ptrY;
      const dist = Math.hypot(dx, dy);
      if (dist < 95 && dist > 1) {
        const f = (1 - dist / 95) * (pressing ? 4.2 : 2.1);
        p.vx += ((dx / dist) * 0.85 - (dy / dist) * 0.52) * f;
        p.vy += ((dy / dist) * 0.85 + (dx / dist) * 0.52) * f;
      }

      p.vx *= 0.86;
      p.vy *= 0.86;
      p.x += p.vx;
      p.y += p.vy;

      ctx.fillStyle = p.color;
      ctx.globalAlpha = 0.55 + amp * 0.42;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (1 + amp * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  raf = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(raf);
    stopMic();
    canvas.removeEventListener("pointerdown", onDown);
    canvas.removeEventListener("pointermove", onMove);
    canvas.removeEventListener("pointerleave", onLeave);
  };
}

/* ==========================================================================
   2. MÖR · 墨尔 — 6-Axis Kaleidoscope Silk-Light Brush + Save Wallpaper PNG!
   ========================================================================== */
function mountKaleidoscopeMor(container) {
  const PIGMENTS = [
    { name: "樱花粉", color: "#f2a4be" },
    { name: "暖琥珀", color: "#f6d284" },
    { name: "月光银", color: "#d4e2ff" },
    { name: "极光青", color: "#7ce4dc" },
    { name: "紫罗兰", color: "#c29dff" },
  ];
  let currentColor = PIGMENTS[0].color;
  let symmetry = 6; // 6-axis mandala kaleidoscope by default — ANY scribble looks jaw-dropping!
  let strokeCount = 0;

  container.innerHTML = `
    <div class="toy-stage toy-mor">
      <canvas class="toy-canvas"></canvas>
      <div class="toy-overlay-top">
        <span class="toy-status" id="mor-status">在暗夜画布随手划两笔，实时绽放 6 轴流光万花筒</span>
      </div>
      <div class="toy-controls">
        <div class="pigment-row">
          ${PIGMENTS.map(
            (p, idx) =>
              `<button type="button" class="pigment-dot${idx === 0 ? " is-active" : ""}" data-color="${p.color}" aria-label="${p.name}" style="--dot:${p.color}"></button>`
          ).join("")}
        </div>
        <div class="toy-btn-group">
          <button type="button" class="toy-btn is-accent" id="mor-sym-btn">✦ 6 轴万花筒</button>
          <button type="button" class="toy-btn" id="mor-save-btn">📸 存壁纸</button>
          <button type="button" class="toy-btn" id="mor-clear-btn">清空</button>
        </div>
      </div>
    </div>
  `;

  const canvas = container.querySelector(".toy-canvas");
  const statusEl = container.querySelector("#mor-status");
  const symBtn = container.querySelector("#mor-sym-btn");
  const saveBtn = container.querySelector("#mor-save-btn");
  const clearBtn = container.querySelector("#mor-clear-btn");
  const ctx = canvas.getContext("2d");
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  let w = 400;
  let h = 340;
  let drawing = false;
  let lastPt = null;
  let raf = null;
  const embers = [];

  function paintBase() {
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#060b1a";
    ctx.fillRect(0, 0, w, h);
    // Faint geometric darkroom guide circle
    ctx.strokeStyle = "rgba(232, 168, 188, 0.08)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.5, Math.min(w, h) * 0.34, 0, Math.PI * 2);
    ctx.stroke();
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    w = Math.max(rect.width, 280);
    h = Math.max(rect.height, 260);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paintBase();
  }
  resize();

  container.querySelectorAll(".pigment-dot").forEach((dot) => {
    dot.addEventListener("click", () => {
      container.querySelectorAll(".pigment-dot").forEach((d) => d.classList.remove("is-active"));
      dot.classList.add("is-active");
      currentColor = dot.dataset.color;
      playBubble();
    });
  });

  const SYM_MODES = [
    { n: 6, label: "✦ 6 轴万花筒" },
    { n: 2, label: "✦ 垂坠双镜" },
    { n: 1, label: "✦ 自由光笔" },
  ];
  let symIdx = 0;
  symBtn.addEventListener("click", () => {
    symIdx = (symIdx + 1) % SYM_MODES.length;
    symmetry = SYM_MODES[symIdx].n;
    symBtn.textContent = SYM_MODES[symIdx].label;
    playGlassPing(0.5);
  });

  saveBtn.addEventListener("click", () => {
    downloadCanvasPng(canvas, "NANA-MOR-light-art.png");
    statusEl.textContent = "已把你画的流光墨尔保存成 PNG 壁纸 ✨";
  });

  clearBtn.addEventListener("click", () => {
    strokeCount = 0;
    embers.length = 0;
    paintBase();
    statusEl.textContent = "画布已重置 · 随手划两笔就能生成对称流光画";
  });

  function drawSymmetricStroke(x1, y1, x2, y2) {
    const cx = w * 0.5;
    const cy = h * 0.5;
    const dx1 = x1 - cx;
    const dy1 = y1 - cy;
    const dx2 = x2 - cx;
    const dy2 = y2 - cy;
    const speed = Math.hypot(x2 - x1, y2 - y1);
    const lw = Math.max(1.6, Math.min(6.5, 6.2 - speed * 0.08));

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = currentColor;
    ctx.lineCap = "round";
    ctx.shadowColor = currentColor;
    ctx.shadowBlur = 14;

    for (let k = 0; k < symmetry; k++) {
      const ang = (k / symmetry) * Math.PI * 2;
      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);

      const rx1 = cx + dx1 * cosA - dy1 * sinA;
      const ry1 = cy + dx1 * sinA + dy1 * cosA;
      const rx2 = cx + dx2 * cosA - dy2 * sinA;
      const ry2 = cy + dx2 * sinA + dy2 * cosA;

      ctx.globalAlpha = 0.72;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(rx1, ry1);
      ctx.lineTo(rx2, ry2);
      ctx.stroke();

      // Mirror twin for mandala perfection
      if (symmetry > 1) {
        const mx1 = cx - dx1 * cosA - dy1 * sinA;
        const my1 = cy - dx1 * sinA + dy1 * cosA;
        const mx2 = cx - dx2 * cosA - dy2 * sinA;
        const my2 = cy - dx2 * sinA + dy2 * cosA;
        ctx.beginPath();
        ctx.moveTo(mx1, my1);
        ctx.lineTo(mx2, my2);
        ctx.stroke();
      }

      if (Math.random() > 0.65) {
        embers.push({
          x: rx2,
          y: ry2,
          vx: (Math.random() - 0.5) * 0.9,
          vy: 0.3 + Math.random() * 0.7,
          r: 1.0 + Math.random() * 1.4,
          life: 0.85,
          color: currentColor,
        });
      }
    }
    ctx.restore();
  }

  const getPos = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  canvas.addEventListener("pointerdown", (e) => {
    drawing = true;
    lastPt = getPos(e);
    strokeCount++;
    playChime(strokeCount, 0.06);
    drawSymmetricStroke(lastPt.x, lastPt.y, lastPt.x + 1, lastPt.y + 1);
    statusEl.textContent = `已织入第 ${strokeCount} 道流光留痕 · 点「存壁纸」可带走`;
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!drawing || !lastPt) return;
    const p = getPos(e);
    drawSymmetricStroke(lastPt.x, lastPt.y, p.x, p.y);
    lastPt = p;
  });
  const onUp = () => {
    drawing = false;
    lastPt = null;
  };
  window.addEventListener("pointerup", onUp);

  function loop() {
    raf = requestAnimationFrame(loop);
    if (embers.length === 0) return;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = embers.length - 1; i >= 0; i--) {
      const em = embers[i];
      em.x += em.vx;
      em.y += em.vy;
      em.life -= 0.025;
      if (em.life <= 0) {
        embers.splice(i, 1);
        continue;
      }
      ctx.fillStyle = em.color;
      ctx.globalAlpha = em.life * 0.45;
      ctx.beginPath();
      ctx.arc(em.x, em.y, em.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  raf = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("pointerup", onUp);
  };
}

/* ==========================================================================
   3. 《另一边的窗》 — Rainy-Night Cross-City Window + Live Rain Sound + Morse Light
   ========================================================================== */
function mountRainyOtherWindow(container) {
  const REPLIES = [
    "叩叩——远方的窗也亮了：「我也刚好还没睡。」",
    "叩叩——另一座城回信：「收到你的晚安微光了。」",
    "叩叩——窗灯闪了两下：「今晚雨挺轻，记得早点休息。」",
    "叩叩——远处回敲了一声：「亮一下灯，就知道你想我了。」",
  ];
  let replyIdx = 0;
  let pendingTimer = null;
  let raf = null;

  container.innerHTML = `
    <div class="toy-stage toy-window">
      <canvas class="toy-canvas rain-bg-canvas"></canvas>
      <div class="window-sky">
        <button type="button" class="mini-arch-win is-local" id="win-local">
          <div class="arch-pane"></div>
          <span>你这边的窗</span>
        </button>

        <div class="window-signal-track" aria-hidden="true">
          <span class="signal-spark" id="signal-spark"></span>
        </div>

        <div class="mini-arch-win is-remote" id="win-remote">
          <div class="arch-pane"></div>
          <span>另一座城的窗</span>
        </div>
      </div>

      <p class="window-reply" id="window-reply">轻敲左窗发送跨城微光，或打开雨夜白噪音听一听…</p>

      <div class="toy-controls">
        <button type="button" class="toy-btn is-accent" id="win-knock-btn">叩叩 · 敲亮远方的窗</button>
        <button type="button" class="toy-btn" id="win-rain-btn">🌧️ 雨夜白噪音</button>
      </div>
    </div>
  `;

  const rainCanvas = container.querySelector(".rain-bg-canvas");
  const rCtx = rainCanvas.getContext("2d");
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let rw = 360;
  let rh = 300;
  let rainActive = false;

  const drops = Array.from({ length: 48 }, () => ({
    x: Math.random() * 500,
    y: Math.random() * 400,
    len: 10 + Math.random() * 14,
    vy: 2.5 + Math.random() * 3.5,
  }));

  function resizeRain() {
    const rect = rainCanvas.getBoundingClientRect();
    rw = Math.max(rect.width, 280);
    rh = Math.max(rect.height, 260);
    rainCanvas.width = Math.round(rw * dpr);
    rainCanvas.height = Math.round(rh * dpr);
    rCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeRain();

  function drawRain() {
    raf = requestAnimationFrame(drawRain);
    rCtx.clearRect(0, 0, rw, rh);
    rCtx.strokeStyle = rainActive ? "rgba(180, 206, 245, 0.28)" : "rgba(180, 206, 245, 0.12)";
    rCtx.lineWidth = 1;
    for (const d of drops) {
      d.y += d.vy * (rainActive ? 1.8 : 0.7);
      d.x -= 0.45;
      if (d.y > rh) {
        d.y = -20;
        d.x = Math.random() * (rw + 40);
      }
      rCtx.beginPath();
      rCtx.moveTo(d.x, d.y);
      rCtx.lineTo(d.x - 2, d.y + d.len);
      rCtx.stroke();
    }
  }
  raf = requestAnimationFrame(drawRain);

  const localWin = container.querySelector("#win-local");
  const remoteWin = container.querySelector("#win-remote");
  const spark = container.querySelector("#signal-spark");
  const replyEl = container.querySelector("#window-reply");
  const knockBtn = container.querySelector("#win-knock-btn");
  const rainBtn = container.querySelector("#win-rain-btn");

  function triggerKnock() {
    playWindowKnock(0.95);
    localWin.classList.remove("is-lit");
    void localWin.offsetWidth;
    localWin.classList.add("is-lit");

    spark.classList.remove("is-flying");
    void spark.offsetWidth;
    spark.classList.add("is-flying");
    replyEl.textContent = "微光正穿过夜雨飞向另一座城…";

    clearTimeout(pendingTimer);
    pendingTimer = setTimeout(() => {
      playChime(3, 0.08);
      remoteWin.classList.remove("is-lit");
      void remoteWin.offsetWidth;
      remoteWin.classList.add("is-lit");
      replyEl.textContent = REPLIES[replyIdx % REPLIES.length];
      replyIdx++;
    }, 1020);
  }

  localWin.addEventListener("click", triggerKnock);
  knockBtn.addEventListener("click", triggerKnock);
  rainBtn.addEventListener("click", () => {
    rainActive = toggleNightRain();
    rainBtn.classList.toggle("is-accent", rainActive);
    rainBtn.textContent = rainActive ? "🌧️ 雨声播放中" : "🌧️ 雨夜白噪音";
  });

  return () => {
    clearTimeout(pendingTimer);
    cancelAnimationFrame(raf);
    stopNightRain();
  };
}

/* ==========================================================================
   4. 蒙古文 AI 交互圣诞树 — True 3D Rotating Spiral Star Tree + Meteor Shower
   ========================================================================== */
function mount3DStarTree(container) {
  container.innerHTML = `
    <div class="toy-stage toy-tree">
      <canvas class="toy-canvas"></canvas>
      <div class="toy-overlay-top">
        <span class="toy-status" id="tree-status">划过树冠点亮 3D 旋转星火，拖动可加速旋转</span>
      </div>
      <div class="toy-controls">
        <button type="button" class="toy-btn is-accent" id="tree-meteor-btn">🌠 召唤许愿流星雨</button>
        <button type="button" class="toy-btn" id="tree-save-btn">📸 保存许愿树</button>
      </div>
    </div>
  `;

  const canvas = container.querySelector(".toy-canvas");
  const statusEl = container.querySelector("#tree-status");
  const meteorBtn = container.querySelector("#tree-meteor-btn");
  const saveBtn = container.querySelector("#tree-save-btn");
  const ctx = canvas.getContext("2d");
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  let w = 400;
  let h = 340;
  let raf = null;
  let rotAngle = 0;
  let rotVel = 0.012;
  let litCount = 24;

  const nodes = [];
  const meteors = [];
  const snow = [];

  function buildTree() {
    nodes.length = 0;
    const total = 220;
    for (let i = 0; i < total; i++) {
      const p = i / total;
      nodes.push({
        p,
        theta: p * Math.PI * 16 + (i % 3) * 0.4,
        radius: p * Math.min(w * 0.3, 118),
        yNorm: 0.14 + p * 0.72,
        lit: i < 24 ? 1 : 0.14,
        pink: i % 4 === 0,
        size: 1.5 + (1 - p * 0.35) * 1.8,
        phase: Math.random() * Math.PI * 2,
        sx: 0,
        sy: 0,
      });
    }
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    w = Math.max(rect.width, 280);
    h = Math.max(rect.height, 260);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildTree();
  }
  resize();

  let chimeStep = 0;
  function igniteNear(x, y) {
    let newly = 0;
    for (const n of nodes) {
      if (Math.hypot(n.sx - x, n.sy - y) < 42) {
        if (n.lit < 0.7) newly++;
        n.lit = 1;
      }
    }
    if (newly > 0) {
      litCount = Math.min(nodes.length, litCount + newly);
      playChime(chimeStep++, 0.055);
      statusEl.textContent = `已亲手点亮 ${litCount} / ${nodes.length} 颗立体星火 ✨`;
    }
  }

  let dragging = false;
  let lastX = 0;
  canvas.addEventListener("pointerdown", (e) => {
    dragging = true;
    lastX = e.clientX;
    const r = canvas.getBoundingClientRect();
    igniteNear(e.clientX - r.left, e.clientY - r.top);
  });
  canvas.addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    if (dragging) {
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      rotVel = Math.max(-0.12, Math.min(0.12, rotVel + dx * 0.0018));
      igniteNear(e.clientX - r.left, e.clientY - r.top);
    } else if (e.pointerType === "mouse") {
      igniteNear(e.clientX - r.left, e.clientY - r.top);
    }
  });
  const onUp = () => {
    dragging = false;
  };
  window.addEventListener("pointerup", onUp);

  meteorBtn.addEventListener("click", () => {
    playMusicBoxArp();
    rotVel = 0.065;
    for (const n of nodes) {
      n.lit = 1;
      if (Math.random() > 0.6) {
        snow.push({
          x: n.sx,
          y: n.sy,
          vx: (Math.random() - 0.5) * 1.4,
          vy: 0.7 + Math.random() * 1.5,
          r: 1.1 + Math.random() * 1.5,
          life: 1,
        });
      }
    }
    for (let m = 0; m < 6; m++) {
      meteors.push({
        x: Math.random() * w * 0.7 + w * 0.25,
        y: Math.random() * h * 0.28,
        vx: -(6 + Math.random() * 5),
        vy: 3.5 + Math.random() * 3,
        life: 1,
      });
    }
    statusEl.textContent = "整棵 3D 星火树已点亮 · 流星雨降临 🌠";
  });

  saveBtn.addEventListener("click", () => {
    downloadCanvasPng(canvas, "NANA-3d-star-tree.png");
    statusEl.textContent = "已保存你的冬夜星火树 PNG ✨";
  });

  function draw(now) {
    raf = requestAnimationFrame(draw);
    const t = now * 0.001;
    rotAngle += rotVel;
    rotVel += (0.011 - rotVel) * 0.03;

    ctx.fillStyle = "rgba(6, 10, 24, 0.34)";
    ctx.fillRect(0, 0, w, h);

    // Shooting meteors
    for (let i = meteors.length - 1; i >= 0; i--) {
      const m = meteors[i];
      m.x += m.vx;
      m.y += m.vy;
      m.life -= 0.024;
      if (m.life <= 0) {
        meteors.splice(i, 1);
        continue;
      }
      const g = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * 7, m.y - m.vy * 7);
      g.addColorStop(0, `rgba(255, 244, 214, ${m.life})`);
      g.addColorStop(1, "transparent");
      ctx.strokeStyle = g;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(m.x - m.vx * 7, m.y - m.vy * 7);
      ctx.stroke();
    }

    // Project 3D spiral star nodes & depth-sort back-to-front
    const projected = nodes.map((n) => {
      const a = n.theta + rotAngle;
      const x3d = Math.cos(a) * n.radius;
      const z3d = Math.sin(a) * n.radius;
      const persp = 320 / (320 + z3d);
      n.sx = w * 0.5 + x3d * persp;
      n.sy = h * n.yNorm + z3d * 0.14;
      return { n, z3d, persp };
    });
    projected.sort((a, b) => b.z3d - a.z3d);

    for (const { n, persp } of projected) {
      const pulse = 0.72 + 0.28 * Math.sin(t * 2.8 + n.phase);
      const a = n.lit * pulse * Math.max(0.45, Math.min(1.2, persp));
      const rad = n.size * persp;

      if (n.lit > 0.5) {
        const g = ctx.createRadialGradient(n.sx, n.sy, 0, n.sx, n.sy, rad * 4.6);
        g.addColorStop(
          0,
          n.pink ? `rgba(242, 168, 194, ${a * 0.75})` : `rgba(246, 212, 142, ${a * 0.82})`
        );
        g.addColorStop(1, "transparent");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(n.sx, n.sy, rad * 4.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = n.pink
        ? `rgba(255, 210, 226, ${Math.max(0.18, a)})`
        : `rgba(255, 236, 188, ${Math.max(0.18, a)})`;
      ctx.beginPath();
      ctx.arc(n.sx, n.sy, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crown star on top
    ctx.save();
    ctx.fillStyle = "#ffe59c";
    ctx.shadowColor = "#ffd475";
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.12, 4.5 + Math.sin(t * 4) * 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    for (let i = snow.length - 1; i >= 0; i--) {
      const s = snow[i];
      s.x += s.vx + Math.sin(t * 2 + i) * 0.25;
      s.y += s.vy;
      s.life -= 0.012;
      if (s.life <= 0 || s.y > h) {
        snow.splice(i, 1);
        continue;
      }
      ctx.fillStyle = `rgba(255, 238, 204, ${s.life})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  raf = requestAnimationFrame(draw);

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("pointerup", onUp);
  };
}
