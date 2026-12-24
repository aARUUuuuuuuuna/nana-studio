import { SITE_CONFIG } from "./config.js";
import { initWaterRipple } from "./ripple.js";
import { playChime, playMusicBoxArp, playWindowKnock } from "./sound.js";
import { mountWorkToy } from "./toys.js";
import { initWebGLCinemaStage } from "./webgl-stage.js";

/* ==========================================================================
   Toast & Clipboard
   ========================================================================== */
const toastEl = document.getElementById("toast");
let toastTimer = null;

function showToast(msg) {
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("is-visible"), 2200);
}

async function copyText(text, msg) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(msg);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
    showToast(msg);
  }
}

/* ==========================================================================
   1. Water-Ripple Surface + WebGL Full-Bleed 2.5D Interactive Theater
   ========================================================================== */
const ripple = initWaterRipple(document.getElementById("ripple-canvas"));
const whisperEl = document.getElementById("object-whisper");
const sigSubEl = document.getElementById("sig-sub");
const hitSurface = document.getElementById("stage-hit-surface");
let whisperTimer = null;

const DEFAULT_SIG_HINTS = [
  "滚轮 / 上滑 / 轻点画面探索 · 碰碰水晶球试试",
  "轻点掌心小黑猫与星星 · 向下滚动进入第 3 幕",
  "轻点暖木拱窗试试 · 继续向下滑进互动实验台",
];

function showObjectWhisper(text) {
  if (!whisperEl) return;
  whisperEl.textContent = text;
  whisperEl.classList.add("is-visible");
  clearTimeout(whisperTimer);
  whisperTimer = setTimeout(() => whisperEl.classList.remove("is-visible"), 2600);
}

const webglStage = initWebGLCinemaStage(
  document.getElementById("hero-webgl"),
  SITE_CONFIG.hero.scenes,
  {
    onReady() {
      setTimeout(() => webglStage?.pulseCenter(), 220);
    },
    onObjectHover(meta) {
      hitSurface?.classList.toggle("is-object-hover", Boolean(meta));
      if (sigSubEl) {
        sigSubEl.textContent = meta ? meta.hint : DEFAULT_SIG_HINTS[currentAct] || DEFAULT_SIG_HINTS[0];
      }
    },
  }
);

function syncRippleSurfaceMode() {
  if (!webglStage) return;
  ripple.setSuppressed(window.scrollY < window.innerHeight * 0.72);
}
window.addEventListener("scroll", syncRippleSurfaceMode, { passive: true });
syncRippleSurfaceMode();

const rippleToggleBtn = document.getElementById("ripple-toggle");
rippleToggleBtn?.addEventListener("click", () => {
  const on = ripple.toggle();
  webglStage?.setRippleEnabled(on);
  rippleToggleBtn.classList.toggle("is-on", on);
  rippleToggleBtn.setAttribute("aria-pressed", String(on));
  rippleToggleBtn.setAttribute("aria-label", on ? "关闭水面拖尾" : "开启水面拖尾");
  const txt = rippleToggleBtn.querySelector(".toggle-text");
  if (txt) txt.textContent = on ? "水面拖尾" : "拖尾已关";
});

/* ==========================================================================
   2. Wenting-Grade Scroll / Swipe / Click-Anywhere 3-Act Interactive Theater
   ========================================================================== */
let currentAct = 0;

function initHeroTheater() {
  const stageEl = document.getElementById("stage");
  const layers = Array.from(document.querySelectorAll("[data-scene-layer]"));
  const copies = Array.from(document.querySelectorAll(".scene-copy"));
  const dots = Array.from(document.querySelectorAll(".scene-dot"));
  const nextCueBtn = document.getElementById("next-cue");
  const progressBar = document.getElementById("hero-progress-bar");
  const transVideo = document.getElementById("transition-video");
  const transitions = SITE_CONFIG.hero.transitions || {};
  const maxAct = SITE_CONFIG.hero.scenes.length - 1;

  let isBusy = false;
  let lastActSettledAt = performance.now();

  function syncTopNavBrandState() {
    document.body.classList.toggle("is-scene-0-top", currentAct === 0 && window.scrollY < 40);
  }
  window.addEventListener("scroll", syncTopNavBrandState, { passive: true });

  function updateUI(idx) {
    currentAct = idx;
    stageEl?.setAttribute("data-scene", String(idx));
    stageEl?.setAttribute("aria-busy", String(isBusy));
    syncTopNavBrandState();

    layers.forEach((layer, i) => layer.classList.toggle("is-active", i === idx));
    copies.forEach((article) => {
      const active = Number(article.dataset.forScene) === idx;
      article.classList.toggle("is-active", active);
      article.setAttribute("aria-hidden", String(!active));
    });
    dots.forEach((dot, i) => {
      const active = i === idx;
      dot.classList.toggle("is-active", active);
      dot.setAttribute("aria-selected", String(active));
      if (active) dot.setAttribute("aria-current", "step");
      else dot.removeAttribute("aria-current");
    });

    if (progressBar) {
      const ratio = idx === 0 ? 0.06 : idx === 1 ? 0.5 : 1;
      progressBar.style.transform = `scaleX(${ratio})`;
    }

    if (nextCueBtn) {
      nextCueBtn.textContent = isBusy
        ? "正在切换画面…"
        : idx < maxAct
        ? "进入下一个画面 ↓"
        : "探索互动实验台 ↓";
    }

    if (hitSurface) {
      hitSurface.setAttribute("aria-label", idx < maxAct ? "进入下一个画面" : "探索互动实验台");
    }

    if (sigSubEl) {
      sigSubEl.textContent = DEFAULT_SIG_HINTS[idx] || DEFAULT_SIG_HINTS[0];
    }
  }

  function scrollToPlayground() {
    revealAllImmediately();
    document.getElementById("playground")?.scrollIntoView({ behavior: "smooth" });
  }

  function goToAct(targetIdx, { instant = false } = {}) {
    if (targetIdx < 0 || targetIdx > maxAct || targetIdx === currentAct) return;
    if (isBusy && !instant) return;

    const key = `${currentAct}->${targetIdx}`;
    const videoUrl = !instant ? transitions[key] : "";

    if (instant) {
      isBusy = false;
      webglStage?.transitionTo(targetIdx, { instant: true });
      updateUI(targetIdx);
      lastActSettledAt = performance.now();
      return;
    }

    isBusy = true;
    stageEl?.setAttribute("aria-busy", "true");
    if (nextCueBtn) nextCueBtn.textContent = "正在切换画面…";

    if (videoUrl && transVideo) {
      transVideo.src = videoUrl;
      transVideo.currentTime = 0;
      transVideo.classList.add("is-playing");
      const finish = () => {
        webglStage?.transitionTo(targetIdx, { instant: true });
        isBusy = false;
        updateUI(targetIdx);
        lastActSettledAt = performance.now();
        setTimeout(() => transVideo.classList.remove("is-playing"), 120);
      };
      transVideo.onended = finish;
      transVideo.onerror = finish;
      transVideo.play().catch(finish);
    } else {
      webglStage?.transitionTo(targetIdx, { instant: false });
      // Update scene copy & progress early into morph so staggered 70ms lines cascade smoothly as scene settles
      setTimeout(() => updateUI(targetIdx), 220);
      setTimeout(() => {
        isBusy = false;
        stageEl?.setAttribute("aria-busy", "false");
        if (nextCueBtn) {
          nextCueBtn.textContent = currentAct < maxAct ? "进入下一个画面 ↓" : "探索互动实验台 ↓";
        }
        lastActSettledAt = performance.now();
      }, 940);
    }
  }

  // Click on hero background: first test magical 3D object hit -> else advance act!
  hitSurface?.addEventListener("click", (e) => {
    const hitMeta = webglStage?.tryObjectClick(e.clientX, e.clientY);
    if (hitMeta) {
      if (hitMeta.id === "orb") playMusicBoxArp();
      else if (hitMeta.id === "star") playChime(4);
      else {
        playWindowKnock();
        setTimeout(() => playChime(2), 180);
      }
      showObjectWhisper(hitMeta.whisper);
      return;
    }

    if (currentAct < maxAct) goToAct(currentAct + 1);
    else scrollToPlayground();
  });

  nextCueBtn?.addEventListener("click", () => {
    if (currentAct < maxAct) goToAct(currentAct + 1);
    else scrollToPlayground();
  });

  // Scene dots: instant crisp cut (matching wenting behavior)
  dots.forEach((dot) => {
    dot.addEventListener("click", () => goToAct(Number(dot.dataset.goto), { instant: true }));
  });

  // Top nav "关于我" jumps right into Act 02 cleanly
  document.getElementById("nav-about-btn")?.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    goToAct(1, { instant: window.scrollY > 120 });
  });

  document.getElementById("back-to-top")?.addEventListener("click", (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: "smooth" });
    setTimeout(() => goToAct(0, { instant: true }), 260);
  });

  // 1) Desktop & Trackpad Wheel-Hijack inside Hero (exact wenting choreography!)
  let wheelLockUntil = 0;
  window.addEventListener(
    "wheel",
    (e) => {
      // Never interfere when modal is open or when user is scrolled below hero
      if (document.querySelector("dialog[open]")) return;
      if (window.scrollY > 12) return;

      const dy = e.deltaY;
      if (Math.abs(dy) < 12) return;

      const now = performance.now();
      if (dy > 0) {
        // Scrolling DOWN
        if (currentAct < maxAct) {
          e.preventDefault();
          if (!isBusy && now > wheelLockUntil) {
            wheelLockUntil = now + 980;
            goToAct(currentAct + 1);
          }
        } else if (isBusy || now - lastActSettledAt < 520) {
          // Brief settle grace on Act 03 before unlocking native scroll into #playground
          e.preventDefault();
        }
      } else {
        // Scrolling UP at top reverses back through 03 -> 02 -> 01!
        if (currentAct > 0) {
          e.preventDefault();
          if (!isBusy && now > wheelLockUntil) {
            wheelLockUntil = now + 980;
            goToAct(currentAct - 1);
          }
        }
      }
    },
    { passive: false }
  );

  // 2) Mobile Touch Swipe-Hijack (Vertical UP/DOWN + Horizontal LEFT/RIGHT inside Hero!)
  let tStartX = 0;
  let tStartY = 0;
  let tTracking = false;

  stageEl?.addEventListener(
    "touchstart",
    (e) => {
      if (e.touches.length !== 1 || window.scrollY > 12) {
        tTracking = false;
        return;
      }
      tStartX = e.touches[0].clientX;
      tStartY = e.touches[0].clientY;
      tTracking = true;
    },
    { passive: true }
  );

  stageEl?.addEventListener(
    "touchmove",
    (e) => {
      if (!tTracking || window.scrollY > 12) return;
      const dy = e.touches[0].clientY - tStartY;
      // Prevent native scroll while still stepping through Act 01/02 or reversing from Act 02/03
      if ((dy < -10 && currentAct < maxAct) || (dy > 10 && currentAct > 0)) {
        e.preventDefault();
      }
    },
    { passive: false }
  );

  stageEl?.addEventListener(
    "touchend",
    (e) => {
      if (!tTracking) return;
      tTracking = false;
      const dx = e.changedTouches[0].clientX - tStartX;
      const dy = e.changedTouches[0].clientY - tStartY;

      // Vertical swipe (primary wenting mobile gesture!)
      if (Math.abs(dy) > 42 && Math.abs(dy) >= Math.abs(dx)) {
        if (dy < 0 && currentAct < maxAct) {
          goToAct(currentAct + 1);
          return;
        }
        if (dy > 0 && currentAct > 0) {
          goToAct(currentAct - 1);
          return;
        }
      }
      // Horizontal swipe fallback
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        if (dx < 0 && currentAct < maxAct) goToAct(currentAct + 1);
        else if (dx > 0 && currentAct > 0) goToAct(currentAct - 1);
      }
    },
    { passive: true }
  );

  updateUI(0);
}

/* ==========================================================================
   3. Live Inline Vibe Coding Playground (#playground — PLAY RIGHT ON PAGE!)
   ========================================================================== */
let destroyLabToy = null;
let activeLabWorkId = SITE_CONFIG.works[0].id;

function initLivePlayground() {
  const tabsWrap = document.getElementById("lab-tabs");
  const hostEl = document.getElementById("lab-canvas-host");
  const tagEl = document.getElementById("lab-tag");
  const titleEl = document.getElementById("lab-title");
  const quoteEl = document.getElementById("lab-quote");
  const storyEl = document.getElementById("lab-story");
  const openBookBtn = document.getElementById("lab-open-book-btn");

  if (!tabsWrap || !hostEl) return;

  function selectLabWork(workId) {
    const work = SITE_CONFIG.works.find((w) => w.id === workId) || SITE_CONFIG.works[0];
    activeLabWorkId = work.id;

    tabsWrap.querySelectorAll(".lab-tab").forEach((btn) => {
      const active = btn.dataset.workId === work.id;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });

    if (typeof destroyLabToy === "function") {
      destroyLabToy();
      destroyLabToy = null;
    }

    hostEl.innerHTML = "";
    destroyLabToy = mountWorkToy(work.id, hostEl);

    if (tagEl) tagEl.textContent = `${work.index} · ${work.tag} · ${work.accentNote}`;
    if (titleEl) titleEl.textContent = work.name;
    if (quoteEl) quoteEl.textContent = work.quote;
    if (storyEl) storyEl.textContent = work.story;
  }

  SITE_CONFIG.works.forEach((work) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "lab-tab";
    btn.role = "tab";
    btn.dataset.workId = work.id;
    btn.innerHTML = `<span class="lab-tab-num">${work.index}</span><span>${work.shortTab}</span>`;
    btn.addEventListener("click", () => {
      playChime(Number(work.index));
      selectLabWork(work.id);
    });
    tabsWrap.appendChild(btn);
  });

  openBookBtn?.addEventListener("click", () => {
    const work = SITE_CONFIG.works.find((w) => w.id === activeLabWorkId) || SITE_CONFIG.works[0];
    openWorkModal(work);
  });

  selectLabWork(SITE_CONFIG.works[0].id);
}

/* ==========================================================================
   4. Warm Cream Editorial Lightbox Modal (#F6F3EC)
   ========================================================================== */
const creamModal = document.getElementById("cream-modal");
const modalKicker = document.getElementById("modal-kicker");
const modalBody = document.getElementById("modal-body");
let destroyModalToy = null;

function cleanupModalToy() {
  if (typeof destroyModalToy === "function") {
    destroyModalToy();
    destroyModalToy = null;
  }
}

function openCreamModal(kicker, html) {
  cleanupModalToy();
  if (!creamModal || !modalBody) return;
  if (modalKicker) modalKicker.textContent = kicker;
  modalBody.innerHTML = html;
  modalBody.scrollTop = 0;
  creamModal.showModal();
}

document.getElementById("modal-close")?.addEventListener("click", () => creamModal?.close());
creamModal?.addEventListener("click", (e) => {
  if (e.target === creamModal) creamModal.close();
});
creamModal?.addEventListener("close", cleanupModalToy);

function openWorkModal(work) {
  openCreamModal(
    `NANA / WORK ${work.index}`,
    `
      <span class="modal-badge">${work.tag} · ${work.accentNote}</span>
      <h2 class="modal-h2" id="modal-title">${work.name}</h2>
      <div class="toy-mount" id="toy-mount"></div>
      <p class="modal-quote">${work.quote}</p>
      <p class="modal-p">${work.story}</p>
      <button type="button" class="cream-dark-btn" data-jump-connect>喜欢这件作品 · 联系 NANA</button>
    `
  );
  const mountEl = document.getElementById("toy-mount");
  if (mountEl) destroyModalToy = mountWorkToy(work.id, mountEl);
  bindModalJumpers();
}

function openProgramModal(prog) {
  const syllabusHtml = prog.syllabus
    .map((s) => `<li><strong>${s.step}</strong>${s.detail}</li>`)
    .join("");
  const abilitiesHtml = SITE_CONFIG.abilities
    .map((a) => `<div class="modal-ability-box"><h4>${a.title}</h4><p>${a.desc}</p></div>`)
    .join("");
  const goodHtml = SITE_CONFIG.fit.good.map((g) => `<li>${g}</li>`).join("");
  const notGoodHtml = SITE_CONFIG.fit.notGood.map((n) => `<li>${n}</li>`).join("");

  openCreamModal(
    "NANA / 课程手册",
    `
      <span class="modal-badge">${prog.badge}</span>
      <h2 class="modal-h2" id="modal-title">${prog.name}</h2>
      <p class="modal-p">${prog.shortDesc}</p>
      <div class="modal-specs">
        <div><span>形态</span><strong>${prog.format}</strong></div>
        <div><span>成品</span><strong>${prog.deliverable}</strong></div>
        <div><span>排期</span><strong>${prog.meta}</strong></div>
      </div>

      <h3 class="modal-section-label">四阶段创作大纲</h3>
      <ol class="modal-syllabus">${syllabusHtml}</ol>

      <h3 class="modal-section-label">孩子真正带走的能力</h3>
      <div class="modal-abilities">${abilitiesHtml}</div>

      <h3 class="modal-section-label">适合这样的家庭</h3>
      <ul class="modal-list">${goodHtml}</ul>

      <h3 class="modal-section-label">可能不太适合</h3>
      <ul class="modal-list">${notGoodHtml}</ul>

      <button type="button" class="cream-dark-btn" data-jump-connect>复制微信号 · 咨询小班排期</button>
    `
  );
  bindModalJumpers();
}

function openAboutModal() {
  openCreamModal(
    "NANA / ABOUT",
    `
      <span class="modal-badge">独立交互创作者 · 青少年 AI 创意陪伴</span>
      <h2 class="modal-h2" id="modal-title">关于 NANA</h2>
      <p class="modal-quote">“让每一个天马行空的念头都有迹可循，有物可依。”</p>
      <p class="modal-p">
        我不是科班程序员，也没有学院派艺术背景。从园林景观专业出发，零美术基础靠自学一步步跨界进入空间视觉领域；后来遇见 AI，发现那些原本只停留在脑海里的情绪、声音与文化记忆，终于有了被亲手做出来的可能。
      </p>
      <p class="modal-p">
        因为自己走过从零摸索的路，所以我更相信：真正稀缺的从来不是标准答案，而是一个人敢把奇思妙想当真的瞬间。现在，我一边继续做有温度的交互作品，一边陪更多孩子，把他们的念头做成看得见、摸得着的作品。
      </p>
      <button type="button" class="cream-dark-btn" data-jump-connect>去找到 NANA</button>
    `
  );
  bindModalJumpers();
}

function openFaqModal() {
  const faqHtml = SITE_CONFIG.faqs
    .map((f) => `<div class="modal-faq-item"><h4>${f.q}</h4><p>${f.a}</p></div>`)
    .join("");
  openCreamModal(
    "NANA / PARENT FAQ",
    `
      <h2 class="modal-h2" id="modal-title">家长常问的 5 件事</h2>
      <p class="modal-p">不卖焦虑、不玩套路，报名前最关心的实操问题直接摊开写清。</p>
      ${faqHtml}
      <button type="button" class="cream-dark-btn" data-jump-connect>还有问题 · 直接私信我</button>
    `
  );
  bindModalJumpers();
}

function bindModalJumpers() {
  modalBody?.querySelectorAll("[data-jump-connect]").forEach((btn) => {
    btn.addEventListener("click", () => {
      creamModal?.close();
      revealAllImmediately();
      document.getElementById("connect")?.scrollIntoView({ behavior: "smooth" });
    });
  });
}

/* ==========================================================================
   5. Visual Works Gallery, Scroll Reveal & Contacts
   ========================================================================== */
let revealEls = [];

function revealAllImmediately() {
  revealEls.forEach((el) => el.classList.add("is-in"));
}

function initPageContent() {
  const gallery = document.getElementById("works-gallery");
  SITE_CONFIG.works.forEach((work) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = `work-cinema-card reveal-up${work.featured ? " is-featured" : ""}`;
    card.innerHTML = `
      <div class="work-visual-wrap">
        <img src="${work.cover}" alt="${work.name}" class="work-cover-img" loading="lazy" />
        <div class="work-visual-scrim" aria-hidden="true"></div>
        <div class="work-badges">
          <span class="work-num">${work.index} / ${work.tag}</span>
          <span class="work-play-pill">${work.playLabel}</span>
        </div>
        <div class="work-caption">
          <div class="work-caption-top">
            <h3 class="work-name">${work.name}</h3>
            <span class="work-circle-arrow" aria-hidden="true">↗</span>
          </div>
          <p class="work-summary">${work.summary}</p>
        </div>
      </div>
    `;
    card.addEventListener("click", () => openWorkModal(work));
    gallery?.appendChild(card);
  });

  const progGrid = document.getElementById("programs-grid");
  SITE_CONFIG.programs.forEach((prog) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "program-card reveal-up";
    card.innerHTML = `
      <span class="program-badge">${prog.badge}</span>
      <h3 class="program-title">${prog.name}</h3>
      <p class="program-desc">${prog.shortDesc}</p>
      <div class="program-foot">
        <span class="program-meta-note">${prog.meta}</span>
        <span>查看完整大纲 ↗</span>
      </div>
    `;
    card.addEventListener("click", () => openProgramModal(prog));
    progGrid?.appendChild(card);
  });

  document.getElementById("open-faq-btn")?.addEventListener("click", openFaqModal);
  document.getElementById("open-about-btn")?.addEventListener("click", openAboutModal);
  document.getElementById("hero-about-btn")?.addEventListener("click", openAboutModal);

  revealEls = Array.from(document.querySelectorAll(".reveal-up"));
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.01, rootMargin: "0px 0px 180px 0px" }
  );
  revealEls.forEach((el) => revealObserver.observe(el));

  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", () => {
      const targetId = link.getAttribute("href");
      if (targetId && targetId !== "#stage") revealAllImmediately();
    });
  });

  // Contacts
  const wechatEl = document.getElementById("wechat-value");
  const douyinNameEl = document.getElementById("douyin-name");
  const douyinIdEl = document.getElementById("douyin-id");
  if (wechatEl) wechatEl.textContent = SITE_CONFIG.contact.wechatDisplay;
  if (douyinNameEl) douyinNameEl.textContent = SITE_CONFIG.contact.douyinName;
  if (douyinIdEl) douyinIdEl.textContent = `抖音号 ${SITE_CONFIG.contact.douyinId}`;

  if (SITE_CONFIG.contact.wechatQrUrl) {
    const qrFrame = document.getElementById("qr-frame");
    if (qrFrame) {
      qrFrame.innerHTML = `<img src="${SITE_CONFIG.contact.wechatQrUrl}" alt="NANA 微信二维码" />`;
    }
  }

  document.querySelectorAll("[data-copy-wechat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (SITE_CONFIG.contact.wechatId === "NANA_WECHAT_PLACEHOLDER") {
        showToast("在 js/config.js 填入真实微信号后即可一键复制");
        return;
      }
      copyText(SITE_CONFIG.contact.wechatId, "已复制微信号，去微信找我吧");
    });
  });

  document.querySelectorAll("[data-copy-douyin]").forEach((btn) => {
    btn.addEventListener("click", () => {
      copyText(SITE_CONFIG.contact.douyinId, "已复制抖音号，打开抖音搜一搜即可");
    });
  });

  const qrDialog = document.getElementById("qr-dialog");
  document.querySelectorAll("[data-open-qr]").forEach((btn) => {
    btn.addEventListener("click", () => qrDialog?.showModal());
  });
  document.getElementById("qr-close")?.addEventListener("click", () => qrDialog?.close());
  qrDialog?.addEventListener("click", (e) => {
    if (e.target === qrDialog) qrDialog.close();
  });

  const topNav = document.getElementById("top-nav");
  const onScroll = () => topNav?.classList.toggle("is-scrolled", window.scrollY > 40);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

initHeroTheater();
initLivePlayground();
initPageContent();
