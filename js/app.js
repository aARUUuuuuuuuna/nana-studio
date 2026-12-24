import { SITE_CONFIG } from "./config.js";
import {
  playBubble,
  playCatMeow,
  playChime,
  playMusicBoxArp,
  playTvClick,
  playWindowKnock,
  toggleMute,
} from "./sound.js";
import { mountWorkToy } from "./toys.js";
import { initRoamingKitten } from "./cat-pet.js";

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
   1. 3-Act Interactive 3D Stage + Live Clickable Props & Audio FX
   ========================================================================== */
function initInteractiveStage() {
  const scenes = SITE_CONFIG.hero.scenes;
  const transitions = SITE_CONFIG.hero.transitions || {};
  const imgEls = Array.from(document.querySelectorAll("[data-scene-img]"));
  const hotspotGroups = Array.from(document.querySelectorAll("[data-hotspot-group]"));
  const tabEls = Array.from(document.querySelectorAll(".scene-tab"));
  const copyWrap = document.getElementById("scene-copy");
  const eyebrowEl = document.getElementById("scene-eyebrow");
  const titleEl = document.getElementById("scene-title");
  const bodyEl = document.getElementById("scene-body");
  const primaryBtn = document.getElementById("scene-primary-btn");
  const secondaryBtn = document.getElementById("scene-secondary-btn");
  const transVideo = document.getElementById("transition-video");
  const fxLayer = document.getElementById("fx-layer");
  const bubbleEl = document.getElementById("scene-bubble");
  const winLampFx = document.getElementById("win-lamp-fx");
  const crtFx = document.getElementById("crt-channel-fx");

  let activeIndex = 0;
  let isTransitioning = false;
  let bubbleTimer = null;
  let starCollect = 0;
  let tvChannel = 0;
  let winState = 0;
  let catMsgIdx = 0;

  const CRT_CHANNELS = [
    null, // Channel 0 = original star graphic on artwork
    "◉_◉\n脑洞电波",
    "♥_♥\n喵星频道",
    "♪ 造梦中\nCH-03",
  ];

  const SLEEVE_LINES = [
    "喵～袖子里藏着 100 个还没写完的脑洞",
    "嘘！快切到 03 看我们爬上小电视",
    "我想把今晚的风做成樱花棉花糖",
  ];

  const TOWER_CAT_LINES = [
    "左猫：她又在熬夜给孩子写小玩具了",
    "右猫：别光戳我，快去点下面 4 个可玩作品！",
    "双猫合唱：喵～✨ 奇思妙想已上线",
  ];

  function popBubble(text) {
    if (!bubbleEl) return;
    bubbleEl.textContent = text;
    bubbleEl.classList.add("is-visible");
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => bubbleEl.classList.remove("is-visible"), 2600);
  }

  function burstSparks(pctX, pctY, count = 12) {
    if (!fxLayer) return;
    for (let i = 0; i < count; i++) {
      const sp = document.createElement("span");
      sp.className = `fx-spark${i % 2 === 0 ? " is-pink" : ""}`;
      sp.style.left = `${pctX}%`;
      sp.style.top = `${pctY}%`;
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const dist = 28 + Math.random() * 44;
      sp.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
      sp.style.setProperty("--dy", `${Math.sin(angle) * dist}px`);
      fxLayer.appendChild(sp);
      setTimeout(() => sp.remove(), 760);
    }
  }

  function resetScene03Overlays() {
    winLampFx?.classList.remove("is-off", "is-bright");
    crtFx?.classList.remove("is-shown");
    tvChannel = 0;
    winState = 0;
  }

  function applySceneUI(idx) {
    const s = scenes[idx];
    activeIndex = idx;

    imgEls.forEach((img, i) => img.classList.toggle("is-active", i === idx));
    hotspotGroups.forEach((grp, i) => grp.classList.toggle("is-active", i === idx));
    tabEls.forEach((tab, i) => {
      tab.classList.toggle("is-active", i === idx);
      tab.setAttribute("aria-selected", String(i === idx));
    });

    if (idx !== 2) resetScene03Overlays();

    if (copyWrap) copyWrap.classList.add("is-fading");
    setTimeout(() => {
      if (eyebrowEl) eyebrowEl.textContent = s.eyebrow;
      if (titleEl) titleEl.textContent = s.title;
      if (bodyEl) bodyEl.textContent = s.body;
      if (primaryBtn) primaryBtn.textContent = s.primaryAction.label;
      if (secondaryBtn) secondaryBtn.textContent = s.secondaryAction.label;
      if (copyWrap) copyWrap.classList.remove("is-fading");
    }, 170);
  }

  function goToScene(targetIdx) {
    if (targetIdx === activeIndex || targetIdx < 0 || targetIdx >= scenes.length || isTransitioning) {
      return;
    }
    playChime(targetIdx + 1);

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

  // Bind every interactive prop inside the 3 scenes!
  document.querySelectorAll(".hotspot").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const prop = btn.dataset.prop;
      const lx = parseFloat(btn.style.left);
      const ty = parseFloat(btn.style.top);
      burstSparks(lx, ty, 14);

      if (prop === "orb") {
        playMusicBoxArp();
        popBubble("月亮上睡着两只黑猫 ✨ 点 02 看它们从袖口钻出来");
      } else if (prop === "hand") {
        playChime(4);
        popBubble("击掌成功！把你的奇思妙想交给我");
      } else if (prop === "palm-cat") {
        starCollect++;
        playCatMeow(60);
        playChime(starCollect);
        popBubble(`喵～掌心黑猫帮你摘下第 ${starCollect} 颗念头小金星 ✨`);
      } else if (prop === "sleeve-cat") {
        playCatMeow(-20);
        popBubble(SLEEVE_LINES[catMsgIdx % SLEEVE_LINES.length]);
        catMsgIdx++;
      } else if (prop === "tower-cats") {
        playCatMeow(0);
        setTimeout(() => playCatMeow(90), 140);
        popBubble(TOWER_CAT_LINES[catMsgIdx % TOWER_CAT_LINES.length]);
        catMsgIdx++;
      } else if (prop === "tower-win") {
        playWindowKnock();
        winState = (winState + 1) % 3;
        winLampFx?.classList.remove("is-off", "is-bright");
        if (winState === 1) {
          winLampFx?.classList.add("is-bright");
          popBubble("叩叩——暖窗亮起来了，另一座城也收到了微光");
        } else if (winState === 2) {
          winLampFx?.classList.add("is-off");
          popBubble("嘘，关灯休息一秒钟，再敲一下重新点亮");
        } else {
          popBubble("暖光恢复啦 ✨");
        }
      } else if (prop === "tower-whale") {
        playBubble();
        setTimeout(playBubble, 110);
        popBubble("粉鲸鱼在冰块里游了一圈，吐出一串发光气泡 🫧");
      } else if (prop === "tower-tv") {
        playTvClick();
        tvChannel = (tvChannel + 1) % CRT_CHANNELS.length;
        const screenText = CRT_CHANNELS[tvChannel];
        if (!screenText) {
          crtFx?.classList.remove("is-shown");
          popBubble("切回默认频道：笑脸星星 ★");
        } else {
          if (crtFx) {
            crtFx.innerText = screenText;
            crtFx.classList.add("is-shown");
          }
          popBubble(`小电视已切台 → ${screenText.replace("\n", " ")}`);
        }
      }
    });
  });

  function handleAction(spec) {
    if (!spec) return;
    if (spec.action === "next") goToScene(activeIndex + 1);
    else if (spec.action === "open-about") openAboutModal();
    else if (spec.href) document.querySelector(spec.href)?.scrollIntoView({ behavior: "smooth" });
  }

  tabEls.forEach((tab) => {
    tab.addEventListener("click", () => goToScene(Number(tab.dataset.goto)));
  });

  primaryBtn?.addEventListener("click", () => handleAction(scenes[activeIndex].primaryAction));
  secondaryBtn?.addEventListener("click", () => handleAction(scenes[activeIndex].secondaryAction));

  // Horizontal swipe gesture on mobile hero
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
   2. Warm Cream Editorial + Playable Mini-Toy Modal Controller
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

const WORK_PLAY_HINTS = {
  voice: "可试玩 · 麦克风/按住发声",
  window: "可试玩 · 敲窗等远方回信",
  mor: "可试玩 · 选色划出留痕",
  tree: "可试玩 · 划过点亮星火树",
};

function openWorkModal(work) {
  playChime(2);
  openCreamModal(
    `NANA / PLAYABLE WORK ${work.index}`,
    `
      <span class="modal-badge">${work.tag} · ${work.accentNote}</span>
      <h2 class="modal-h2" id="modal-title">${work.name}</h2>
      <div class="toy-mount" id="toy-mount"></div>
      <p class="modal-quote">${work.quote}</p>
      <p class="modal-p">${work.story}</p>
      <button type="button" class="cream-dark-btn" data-jump-connect>喜欢这种互动感 · 联系 NANA</button>
    `
  );
  const mountEl = document.getElementById("toy-mount");
  if (mountEl) {
    destroyActiveToy = mountWorkToy(work.id, mountEl);
  }
  bindModalJumpers();
}

function openProgramModal(prog) {
  playChime(1);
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
  playChime(0);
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
   3. Render Playable Works, Programs, Sound/Cat Toggles & Contacts
   ========================================================================== */
function initContent() {
  const worksGrid = document.getElementById("works-grid");
  // Order voice & window first since they're the most immediate mobile jaw-droppers
  const orderedWorks = [...SITE_CONFIG.works].sort((a, b) => {
    const order = ["voice", "window", "mor", "tree"];
    return order.indexOf(a.id) - order.indexOf(b.id);
  });

  orderedWorks.forEach((work) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "work-card";
    btn.innerHTML = `
      <div class="work-card-top">
        <span class="work-play-badge">▶ ${WORK_PLAY_HINTS[work.id] || "可互动试玩"}</span>
        <span class="work-tag-label">${work.tag}</span>
      </div>
      <h3 class="work-name">${work.name}</h3>
      <p class="work-summary">${work.summary}</p>
      <div class="work-foot">
        <span>点开直接上手玩 10 秒</span>
        <span>↗</span>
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
        <span>查看完整大纲 ↗</span>
      </div>
    `;
    btn.addEventListener("click", () => openProgramModal(prog));
    progGrid?.appendChild(btn);
  });

  document.getElementById("open-faq-btn")?.addEventListener("click", openFaqModal);
  document.getElementById("open-about-btn")?.addEventListener("click", openAboutModal);

  // Sound toggle
  const soundBtn = document.getElementById("sound-toggle-btn");
  soundBtn?.addEventListener("click", () => {
    const isNowMuted = toggleMute();
    soundBtn.textContent = isNowMuted ? "🔇" : "🔊";
    showToast(isNowMuted ? "已静音" : "已开启互动音效");
  });

  // Roaming Black Kitten Companion toggle
  const catPet = initRoamingKitten();
  const catBtnTop = document.getElementById("cat-toggle-btn");
  const catBtnPractice = document.getElementById("practice-cat-btn");

  function onToggleCat() {
    const on = catPet.toggle();
    catBtnTop?.classList.toggle("is-on", on);
    if (!on) showToast("小黑猫回袖子里睡觉啦");
  }
  catBtnTop?.addEventListener("click", onToggleCat);
  catBtnPractice?.addEventListener("click", onToggleCat);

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

initInteractiveStage();
initContent();
