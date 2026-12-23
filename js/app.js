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
   1. Darkroom Native Horizontal Swipe Gallery (120Hz Touch Inertia)
   ========================================================================== */
function initDarkroomGallery() {
  const track = document.getElementById("gallery-track");
  const dotsWrap = document.getElementById("gallery-dots");
  const counterEl = document.getElementById("work-counter");
  const prevBtn = document.getElementById("gallery-prev");
  const nextBtn = document.getElementById("gallery-next");
  if (!track) return;

  const works = SITE_CONFIG.works;
  const total = works.length;

  works.forEach((work, idx) => {
    const slide = document.createElement("article");
    slide.className = "work-slide";
    slide.dataset.index = String(idx);

    const hasMedia = work.realMediaUrl && work.realMediaUrl.trim() !== "";
    let mediaMarkup = `
      <div class="slide-empty">
        <span>WORK 0${idx + 1} · REAL FOOTAGE</span>
        <p>待替换为「${work.name}」的真实实拍图或 3–5 秒静音视频</p>
      </div>
    `;
    if (hasMedia) {
      mediaMarkup =
        work.realMediaUrl.endsWith(".mp4") || work.realMediaUrl.endsWith(".webm")
          ? `<video src="${work.realMediaUrl}" autoplay muted loop playsinline></video>`
          : `<img src="${work.realMediaUrl}" alt="${work.name}" loading="lazy" />`;
    }

    slide.innerHTML = `
      <div class="slide-frame">${mediaMarkup}</div>
      <div class="slide-meta">
        <h3 class="slide-title">${work.name}</h3>
        <span class="slide-kind">${work.kind}</span>
      </div>
      <p class="slide-poetic">${work.poetic}</p>
      <details class="slide-story-toggle">
        <summary>展开创作手记</summary>
        <p class="slide-quote">${work.quote}</p>
        <p class="slide-story">${work.story}</p>
      </details>
    `;

    track.appendChild(slide);

    const dot = document.createElement("span");
    dot.className = `gallery-dot${idx === 0 ? " is-active" : ""}`;
    dotsWrap?.appendChild(dot);
  });

  const slides = Array.from(track.querySelectorAll(".work-slide"));
  const dots = Array.from(dotsWrap?.querySelectorAll(".gallery-dot") || []);
  let currentIdx = 0;

  function setActive(idx) {
    currentIdx = Math.max(0, Math.min(total - 1, idx));
    if (counterEl) counterEl.textContent = `${currentIdx + 1} / ${total}`;
    dots.forEach((d, i) => d.classList.toggle("is-active", i === currentIdx));
  }

  function scrollToIndex(idx) {
    const target = slides[Math.max(0, Math.min(total - 1, idx))];
    if (!target) return;
    target.scrollIntoView({ behavior: "smooth", inline: "start", block: "nearest" });
  }

  // Track horizontal swipe position cleanly
  let scrollRaf = null;
  track.addEventListener(
    "scroll",
    () => {
      if (scrollRaf) return;
      scrollRaf = requestAnimationFrame(() => {
        scrollRaf = null;
        const trackLeft = track.getBoundingClientRect().left;
        let closest = 0;
        let minDist = Infinity;
        slides.forEach((s, i) => {
          const dist = Math.abs(s.getBoundingClientRect().left - trackLeft - 22);
          if (dist < minDist) {
            minDist = dist;
            closest = i;
          }
        });
        setActive(closest);
      });
    },
    { passive: true }
  );

  prevBtn?.addEventListener("click", () => scrollToIndex(currentIdx - 1));
  nextBtn?.addEventListener("click", () => scrollToIndex(currentIdx + 1));
}

/* ==========================================================================
   2. Portrait, QR & Contact Bindings
   ========================================================================== */
function initContactsAndMedia() {
  if (SITE_CONFIG.about?.portraitUrl) {
    const slot = document.getElementById("portrait-slot");
    if (slot) slot.innerHTML = `<img src="${SITE_CONFIG.about.portraitUrl}" alt="NANA" loading="lazy" />`;
  }

  if (SITE_CONFIG.contact?.wechatQrUrl) {
    const box = document.getElementById("qr-box");
    if (box) box.innerHTML = `<img src="${SITE_CONFIG.contact.wechatQrUrl}" alt="NANA 微信二维码" />`;
  }

  const wechatVal = document.getElementById("wechat-value");
  const douyinVal = document.getElementById("douyin-value");
  const douyinId = document.getElementById("douyin-id");

  if (wechatVal) wechatVal.textContent = SITE_CONFIG.contact.wechatDisplay;
  if (douyinVal) douyinVal.textContent = SITE_CONFIG.contact.douyinName;
  if (douyinId) douyinId.textContent = SITE_CONFIG.contact.douyinId;

  document.querySelectorAll("[data-copy-wechat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (SITE_CONFIG.contact.wechatId === "NANA_WECHAT_PLACEHOLDER") {
        showToast("上线前在 js/config.js 填入真实微信号即可复制");
        return;
      }
      copyText(SITE_CONFIG.contact.wechatId, "已复制微信号");
    });
  });

  document.querySelectorAll("[data-copy-douyin]").forEach((btn) => {
    btn.addEventListener("click", () => {
      copyText(SITE_CONFIG.contact.douyinId, "已复制抖音号");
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
}

initDarkroomGallery();
initContactsAndMedia();
