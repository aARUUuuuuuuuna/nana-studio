import { SITE_CONFIG } from "./config.js";
import { initWaterRipple } from "./ripple.js";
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
   1. Opening Cinema Curtain Preloader + Water-Ripple Trail
   ========================================================================== */
const ripple = initWaterRipple(document.getElementById("ripple-canvas"));
const webglStage = initWebGLCinemaStage(
  document.getElementById("hero-webgl"),
  SITE_CONFIG.hero.scenes
);

// Suppress 2D overlay rings on top of the Hero when WebGL physical refraction engine is active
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
  rippleToggleBtn.textContent = on ? "水面拖尾" : "拖尾已关";
});

function runPreloader() {
  const preloader = document.getElementById("preloader");
  const fill = document.getElementById("preloader-fill");
  const num = document.getElementById("preloader-num");
  if (!preloader) return;

  let pct = 0;
  const timer = setInterval(() => {
    pct = Math.min(100, pct + 18 + Math.round(Math.random() * 14));
    if (fill) fill.style.width = `${pct}%`;
    if (num) num.textContent = String(pct).padStart(2, "0");
    if (pct >= 100) {
      clearInterval(timer);
      setTimeout(() => {
        preloader.classList.add("is-done");
        if (webglStage) webglStage.pulseCenter();
        else ripple.pulse();
      }, 160);
    }
  }, 65);
}

/* ==========================================================================
   2. 3-Act Cinema Stage (Real Video Morph Hook + Depth Blur-Zoom & 2.5D Rig)
   ========================================================================== */
function initHeroCinema() {
  const scenes = SITE_CONFIG.hero.scenes;
  const transitions = SITE_CONFIG.hero.transitions || {};
  const layers = Array.from(document.querySelectorAll("[data-scene-layer]"));
  const tabs = Array.from(document.querySelectorAll(".scene-tab"));
  const copyWrap = document.getElementById("scene-copy");
  const eyebrowEl = document.getElementById("scene-eyebrow");
  const titleEl = document.getElementById("scene-title");
  const bodyEl = document.getElementById("scene-body");
  const primaryBtn = document.getElementById("scene-primary-btn");
  const secondaryBtn = document.getElementById("scene-secondary-btn");
  const transVideo = document.getElementById("transition-video");
  const morphSweep = document.getElementById("morph-sweep");
  const parallaxRig = document.getElementById("parallax-rig");

  let activeIndex = 0;
  let isTransitioning = false;

  function syncTopNavBrandState() {
    document.body.classList.toggle("is-scene-0-top", activeIndex === 0 && window.scrollY < 40);
  }
  window.addEventListener("scroll", syncTopNavBrandState, { passive: true });
  syncTopNavBrandState();

  // Smooth 2.5D fallback pointer parallax on desktop (disabled when WebGL owns full 3D depth parallax)
  window.addEventListener(
    "pointermove",
    (e) => {
      if (webglStage || !parallaxRig || window.innerWidth < 860) return;
      const nx = (e.clientX / window.innerWidth - 0.5) * 10;
      const ny = (e.clientY / window.innerHeight - 0.5) * 7;
      parallaxRig.style.transform = `translate3d(${-nx}px, ${-ny}px, 0)`;
    },
    { passive: true }
  );

  function applyScene(idx) {
    const s = scenes[idx];
    activeIndex = idx;
    syncTopNavBrandState();

    layers.forEach((layer, i) => layer.classList.toggle("is-active", i === idx));
    tabs.forEach((tab, i) => {
      tab.classList.toggle("is-active", i === idx);
      tab.setAttribute("aria-selected", String(i === idx));
    });

    if (copyWrap) copyWrap.classList.add("is-leaving");
    setTimeout(() => {
      if (eyebrowEl) eyebrowEl.textContent = s.eyebrow;
      if (titleEl) titleEl.textContent = s.title;
      if (bodyEl) bodyEl.textContent = s.body;
      if (primaryBtn) primaryBtn.textContent = s.primaryAction.label;
      if (secondaryBtn) secondaryBtn.textContent = s.secondaryAction.label;
      if (copyWrap) copyWrap.classList.remove("is-leaving");
    }, 240);
  }

  function goToScene(targetIdx) {
    if (targetIdx === activeIndex || targetIdx < 0 || targetIdx >= scenes.length || isTransitioning) {
      return;
    }

    ripple.pulse();
    const key = `${activeIndex}->${targetIdx}`;
    const videoUrl = transitions[key];

    if (videoUrl && transVideo) {
      isTransitioning = true;
      transVideo.src = videoUrl;
      transVideo.currentTime = 0;
      transVideo.classList.add("is-playing");
      const finish = () => {
        webglStage?.transitionTo(targetIdx);
        applyScene(targetIdx);
        setTimeout(() => {
          transVideo.classList.remove("is-playing");
          isTransitioning = false;
        }, 140);
      };
      transVideo.onended = finish;
      transVideo.onerror = finish;
      transVideo.play().catch(finish);
    } else if (webglStage) {
      webglStage.transitionTo(targetIdx);
      applyScene(targetIdx);
    } else {
      if (morphSweep) {
        morphSweep.classList.remove("is-flashing");
        void morphSweep.offsetWidth;
        morphSweep.classList.add("is-flashing");
      }
      applyScene(targetIdx);
    }
  }

  function handleAction(spec) {
    if (!spec) return;
    if (spec.action === "next") goToScene(activeIndex + 1);
    else if (spec.action === "open-about") openAboutModal();
    else if (spec.href) document.querySelector(spec.href)?.scrollIntoView({ behavior: "smooth" });
  }

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => goToScene(Number(tab.dataset.goto)));
  });

  primaryBtn?.addEventListener("click", () => handleAction(scenes[activeIndex].primaryAction));
  secondaryBtn?.addEventListener("click", () => handleAction(scenes[activeIndex].secondaryAction));

  // Smooth horizontal swipe gesture on phone hero
  const stageEl = document.getElementById("stage");
  let startX = 0;
  let startY = 0;
  stageEl?.addEventListener(
    "touchstart",
    (e) => {
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
    },
    { passive: true }
  );
  stageEl?.addEventListener(
    "touchend",
    (e) => {
      const dx = e.changedTouches[0].clientX - startX;
      const dy = e.changedTouches[0].clientY - startY;
      if (Math.abs(dx) > 52 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        if (dx < 0 && activeIndex < scenes.length - 1) goToScene(activeIndex + 1);
        if (dx > 0 && activeIndex > 0) goToScene(activeIndex - 1);
      }
    },
    { passive: true }
  );
}

/* ==========================================================================
   3. Warm Cream Editorial Lightbox Modal (with Playable Prototype Inside)
   ========================================================================== */
const creamModal = document.getElementById("cream-modal");
const modalKicker = document.getElementById("modal-kicker");
const modalBody = document.getElementById("modal-body");
let destroyActiveToy = null;

function cleanupToy() {
  if (typeof destroyActiveToy === "function") {
    destroyActiveToy();
    destroyActiveToy = null;
  }
}

function openCreamModal(kicker, html) {
  cleanupToy();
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
creamModal?.addEventListener("close", cleanupToy);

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
  if (mountEl) destroyActiveToy = mountWorkToy(work.id, mountEl);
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
      document.getElementById("connect")?.scrollIntoView({ behavior: "smooth" });
    });
  });
}

/* ==========================================================================
   4. Visual Works Gallery, Scroll Choreography & Contacts
   ========================================================================== */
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

  // Scroll-triggered cinema reveal choreography (pre-triggers early so anchor jumps never flash blank)
  const revealEls = Array.from(document.querySelectorAll(".reveal-up"));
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

  // Ensure nav anchor jumps reveal target sections immediately
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", () => {
      const targetId = link.getAttribute("href");
      if (targetId && targetId !== "#stage") {
        revealEls.forEach((el) => el.classList.add("is-in"));
      }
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

runPreloader();
initHeroCinema();
initPageContent();
