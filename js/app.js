import { SITE_CONFIG } from "./config.js?v=17";
import { initMagneticStardust } from "./particles.js?v=15";
import { playChime } from "./sound.js?v=12";
import { mountWorkToy } from "./toys.js?v=16.1";
import { initWebGLCinemaStage } from "./webgl-stage.js?v=15";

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
   1. Ambient Stardust + True 2D Wave-Equation Water Surface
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
  rippleToggleBtn.setAttribute("aria-label", on ? "关闭水波光影" : "开启水波光影");
  const txt = rippleToggleBtn.querySelector(".toggle-text");
  if (txt) txt.textContent = on ? "水波光影" : "水波已关";
});

/* ==========================================================================
   2. Natural Vertical 3-Chapter Scroll Theater (ZERO scroll hijacking!)
      Scrolling through Chapters 0 -> 1 -> 2 plays the real Seedance 2.6 MP4
      AT THE EXACT SAME TIME the chapter copy enters/switches!
   ========================================================================== */
function initScrollStoryTheater() {
  const stageEl = document.getElementById("stage");
  const plates = Array.from(document.querySelectorAll("[data-plate]"));
  const chapters = Array.from(document.querySelectorAll(".story-chapter"));
  const copies = Array.from(document.querySelectorAll(".chapter-copy"));
  const progressBar = document.getElementById("hero-progress-bar");
  const scrollHint = document.getElementById("scroll-hint");

  const videos = {};
  document.querySelectorAll(".trans-video").forEach((v) => {
    videos[v.dataset.trans] = v;
  });

  if (!stageEl || chapters.length === 0) return;

  let currentScene = 0;
  let activeVid = null;
  let activeToken = 0;
  let safetyTimer = null;

  function stopActiveVideo() {
    clearTimeout(safetyTimer);
    safetyTimer = null;
    if (activeVid) {
      activeVid.onended = null;
      activeVid.onerror = null;
      activeVid.classList.remove("is-playing");
      try {
        activeVid.pause();
      } catch {}
      activeVid = null;
    }
  }

  function syncCopyVisibility(sceneIdx) {
    copies.forEach((el) => {
      const active = Number(el.dataset.forScene) === sceneIdx;
      el.classList.toggle("is-active", active);
      el.setAttribute("aria-hidden", String(!active));
    });
  }

  function setRestingPlate(sceneIdx) {
    plates.forEach((img, i) => img.classList.toggle("is-active", i === sceneIdx));
    webglStage?.setScene(sceneIdx);
  }

  function transitionToScene(targetIdx) {
    if (targetIdx === currentScene || targetIdx < 0 || targetIdx > 2) return;

    const fromIdx = currentScene;
    currentScene = targetIdx;
    const token = ++activeToken;

    // 1. SIMULTANEOUSLY switch content + glide character-stage + update scene state!
    stageEl.setAttribute("data-scene", String(targetIdx));
    syncCopyVisibility(targetIdx);

    // 2. Pick matching real Seedance 2.6 transition video (direct adjacent, or nearest directional transition if user flick-scrolled 0->2 or 2->0!)
    let transKey = `${fromIdx}->${targetIdx}`;
    if (!videos[transKey]) {
      transKey = targetIdx > fromIdx ? "1->2" : "1->0";
    }
    const vid = videos[transKey];

    stopActiveVideo();

    if (!vid) {
      setRestingPlate(targetIdx);
      webglStage?.setPaused(false);
      stageEl.setAttribute("aria-busy", "false");
      return;
    }

    // Keep resting plate ready underneath target so there's zero flash on video handoff
    const startPlateIdx = Number(transKey.split("->")[0]);
    plates.forEach((img, i) => img.classList.toggle("is-active", i === startPlateIdx));
    webglStage?.setPaused(true);
    stageEl.setAttribute("aria-busy", "true");

    activeVid = vid;
    const finish = () => {
      if (token !== activeToken) return;
      clearTimeout(safetyTimer);
      safetyTimer = null;
      vid.onended = null;
      vid.onerror = null;

      setRestingPlate(targetIdx);
      webglStage?.setPaused(false);
      stageEl.setAttribute("aria-busy", "false");

      setTimeout(() => {
        if (token === activeToken) {
          vid.classList.remove("is-playing");
          if (activeVid === vid) activeVid = null;
        }
      }, 90);
    };

    vid.onended = finish;
    vid.onerror = finish;
    try {
      vid.currentTime = 0;
    } catch {}
    vid.classList.add("is-playing");

    safetyTimer = setTimeout(finish, 4600);

    const p = vid.play();
    if (p && typeof p.catch === "function") {
      p.catch(finish);
    }
  }

  // Continuous natural scroll listener (ZERO preventDefault, 100% native browser scrolling!)
  let scrollRaf = 0;
  function updateFromScroll() {
    scrollRaf = 0;
    const rect = stageEl.getBoundingClientRect();
    const vh = window.innerHeight || 1;
    const scrollable = Math.max(1, rect.height - vh);
    const scrolled = Math.max(0, Math.min(scrollable, -rect.top));
    const progress = scrolled / scrollable; // 0 at top of Chapter 1 -> 1 at bottom of Chapter 3

    // Smooth 2px bottom progress line
    if (progressBar) {
      progressBar.style.transform = `scaleX(${Math.max(0.04, progress)})`;
    }

    // Fade out opening scroll hint smoothly as user begins scrolling
    if (scrollHint) {
      scrollHint.classList.toggle("is-hidden", scrolled > vh * 0.14);
    }

    // Show top-left brand wordmark cleanly once user scrolls slightly
    document.body.classList.toggle("is-scene-0-top", scrolled < vh * 0.15);

    // Determine which of the 3 vertical chapters owns the viewport center
    // progress 0.00..0.28 -> Scene 0 | 0.28..0.72 -> Scene 1 | 0.72..1.00 -> Scene 2
    // Add tiny hysteresis around boundaries so micro-jitter never thrashes video transitions
    let desired = currentScene;
    if (progress < 0.24) desired = 0;
    else if (progress > 0.30 && progress < 0.69) desired = 1;
    else if (progress > 0.75) desired = 2;

    if (desired !== currentScene) {
      transitionToScene(desired);
    }
  }

  function scheduleScrollUpdate() {
    if (!scrollRaf) {
      scrollRaf = requestAnimationFrame(updateFromScroll);
    }
  }

  window.addEventListener("scroll", scheduleScrollUpdate, { passive: true });
  window.addEventListener("resize", scheduleScrollUpdate, { passive: true });

  document.getElementById("back-to-top")?.addEventListener("click", (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  // Initial sync
  setRestingPlate(0);
  syncCopyVisibility(0);
  updateFromScroll();
}

/* ==========================================================================
   3. Unified Selected Playable Works (#works)
   ========================================================================== */
let destroyLabToy = null;
let activeLabWorkId = SITE_CONFIG.works[0].id;

function initPlayableWorks() {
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
      <button type="button" class="cream-dark-btn" data-jump-connect>喜欢这件作品 · 扫码找 NANA ↗</button>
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
    .map((j) => `<li><strong>${j.step}　·　${j.title}</strong>${j.desc}</li>`)
    .join("");
  openCreamModal(
    "NANA / ABOUT",
    `
      <span class="modal-badge">独立交互创作者 · 青少年 AI 创意陪伴者</span>
      <h2 class="modal-h2" id="modal-title">关于 NANA</h2>
      <p class="modal-quote">「我想做那个愿意把孩子的奇思妙想当真的大人。」</p>
      <p class="modal-p">
        从园林景观到空间视觉，再到如今的 AI 交互创作，我始终对一件事着迷——如何让脑海中那些抽象的情绪、画面与故事，拥有可以被看见、听见和体验的形态。
      </p>
      <p class="modal-p">
        创作带给我的成就感，也让我希望，在 AI 时代，每个孩子都能有更多空间去舒展自己的天性，探索兴趣，发现并发展独有的优势。让他们在创作中获得的思考力、创造力与解决问题的能力，逐渐转化为主动学习、持续成长的内在动力。
      </p>
      <ol class="modal-syllabus modal-about-nodes">${journeyHtml}</ol>
      <p class="modal-p modal-closing-note">
        在 AI 让答案越来越容易获得的时代，我更加珍视孩子提出问题的好奇心、独立判断的能力，以及把想法付诸实践的勇气。
      </p>
      <p class="modal-manifesto">让天性被看见，让优势被发展，让创造力成为学习力。</p>
      <button type="button" class="cream-dark-btn" data-jump-connect>和 NANA 聊聊孩子的想法 ↗</button>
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
}

/* ==========================================================================
   5. Page Content Rendering, Scroll Reveal & Live QR Contacts
   ========================================================================== */
let revealEls = [];

function revealAllImmediately() {
  revealEls.forEach((el) => el.classList.add("is-in"));
}

function initPageContent() {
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
        <span>查看大纲 ↗</span>
      </div>
    `;
    card.addEventListener("click", () => openProgramModal(prog));
    progGrid?.appendChild(card);
  });

  document.getElementById("open-faq-btn")?.addEventListener("click", openFaqModal);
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

initScrollStoryTheater();
initPlayableWorks();
initPageContent();
