/**
 * 4 Playable Interactive Miniature Prototypes for NANA's Works (60fps Mobile-First)
 * Each mount returns a clean destroy() callback so zero background CPU runs when closed.
 */
import { playBubble, playChime, playMusicBoxArp, playWindowKnock } from "./sound.js";

export function mountWorkToy(workId, container) {
  if (workId === "voice") return mountVoicePortrait(container);
  if (workId === "window") return mountOtherWindow(container);
  if (workId === "mor") return mountMorInk(container);
  if (workId === "tree") return mountLightTree(container);
  return () => {};
}

/* ==========================================================================
   1. 《只有你这样叫我》 — Real Mic + Touch Voice-Wave Light Portrait
   ========================================================================== */
function mountVoicePortrait(container) {
  container.innerHTML = `
    <div class="toy-stage toy-voice">
      <canvas class="toy-canvas"></canvas>
      <div class="toy-overlay-top">
        <span class="toy-status" id="voice-status">鼠标划过或轻按画布立刻生波，也可开麦轻唤</span>
      </div>
      <div class="toy-controls">
        <button type="button" class="toy-btn is-accent" id="voice-mic-btn">🎙️ 开启麦克风轻唤</button>
        <button type="button" class="toy-btn" id="voice-clear-btn">重置画布</button>
      </div>
    </div>
  `;

  const canvas = container.querySelector(".toy-canvas");
  const statusEl = container.querySelector("#voice-status");
  const micBtn = container.querySelector("#voice-mic-btn");
  const clearBtn = container.querySelector("#voice-clear-btn");
  const ctx = canvas.getContext("2d");

  let raf = null;
  let w = 0;
  let h = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let pressing = false;
  let pressX = 0.5;
  let pressY = 0.5;
  let micStream = null;
  let micCtx = null;
  let analyser = null;
  let freqData = null;
  const rings = [];

  function resize() {
    const rect = canvas.getBoundingClientRect();
    w = Math.max(rect.width, 260);
    h = Math.max(rect.height, 220);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();

  function addVoiceBloom(energy, cx = w * 0.5, cy = h * 0.48) {
    rings.push({
      x: cx,
      y: cy,
      r: 14 + energy * 18,
      maxR: 55 + energy * 115,
      energy,
      life: 1,
      hue: Math.random() > 0.45 ? "sakura" : "gold",
      seed: Math.random() * 10,
    });
    if (rings.length > 28) rings.shift();
  }

  let chimeTick = 0;
  const onDown = (e) => {
    pressing = true;
    const r = canvas.getBoundingClientRect();
    pressX = (e.clientX - r.left) / r.width;
    pressY = (e.clientY - r.top) / r.height;
    playChime(chimeTick++);
    addVoiceBloom(0.85, pressX * w, pressY * h);
    if (statusEl) statusEl.textContent = "正在把声波频率织成光影肖像…";
  };
  let lastHoverBloom = 0;
  const onMove = (e) => {
    const r = canvas.getBoundingClientRect();
    pressX = (e.clientX - r.left) / r.width;
    pressY = (e.clientY - r.top) / r.height;
    const now = performance.now();
    if (!pressing && e.pointerType === "mouse" && now - lastHoverBloom > 110) {
      lastHoverBloom = now;
      addVoiceBloom(0.55, pressX * w, pressY * h);
      if (statusEl) statusEl.textContent = "正在把声波频率织成光影肖像…";
    }
  };
  const onUp = () => {
    pressing = false;
  };

  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);

  micBtn.addEventListener("click", async () => {
    if (analyser) {
      stopMic();
      micBtn.textContent = "🎙️ 开启麦克风轻唤";
      if (statusEl) statusEl.textContent = "已关闭麦克风 · 也可直接按住画布发声";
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
      if (statusEl) statusEl.textContent = "对着手机轻喊一声名字，看声波绽放…";
    } catch {
      if (statusEl) statusEl.textContent = "当前环境未授权麦克风，直接按住/滑动暗夜画布即可体验！";
      playMusicBoxArp();
      addVoiceBloom(0.95);
    }
  });

  clearBtn.addEventListener("click", () => {
    rings.length = 0;
    if (statusEl) statusEl.textContent = "画布已清空 · 按住屏幕或开麦再唤一次";
  });

  function stopMic() {
    micStream?.getTracks().forEach((t) => t.stop());
    micCtx?.close().catch(() => {});
    micStream = null;
    micCtx = null;
    analyser = null;
    freqData = null;
  }

  // Seed one gentle breathing pulse on open
  addVoiceBloom(0.55);

  let frame = 0;
  function tick(now) {
    raf = requestAnimationFrame(tick);
    const t = now * 0.001;
    frame++;

    ctx.fillStyle = "rgba(7, 11, 24, 0.16)";
    ctx.fillRect(0, 0, w, h);

    let liveEnergy = 0;
    if (analyser && freqData) {
      analyser.getByteFrequencyData(freqData);
      let sum = 0;
      for (let i = 0; i < freqData.length; i++) sum += freqData[i];
      liveEnergy = Math.min(1, sum / (freqData.length * 95));
      if (liveEnergy > 0.12 && frame % 4 === 0) {
        addVoiceBloom(liveEnergy);
      }
    } else if (pressing && frame % 5 === 0) {
      liveEnergy = 0.65 + 0.25 * Math.sin(t * 5);
      addVoiceBloom(liveEnergy, pressX * w, pressY * h);
    }

    // Center living acoustic wave ribbon
    ctx.save();
    ctx.beginPath();
    for (let x = 16; x <= w - 16; x += 4) {
      const norm = (x - w * 0.5) / (w * 0.42);
      const env = Math.exp(-norm * norm * 2.5);
      const amp = (8 + liveEnergy * 46) * env;
      const y = h * 0.48 + Math.sin(x * 0.06 + t * 4.2) * amp * Math.cos(x * 0.02 - t * 2);
      if (x === 16) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = "rgba(232, 168, 188, 0.72)";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();

    // Blooming organic vocal-silhouette rings
    for (let i = rings.length - 1; i >= 0; i--) {
      const rg = rings[i];
      rg.r += (rg.maxR - rg.r) * 0.035;
      rg.life -= 0.008;
      if (rg.life <= 0) {
        rings.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.beginPath();
      const pts = 64;
      for (let p = 0; p <= pts; p++) {
        const a = (p / pts) * Math.PI * 2;
        const wobble =
          Math.sin(a * 5 + t * 2.4 + rg.seed) * (5 + rg.energy * 14) +
          Math.cos(a * 3 - t * 1.6) * 4;
        const rad = rg.r + wobble;
        const px = rg.x + Math.cos(a) * rad * 1.05;
        const py = rg.y + Math.sin(a) * rad * 0.85;
        if (p === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.strokeStyle =
        rg.hue === "sakura"
          ? `rgba(232, 168, 188, ${rg.life * 0.58})`
          : `rgba(235, 201, 138, ${rg.life * 0.52})`;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }
  }
  raf = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(raf);
    stopMic();
    canvas.removeEventListener("pointerdown", onDown);
    canvas.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
  };
}

/* ==========================================================================
   2. 《另一边的窗》 — Cross-City Window Knock & Remote Light Response
   ========================================================================== */
function mountOtherWindow(container) {
  const REPLIES = [
    "叩叩——远方的窗也亮了：「我也刚好还没睡。」",
    "叩叩——另一座城回信：「收到你的晚安微光了。」",
    "叩叩——窗灯闪了两下：「今晚风挺轻，记得早点休息。」",
    "叩叩——远处回敲了一声：「亮一下灯，就知道你想我了。」",
  ];
  let replyIdx = 0;
  let pendingTimer = null;

  container.innerHTML = `
    <div class="toy-stage toy-window">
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

      <p class="window-reply" id="window-reply">轻敲左边「你这边的窗」，等一秒看远方回应…</p>

      <div class="toy-controls">
        <button type="button" class="toy-btn is-accent" id="win-knock-btn">叩叩 · 敲一敲窗</button>
      </div>
    </div>
  `;

  const localWin = container.querySelector("#win-local");
  const remoteWin = container.querySelector("#win-remote");
  const spark = container.querySelector("#signal-spark");
  const replyEl = container.querySelector("#window-reply");
  const knockBtn = container.querySelector("#win-knock-btn");

  function triggerKnock() {
    playWindowKnock();
    localWin.classList.remove("is-lit");
    void localWin.offsetWidth;
    localWin.classList.add("is-lit");

    spark.classList.remove("is-flying");
    void spark.offsetWidth;
    spark.classList.add("is-flying");
    replyEl.textContent = "微光正在穿过夜空飞向另一座城…";

    clearTimeout(pendingTimer);
    pendingTimer = setTimeout(() => {
      playChime(3);
      remoteWin.classList.remove("is-lit");
      void remoteWin.offsetWidth;
      remoteWin.classList.add("is-lit");
      replyEl.textContent = REPLIES[replyIdx % REPLIES.length];
      replyIdx++;
    }, 1050);
  }

  localWin.addEventListener("click", triggerKnock);
  knockBtn.addEventListener("click", triggerKnock);

  return () => {
    clearTimeout(pendingTimer);
  };
}

/* ==========================================================================
   3. MÖR · 墨尔 — Pigment-Dyed Calligraphic Vertical Trace Canvas
   ========================================================================== */
function mountMorInk(container) {
  const PIGMENTS = [
    { name: "樱花粉", color: "#e8a8bc" },
    { name: "暖琥珀", color: "#ebc98a" },
    { name: "月光银", color: "#cfd8ef" },
    { name: "藏青蓝", color: "#6c89d6" },
  ];
  let currentColor = PIGMENTS[0].color;
  let strokeCount = 0;

  container.innerHTML = `
    <div class="toy-stage toy-mor">
      <canvas class="toy-canvas"></canvas>
      <div class="toy-overlay-top">
        <span class="toy-status" id="mor-status">选一抹颜色，在暗夜画布上划下你的痕迹</span>
      </div>
      <div class="toy-controls">
        <div class="pigment-row">
          ${PIGMENTS.map(
            (p, idx) =>
              `<button type="button" class="pigment-dot${idx === 0 ? " is-active" : ""}" data-color="${p.color}" aria-label="${p.name}" style="--dot:${p.color}"></button>`
          ).join("")}
        </div>
        <button type="button" class="toy-btn" id="mor-clear-btn">留白重置</button>
      </div>
    </div>
  `;

  const canvas = container.querySelector(".toy-canvas");
  const statusEl = container.querySelector("#mor-status");
  const ctx = canvas.getContext("2d");
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let w = 0;
  let h = 0;
  let drawing = false;
  let lastPt = null;
  let raf = null;
  const particles = [];

  function resize() {
    const rect = canvas.getBoundingClientRect();
    w = Math.max(rect.width, 260);
    h = Math.max(rect.height, 220);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#070c1b";
    ctx.fillRect(0, 0, w, h);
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

  container.querySelector("#mor-clear-btn").addEventListener("click", () => {
    strokeCount = 0;
    particles.length = 0;
    ctx.fillStyle = "#070c1b";
    ctx.fillRect(0, 0, w, h);
    statusEl.textContent = "画布已重置 · 留下一道只属于你的墨痕";
  });

  function stampInk(x, y, px, py) {
    ctx.save();
    ctx.strokeStyle = currentColor;
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 4.5;
    ctx.lineCap = "round";
    ctx.shadowColor = currentColor;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(x, y);
    ctx.stroke();

    // Vertical calligraphic drip echoes (MÖR signature vertical Mongolian stroke feel)
    ctx.globalAlpha = 0.25;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 6, y + 18 + Math.random() * 24);
    ctx.stroke();
    ctx.restore();

    for (let i = 0; i < 2; i++) {
      particles.push({
        x,
        y,
        vy: 0.2 + Math.random() * 0.45,
        vx: (Math.random() - 0.5) * 0.3,
        r: 0.9 + Math.random() * 1.4,
        life: 1,
        color: currentColor,
      });
    }
  }

  const getPos = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  canvas.addEventListener("pointerdown", (e) => {
    drawing = true;
    lastPt = getPos(e);
    strokeCount++;
    playChime(strokeCount);
    stampInk(lastPt.x, lastPt.y, lastPt.x + 0.5, lastPt.y + 0.5);
    statusEl.textContent = `作品已记住你留下的第 ${strokeCount} 笔痕迹`;
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!drawing || !lastPt) return;
    const p = getPos(e);
    stampInk(p.x, p.y, lastPt.x, lastPt.y);
    lastPt = p;
  });
  const onUp = () => {
    drawing = false;
    lastPt = null;
  };
  window.addEventListener("pointerup", onUp);

  function loop() {
    raf = requestAnimationFrame(loop);
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.life -= 0.015;
      if (pt.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = pt.life * 0.7;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  raf = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("pointerup", onUp);
  };
}

/* ==========================================================================
   4. 蒙古文 AI 交互圣诞树 — Touch-Ignited Starlight Pine & Shake Snow
   ========================================================================== */
function mountLightTree(container) {
  container.innerHTML = `
    <div class="toy-stage toy-tree">
      <canvas class="toy-canvas"></canvas>
      <div class="toy-overlay-top">
        <span class="toy-status" id="tree-status">鼠标或手指划过冬夜树冠，星火立刻点亮</span>
      </div>
      <div class="toy-controls">
        <button type="button" class="toy-btn is-accent" id="tree-shake-btn">✨ 摇落满树星雪</button>
      </div>
    </div>
  `;

  const canvas = container.querySelector(".toy-canvas");
  const statusEl = container.querySelector("#tree-status");
  const shakeBtn = container.querySelector("#tree-shake-btn");
  const ctx = canvas.getContext("2d");
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let w = 0;
  let h = 0;
  let raf = null;
  const nodes = [];
  const snow = [];
  let litCount = 0;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    w = Math.max(rect.width, 260);
    h = Math.max(rect.height, 220);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    nodes.length = 0;
    for (let i = 0; i < 110; i++) {
      const p = i / 110;
      const spread = p * Math.min(w * 0.34, 110);
      const angle = i * 2.399;
      nodes.push({
        x: w * 0.5 + Math.cos(angle) * spread * (0.65 + Math.random() * 0.35),
        y: h * 0.14 + p * h * 0.68,
        lit: i < 12 ? 1 : 0.12,
        r: 1.4 + (1 - p * 0.4) * 1.8,
        pink: i % 5 === 0,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }
  resize();

  let chimeStep = 0;
  function igniteNear(x, y) {
    let newlyLit = 0;
    nodes.forEach((n) => {
      const d = Math.hypot(n.x - x, n.y - y);
      if (d < 46) {
        if (n.lit < 0.7) newlyLit++;
        n.lit = 1;
      }
    });
    if (newlyLit > 0) {
      litCount += newlyLit;
      playChime(chimeStep++);
      statusEl.textContent = `已亲手点亮 ${Math.min(litCount + 12, nodes.length)} / ${nodes.length} 颗星火`;
    }
  }

  let touching = false;
  const handlePtr = (e) => {
    const r = canvas.getBoundingClientRect();
    igniteNear(e.clientX - r.left, e.clientY - r.top);
  };
  canvas.addEventListener("pointerdown", (e) => {
    touching = true;
    handlePtr(e);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (touching || e.pointerType === "mouse") handlePtr(e);
  });
  const onUp = () => {
    touching = false;
  };
  window.addEventListener("pointerup", onUp);

  shakeBtn.addEventListener("click", () => {
    playMusicBoxArp();
    nodes.forEach((n) => {
      n.lit = 1;
      if (Math.random() > 0.55) {
        snow.push({
          x: n.x,
          y: n.y,
          vx: (Math.random() - 0.5) * 1.2,
          vy: 0.6 + Math.random() * 1.4,
          r: 1 + Math.random() * 1.6,
          life: 1,
        });
      }
    });
    statusEl.textContent = "整棵树都亮起来了 ✨";
  });

  function draw(now) {
    raf = requestAnimationFrame(draw);
    const t = now * 0.001;
    ctx.fillStyle = "#070c1b";
    ctx.fillRect(0, 0, w, h);

    // Subtle glowing golden tree trunk stem
    ctx.strokeStyle = "rgba(235, 201, 138, 0.25)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, h * 0.86);
    ctx.lineTo(w * 0.5, h * 0.2);
    ctx.stroke();

    for (const n of nodes) {
      const pulse = 0.72 + 0.28 * Math.sin(t * 2.5 + n.phase);
      const a = n.lit * pulse;
      if (n.lit > 0.4) {
        const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r * 5);
        g.addColorStop(
          0,
          n.pink ? `rgba(232, 168, 188, ${a * 0.75})` : `rgba(235, 201, 138, ${a * 0.85})`
        );
        g.addColorStop(1, "transparent");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r * 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = n.pink
        ? `rgba(248, 204, 218, ${Math.max(0.18, a)})`
        : `rgba(255, 232, 184, ${Math.max(0.18, a)})`;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let i = snow.length - 1; i >= 0; i--) {
      const s = snow[i];
      s.x += s.vx + Math.sin(t * 2 + i) * 0.2;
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
