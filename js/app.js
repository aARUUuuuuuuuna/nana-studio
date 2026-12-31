import { SITE_CONFIG } from "./config.js?v=13.1";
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

    isBusy = true;
    stageEl?.setAttribute("aria-busy", "true");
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

      plates.forEach((img, i) => img.classList.toggle("is-active", i === targetIdx));
      webglStage?.setScene(targetIdx);
      webglStage?.setPaused(false);

      isBusy = false;
      applyActUI(targetIdx, { showCopy: true });
      settledAt = performance.now();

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

    safetyTimer = setTimeout(complete, 4800);

    const playPromise = vid.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(complete);
    }
  }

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
let selectLabWorkFn = null;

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

  selectLabWorkFn = selectLabWork;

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

function openCreamModal(kicker, html) {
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

function openWorkModal(work) {
  openCreamModal(
    `NANA / 创作手记 ${work.index}`,
    `
      <span class="modal-badge">${work.tag} · ${work.accentNote}</span>
      <h2 class="modal-h2" id="modal-title">${work.name}</h2>
      <div class="modal-work-cover">
        <img src="${work.cover}" alt="${work.name}" />
      </div>
      <p class="modal-quote">${work.quote}</p>
      <div class="modal-dossier">
        <div class="dossier-item">
          <h4>01 · 为什么做</h4>
          <p>${work.dossier.origin}</p>
        </div>
        <div class="dossier-item">
          <h4>02 · 创作思路与实现</h4>
          <p>${work.dossier.craft}</p>
        </div>
        <div class="dossier-item is-bridge">
          <h4>03 · 这套思路怎么带孩子玩</h4>
          <p>${work.dossier.kidsBridge}</p>
        </div>
      </div>
      <div class="modal-action-stack">
        <button type="button" class="cream-dark-btn" data-jump-play="${work.id}">去实验室亲手玩这件作品 ↗</button>
        <button type="button" class="cream-outline-btn" data-jump-connect>喜欢这件作品 · 扫码找 NANA</button>
      </div>
    `
  );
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

      <h3 class="modal-section-label">孩子带走的可观察变化</h3>
      <div class="modal-abilities">${abilitiesHtml}</div>

      <h3 class="modal-section-label">适合这样的家庭</h3>
      <ul class="modal-list">${goodHtml}</ul>

      <h3 class="modal-section-label">可能不太适合</h3>
      <ul class="modal-list">${notGoodHtml}</ul>

      <button type="button" class="cream-dark-btn" data-jump-connect>扫码联系 NANA · 沟通课次与排期 ↗</button>
    `
  );
  bindModalJumpers();
}

function openAboutModal() {
  const journeyHtml = SITE_CONFIG.journey
    .map((j) => `<li><strong>${j.step} · ${j.title}</strong>${j.desc}</li>`)
    .join("");
  openCreamModal(
    "NANA / ABOUT",
    `
      <span class="modal-badge">独立交互创作者 · 青少年 AI 创意陪伴</span>
      <h2 class="modal-h2" id="modal-title">关于 NANA</h2>
      <p class="modal-quote">“让每一个天马行空的念头都有迹可循，有物可依。”</p>
      <p class="modal-p">
        我不是科班程序员，也没有学院派艺术背景。从园林景观专业出发，零美术基础靠自学一步步跨界进入空间视觉领域；后来遇见 AI，发现那些原本只停留在脑海里的情绪、声音与文化记忆，终于有了被亲手做出来的可能。
      </p>
      <ol class="modal-syllabus">${journeyHtml}</ol>
      <p class="modal-p" style="margin-top:16px">
        因为自己走过从零摸索的路，所以我更相信：真正稀缺的从来不是标准答案，而是一个人敢把奇思妙想当真的瞬间。现在，我一边继续做有温度的交互作品，一边陪更多孩子，把他们的念头做成看得见、摸得着的作品。
      </p>
      <button type="button" class="cream-dark-btn" data-jump-connect>扫码找到 NANA ↗</button>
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
      <button type="button" class="cream-dark-btn" data-jump-connect>还有问题 · 扫码私信 NANA ↗</button>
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

  modalBody?.querySelectorAll("[data-jump-play]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const workId = btn.dataset.jumpPlay;
      creamModal?.close();
      revealAllImmediately();
      if (workId && typeof selectLabWorkFn === "function") selectLabWorkFn(workId);
      document.getElementById("playground")?.scrollIntoView({ behavior: "smooth" });
    });
  });
}

/* ==========================================================================
   5. Page Content Rendering, Scroll Reveal & Real QR Contacts
   ========================================================================== */
let revealEls = [];

function revealAllImmediately() {
  revealEls.forEach((el) => el.classList.add("is-in"));
}

function initPageContent() {
  // 1) Selected Works Gallery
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
          <span class="work-play-pill">读创作手记</span>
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

  // 2) 6-Card Philosophy Grid (#beliefs)
  const beliefsGrid = document.getElementById("beliefs-grid");
  SITE_CONFIG.beliefs.forEach((item) => {
    const card = document.createElement("article");
    card.className = `belief-card ${item.tone} reveal-up`;
    card.innerHTML = `
      <h3 class="belief-en">${item.en}</h3>
      <span class="belief-zh">${item.zh}</span>
      <hr class="belief-rule" />
      <p class="belief-body">${item.body}</p>
    `;
    beliefsGrid?.appendChild(card);
  });

  // 3) Two-Track Program Cards (#practice)
  const progGrid = document.getElementById("programs-grid");
  SITE_CONFIG.programs.forEach((prog) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "program-card reveal-up";
    card.innerHTML = `
      <span class="program-badge">${prog.badge}</span>
      <h3 class="program-title">${prog.name}</h3>
      <p class="program-desc">${prog.shortDesc}</p>
      <p class="program-flow">${prog.flow}</p>
      <div class="program-foot">
        <span class="program-meta-note">${prog.meta}</span>
        <span>查看完整大纲 ↗</span>
      </div>
    `;
    card.addEventListener("click", () => openProgramModal(prog));
    progGrid?.appendChild(card);
  });

  // 4) 4 Honest Kid Creative Directions
  const dirGrid = document.getElementById("directions-grid");
  SITE_CONFIG.kidDirections.forEach((d) => {
    const el = document.createElement("article");
    el.className = "direction-card";
    el.innerHTML = `
      <span class="direction-tag">${d.tag}</span>
      <h4>${d.title}</h4>
      <p>${d.desc}</p>
    `;
    dirGrid?.appendChild(el);
  });

  // 5) 3-Step Real Crossover Journey + 3 Upfront Parent Reassurances
  const journeyList = document.getElementById("journey-list");
  SITE_CONFIG.journey.forEach((j) => {
    const li = document.createElement("li");
    li.className = "journey-item";
    li.innerHTML = `
      <span class="journey-step">${j.step}</span>
      <div>
        <strong>${j.title}</strong>
        <p>${j.desc}</p>
      </div>
    `;
    journeyList?.appendChild(li);
  });

  const reassuranceList = document.getElementById("reassurance-list");
  SITE_CONFIG.reassurances.forEach((r) => {
    const el = document.createElement("div");
    el.className = "reassurance-item";
    el.innerHTML = `
      <strong>${r.title}</strong>
      <p>${r.desc}</p>
    `;
    reassuranceList?.appendChild(el);
  });

  document.getElementById("open-faq-btn")?.addEventListener("click", openFaqModal);
  document.getElementById("open-about-btn")?.addEventListener("click", openAboutModal);
  document.getElementById("hero-about-btn")?.addEventListener("click", openAboutModal);

  // Scroll reveal observer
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

  // Contacts & Dynamic WeChat / Douyin QR Zoom Lightbox
  const wechatNameEl = document.getElementById("wechat-name");
  const douyinNameEl = document.getElementById("douyin-name");
  const douyinIdEl = document.getElementById("douyin-id");
  if (wechatNameEl) wechatNameEl.textContent = SITE_CONFIG.contact.wechatName;
  if (douyinNameEl) douyinNameEl.textContent = SITE_CONFIG.contact.douyinName;
  if (douyinIdEl) douyinIdEl.textContent = `抖音号 ${SITE_CONFIG.contact.douyinId}`;

  document.querySelectorAll("[data-copy-douyin]").forEach((btn) => {
    btn.addEventListener("click", () => {
      copyText(SITE_CONFIG.contact.douyinId, "已复制抖音号 52255770987，打开抖音搜一搜即可");
    });
  });

  const qrDialog = document.getElementById("qr-dialog");
  const qrHeading = document.getElementById("qr-heading");
  const qrTip = document.getElementById("qr-tip");
  const qrModalImg = document.getElementById("qr-modal-img");
  const qrDownloadLink = document.getElementById("qr-download-link");
  const qrCopyDouyinBtn = document.getElementById("qr-copy-douyin-btn");

  function openQrModal(kind) {
    const isDouyin = kind === "douyin";
    if (qrHeading) qrHeading.textContent = isDouyin ? "DOUYIN · 抖音二维码" : "WECHAT · 添加个人微信";
    if (qrTip) {
      qrTip.textContent = isDouyin
        ? SITE_CONFIG.contact.douyinNote
        : SITE_CONFIG.contact.wechatNote;
    }
    if (qrModalImg) {
      qrModalImg.src = isDouyin ? SITE_CONFIG.contact.douyinQrUrl : SITE_CONFIG.contact.wechatQrUrl;
      qrModalImg.alt = isDouyin ? "NANA 抖音二维码" : "NANA 个人微信二维码";
    }
    if (qrDownloadLink) {
      qrDownloadLink.href = isDouyin
        ? SITE_CONFIG.contact.douyinQrUrl
        : SITE_CONFIG.contact.wechatQrUrl;
      qrDownloadLink.setAttribute("download", isDouyin ? "NANA-douyin-qr.jpg" : "NANA-wechat-qr.jpg");
      qrDownloadLink.textContent = isDouyin ? "保存抖音二维码 ↓" : "保存微信二维码原图 ↓";
    }
    if (qrCopyDouyinBtn) {
      qrCopyDouyinBtn.style.display = isDouyin ? "block" : "none";
    }
    qrDialog?.showModal();
  }

  document.querySelectorAll("[data-open-qr]").forEach((btn) => {
    btn.addEventListener("click", () => openQrModal(btn.dataset.openQr || "wechat"));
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
