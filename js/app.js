import { SITE_CONFIG } from "./config.js";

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
   1. 3-Act 3D Collectible Stage Controller (Image Crossfade + Optional Video Morph)
   ========================================================================== */
function initHeroStage() {
  const scenes = SITE_CONFIG.hero.scenes;
  const transitions = SITE_CONFIG.hero.transitions || {};
  const imgEls = Array.from(document.querySelectorAll("[data-scene-img]"));
  const tabEls = Array.from(document.querySelectorAll(".scene-tab"));
  const copyWrap = document.getElementById("scene-copy");
  const eyebrowEl = document.getElementById("scene-eyebrow");
  const titleEl = document.getElementById("scene-title");
  const bodyEl = document.getElementById("scene-body");
  const primaryBtn = document.getElementById("scene-primary-btn");
  const secondaryBtn = document.getElementById("scene-secondary-btn");
  const transVideo = document.getElementById("transition-video");

  let activeIndex = 0;
  let isTransitioning = false;

  function applySceneUI(idx) {
    const s = scenes[idx];
    activeIndex = idx;

    imgEls.forEach((img, i) => img.classList.toggle("is-active", i === idx));
    tabEls.forEach((tab, i) => {
      tab.classList.toggle("is-active", i === idx);
      tab.setAttribute("aria-selected", String(i === idx));
    });

    if (copyWrap) copyWrap.classList.add("is-fading");
    setTimeout(() => {
      if (eyebrowEl) eyebrowEl.textContent = s.eyebrow;
      if (titleEl) titleEl.textContent = s.title;
      if (bodyEl) bodyEl.textContent = s.body;
      if (primaryBtn) primaryBtn.textContent = s.primaryAction.label;
      if (secondaryBtn) secondaryBtn.textContent = s.secondaryAction.label;
      if (copyWrap) copyWrap.classList.remove("is-fading");
    }, 180);
  }

  function goToScene(targetIdx) {
    if (targetIdx === activeIndex || targetIdx < 0 || targetIdx >= scenes.length || isTransitioning) {
      return;
    }

    const key = `${activeIndex}->${targetIdx}`;
    const videoUrl = transitions[key];

    if (videoUrl && transVideo) {
      isTransitioning = true;
      transVideo.src = videoUrl;
      transVideo.currentTime = 0;
      transVideo.classList.add("is-playing");
      const finish = () => {
        applySceneUI(targetIdx);
        setTimeout(() => {
          transVideo.classList.remove("is-playing");
          isTransitioning = false;
        }, 120);
      };
      transVideo.onended = finish;
      transVideo.onerror = finish;
      transVideo.play().catch(finish);
    } else {
      applySceneUI(targetIdx);
    }
  }

  function handleAction(spec) {
    if (!spec) return;
    if (spec.action === "next") {
      goToScene(activeIndex + 1);
    } else if (spec.action === "open-about") {
      openAboutModal();
    } else if (spec.href) {
      document.querySelector(spec.href)?.scrollIntoView({ behavior: "smooth" });
    }
  }

  tabEls.forEach((tab) => {
    tab.addEventListener("click", () => goToScene(Number(tab.dataset.goto)));
  });

  primaryBtn?.addEventListener("click", () => handleAction(scenes[activeIndex].primaryAction));
  secondaryBtn?.addEventListener("click", () => handleAction(scenes[activeIndex].secondaryAction));

  // Optional horizontal swipe gesture on mobile hero to step between 01 / 02 / 03
  const stageEl = document.getElementById("stage");
  let touchStartX = 0;
  let touchStartY = 0;
  stageEl?.addEventListener(
    "touchstart",
    (e) => {
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    },
    { passive: true }
  );
  stageEl?.addEventListener(
    "touchend",
    (e) => {
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        if (dx < 0 && activeIndex < scenes.length - 1) goToScene(activeIndex + 1);
        if (dx > 0 && activeIndex > 0) goToScene(activeIndex - 1);
      }
    },
    { passive: true }
  );

  applySceneUI(0);
}

/* ==========================================================================
   2. Warm Cream Editorial Lightbox Modal Controller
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
  let mediaHtml = `
    <div class="modal-media-placeholder">
      <strong>「${work.name}」实拍画面位</strong><br/>
      将高清实拍图或 3–5 秒静音 MP4 放入 assets/works/ 并在 js/config.js 填入 mediaUrl 即可直接播放展示
    </div>
  `;
  if (work.mediaUrl) {
    mediaHtml =
      work.mediaUrl.endsWith(".mp4") || work.mediaUrl.endsWith(".webm")
        ? `<video src="${work.mediaUrl}" controls autoplay muted loop playsinline></video>`
        : `<img src="${work.mediaUrl}" alt="${work.name}" />`;
  }

  openCreamModal(
    `NANA / WORK ${work.index}`,
    `
      <span class="modal-badge">${work.tag} · ${work.accentNote}</span>
      <h2 class="modal-h2" id="modal-title">${work.name}</h2>
      <div class="modal-media">${mediaHtml}</div>
      <p class="modal-quote">${work.quote}</p>
      <p class="modal-p">${work.story}</p>
      <button type="button" class="cream-dark-btn" data-jump-connect>交流这件作品 / 联系 NANA</button>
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
   3. Render Works, Programs & Connect Bindings
   ========================================================================== */
function initContent() {
  const worksGrid = document.getElementById("works-grid");
  SITE_CONFIG.works.forEach((work) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "work-card";

    const media = work.mediaUrl
      ? work.mediaUrl.endsWith(".mp4")
        ? `<video src="${work.mediaUrl}" autoplay muted loop playsinline></video>`
        : `<img src="${work.mediaUrl}" alt="${work.name}" loading="lazy" />`
      : "";

    btn.innerHTML = `
      <div class="work-thumb">
        ${media}
        <span class="work-thumb-index">${work.index}</span>
        <span class="work-thumb-pill">${work.tag}</span>
      </div>
      <div class="work-meta">
        <div class="work-meta-top">
          <h3 class="work-name">${work.name}</h3>
          <span class="work-arrow">↗</span>
        </div>
        <p class="work-summary">${work.summary}</p>
      </div>
    `;
    btn.addEventListener("click", () => openWorkModal(work));
    worksGrid?.appendChild(btn);
  });

  const progGrid = document.getElementById("programs-grid");
  SITE_CONFIG.programs.forEach((prog) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "program-card";
    btn.innerHTML = `
      <span class="program-badge">${prog.badge}</span>
      <h3 class="program-title">${prog.name}</h3>
      <p class="program-desc">${prog.shortDesc}</p>
      <div class="program-foot">
        <span class="program-meta-note">${prog.meta}</span>
        <span class="program-open-cta">查看完整大纲 ↗</span>
      </div>
    `;
    btn.addEventListener("click", () => openProgramModal(prog));
    progGrid?.appendChild(btn);
  });

  document.getElementById("open-faq-btn")?.addEventListener("click", openFaqModal);
  document.getElementById("open-about-btn")?.addEventListener("click", openAboutModal);

  // Contact bindings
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

  if (SITE_CONFIG.contact.douyinShotUrl) {
    const shotCard = document.getElementById("social-shot-card");
    if (shotCard) {
      shotCard.hidden = false;
      shotCard.innerHTML = `<img src="${SITE_CONFIG.contact.douyinShotUrl}" alt="NANA 抖音主页" loading="lazy" />`;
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

  // Top nav solid-scrim on scroll
  const topNav = document.getElementById("top-nav");
  const onScroll = () => topNav?.classList.toggle("is-scrolled", window.scrollY > 40);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

initHeroStage();
initContent();
