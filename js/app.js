import { SITE_CONFIG } from "./config.js?v=12";
import { initMagneticStardust } from "./particles.js?v=12";
import { playChime, playMusicBoxArp } from "./sound.js?v=12";
import { mountWorkToy } from "./toys.js?v=12";
import { initWebGLCinemaStage } from "./webgl-stage.js?v=12";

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
   1. Magnetic Stardust + Exact-Box WebGL Parallax + Real Seedance 2.6 Videos
   ========================================================================== */
const stardust = initMagneticStardust(document.getElementById("stardust-canvas"));
const webglStage = initWebGLCinemaStage(
  document.getElementById("hero-webgl"),
  SITE_CONFIG.hero.scenes
);

const rippleToggleBtn = document.getElementById("ripple-toggle");
rippleToggleBtn?.addEventListener("click", () => {
  const on = stardust.toggle();
  webglStage?.setRippleEnabled(on);
  rippleToggleBtn.classList.toggle("is-on", on);
  rippleToggleBtn.setAttribute("aria-pressed", String(on));
  rippleToggleBtn.setAttribute("aria-label", on ? "关闭水面拖尾" : "开启水面拖尾");
  const txt = rippleToggleBtn.querySelector(".toggle-text");
  if (txt) txt.textContent = on ? "水面拖尾" : "拖尾已关";
});

/* ==========================================================================
   2. Real-Video 3-Act Character-Motion Theater (Scroll / Swipe / Click -> Live Video!)
   ========================================================================== */
function initRealVideoTheater() {
  const stageEl = document.getElementById("stage");
  const plates = Array.from(document.querySelectorAll("[data-plate]"));
  const videos = {};
  document.querySelectorAll(".trans-video").forEach((v) => {
    videos[v.dataset.trans] = v;
  });
  const copies = Array.from(document.querySelectorAll(".scene-copy"));
  const dots = Array.from(document.querySelectorAll(".scene-dot"));
  const nextCueBtn = document.getElementById("next-cue");
  const progressBar = document.getElementById("hero-progress-bar");
  const hitSurface = document.getElementById("stage-hit-surface");
  const sigSub = document.getElementById("sig-sub");

  const maxAct = SITE_CONFIG.hero.scenes.length - 1;
  let currentAct = 0;
  let isBusy = false;
  let settledAt = performance.now();

  const SIG_TEXTS = [
    "滑动页面或轻点画面，看 NANA 动起来",
    "向下继续滑动，看两只小黑猫跃上发光斜塔",
    "向上滑可倒放重温，再向下滑进入互动实验室",
  ];

  function syncTopNavBrand() {
    document.body.classList.toggle("is-scene-0-top", currentAct === 0 && window.scrollY < 40);
  }
  window.addEventListener("scroll", syncTopNavBrand, { passive: true });

  function hideAllVideos() {
    Object.values(videos).forEach((v) => {
      v.classList.remove("is-playing");
      try {
        v.pause();
      } catch {}
    });
  }

  function applyActUI(idx, { showCopy = true } = {}) {
    currentAct = idx;
    stageEl?.setAttribute("data-scene", String(idx));
    stageEl?.setAttribute("aria-busy", String(isBusy));
    syncTopNavBrand();

    plates.forEach((img, i) => img.classList.toggle("is-active", i === idx));
    webglStage?.setScene(idx);

    copies.forEach((article) => {
      const active = showCopy && Number(article.dataset.forScene) === idx;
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
        ? "NANA 正在演绎中…"
        : idx < maxAct
        ? "滑动或点击继续 ↓"
        : "探索互动实验室 ↓";
    }

    if (sigSub) sigSub.textContent = SIG_TEXTS[idx] || SIG_TEXTS[0];
  }

  function scrollToPlayground() {
    revealAllImmediately();
    document.getElementById("playground")?.scrollIntoView({ behavior: "smooth" });
  }

  function transitionToAct(targetIdx, { forceInstant = false } = {}) {
    if (targetIdx < 0 || targetIdx > maxAct || targetIdx === currentAct) return;
    if (isBusy && !forceInstant) return;

    const key = `${currentAct}->${targetIdx}`;
    const vid = !forceInstant ? videos[key] : null;

    if (!vid) {
      hideAllVideos();
      webglStage?.setPaused(false);
      isBusy = false;
      applyActUI(targetIdx, { showCopy: true });
      settledAt = performance.now();
      return;
    }

    // Play REAL Seedance 2.6 character transition video seamlessly in exact 1:1 9:16 box!
    isBusy = true;
    stageEl?.setAttribute("aria-busy", "true");
    // Hide outgoing copy cleanly, glide `.character-stage` smoothly to target desktop side in sync with video!
    copies.forEach((c) => {
      c.classList.remove("is-active");
      c.setAttribute("aria-hidden", "true");
    });
    stageEl?.setAttribute("data-scene", String(targetIdx));
    if (nextCueBtn) nextCueBtn.textContent = "NANA 正在演绎中…";
    if (progressBar) {
      const ratio = targetIdx === 0 ? 0.06 : targetIdx === 1 ? 0.5 : 1;
      progressBar.style.transform = `scaleX(${ratio})`;
    }

    hideAllVideos();
    webglStage?.setPaused(true);

    // Subtle dreamy music-box sparkle as NANA comes alive
    if (targetIdx > currentAct) playMusicBoxArp();
    else playChime(3, 0.05);

    let finished = false;
    let safetyTimer = null;

    const complete = () => {
      if (finished) return;
      finished = true;
      clearTimeout(safetyTimer);
      vid.onended = null;
      vid.onerror = null;

      // Swap underlying still plate & WebGL texture BEFORE hiding the final frame of the video!
      plates.forEach((img, i) => img.classList.toggle("is-active", i === targetIdx));
      webglStage?.setScene(targetIdx);
      webglStage?.setPaused(false);

      isBusy = false;
      applyActUI(targetIdx, { showCopy: true });
      settledAt = performance.now();

      // Fade video out softly over 160ms on top of the pixel-identical target plate
      setTimeout(() => {
        vid.classList.remove("is-playing");
      }, 80);
    };

    vid.onended = complete;
    vid.onerror = complete;
    try {
      vid.currentTime = 0;
    } catch {}
    vid.classList.add("is-playing");

    // Safety fallback in case a browser stalls video playback
    safetyTimer = setTimeout(complete, 4800);

    const playPromise = vid.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(complete);
    }
  }

  // Click / tap anywhere on hero stage -> triggers NANA's live animation!
  hitSurface?.addEventListener("click", () => {
    if (isBusy) return;
    if (currentAct < maxAct) transitionToAct(currentAct + 1);
    else scrollToPlayground();
  });

  nextCueBtn?.addEventListener("click", () => {
    if (isBusy) return;
    if (currentAct < maxAct) transitionToAct(currentAct + 1);
    else scrollToPlayground();
  });

  // Clicking adjacent dot plays the real transition video; clicking 01 <-> 03 jumps directly
  dots.forEach((dot) => {
    dot.addEventListener("click", () => {
      const target = Number(dot.dataset.goto);
      const isAdjacent = Math.abs(target - currentAct) === 1;
      transitionToAct(target, { forceInstant: !isAdjacent });
    });
  });

  document.getElementById("nav-about-btn")?.addEventListener("click", () => {
    const atTop = window.scrollY < 40;
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (atTop && Math.abs(1 - currentAct) === 1) transitionToAct(1);
    else transitionToAct(1, { forceInstant: true });
  });

  document.getElementById("back-to-top")?.addEventListener("click", (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: "smooth" });
    setTimeout(() => transitionToAct(0, { forceInstant: true }), 260);
  });

  // 1) Desktop & Trackpad Wheel Scroll triggers NANA's real forward/reverse character videos!
  window.addEventListener(
    "wheel",
    (e) => {
      if (document.querySelector("dialog[open]")) return;
      if (window.scrollY > 12) return;

      const dy = e.deltaY;
      if (Math.abs(dy) < 10) return;

      const now = performance.now();
      if (dy > 0) {
        if (currentAct < maxAct) {
          e.preventDefault();
          if (!isBusy) transitionToAct(currentAct + 1);
        } else if (isBusy || now - settledAt < 650) {
          e.preventDefault();
        }
      } else {
        if (currentAct > 0) {
          e.preventDefault();
          if (!isBusy) transitionToAct(currentAct - 1);
        }
      }
    },
    { passive: false }
  );

  // 2) Mobile Touch Vertical Swipe UP/DOWN triggers NANA's real forward/reverse character videos!
  let tStartX = 0;
  let tStartY = 0;
  let tActive = false;

  stageEl?.addEventListener(
    "touchstart",
    (e) => {
      if (e.touches.length !== 1 || window.scrollY > 12) {
        tActive = false;
        return;
      }
      tStartX = e.touches[0].clientX;
      tStartY = e.touches[0].clientY;
      tActive = true;
    },
    { passive: true }
  );

  stageEl?.addEventListener(
    "touchmove",
    (e) => {
      if (!tActive || window.scrollY > 12) return;
      const dy = e.touches[0].clientY - tStartY;
      if ((dy < -10 && currentAct < maxAct) || (dy > 10 && currentAct > 0)) {
        e.preventDefault();
      }
    },
    { passive: false }
  );

  stageEl?.addEventListener(
    "touchend",
    (e) => {
      if (!tActive) return;
      tActive = false;
      const dx = e.changedTouches[0].clientX - tStartX;
      const dy = e.changedTouches[0].clientY - tStartY;

      if (Math.abs(dy) > 38 && Math.abs(dy) >= Math.abs(dx)) {
        if (dy < 0 && currentAct < maxAct) {
          transitionToAct(currentAct + 1);
          return;
        }
        if (dy > 0 && currentAct > 0) {
          transitionToAct(currentAct - 1);
          return;
        }
      }
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        if (dx < 0 && currentAct < maxAct) transitionToAct(currentAct + 1);
        else if (dx > 0 && currentAct > 0) transitionToAct(currentAct - 1);
      }
    },
    { passive: true }
  );

  applyActUI(0, { showCopy: true });
}

/* ==========================================================================
   3. Exhibition-Grade Playable Art Lab (#playground)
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
      playChime(Number(work.index), 0.06);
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

initRealVideoTheater();
initLivePlayground();
initPageContent();
