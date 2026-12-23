import { SITE_CONFIG } from "./config.js";
import { createFluidCanvas } from "./fluid.js";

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
   1. Boot Real-Time WebGL Fluid Simulation
   ========================================================================== */
const fluidCanvas = document.getElementById("fluid-canvas");
const fluid = fluidCanvas ? createFluidCanvas(fluidCanvas) : { burst() {} };

const touchNote = document.getElementById("touch-note");
let touchedOnce = false;
window.addEventListener(
  "pointermove",
  () => {
    if (!touchedOnce && touchNote) {
      touchedOnce = true;
      touchNote.textContent = "你留下的痕迹，正在画面里流动";
      touchNote.classList.add("is-touched");
    }
  },
  { passive: true }
);

// Trigger opening cover typography mask reveal
requestAnimationFrame(() => {
  document.querySelector(".cover-section")?.classList.add("is-ready");
});

/* ==========================================================================
   2. Render Codrops Editorial Accordion Works Index (No AI Slop Images)
   ========================================================================== */
function initWorksIndex() {
  const container = document.getElementById("works-index");
  if (!container) return;

  SITE_CONFIG.works.forEach((work, index) => {
    const entry = document.createElement("article");
    entry.className = `work-entry${index === 0 ? " is-open" : ""}`;

    // Only render real user media if configured (skip AI-generated placeholders in V3)
    const hasRealMedia = work.realMediaUrl && work.realMediaUrl.trim() !== "";
    let mediaMarkup = `
      <div class="work-media-slot">
        <span>REAL FOOTAGE SLOT</span>
        <p>待替换为「${work.name}」的真实实拍图或 3–5 秒短视频（在 js/config.js 填 realMediaUrl）</p>
      </div>
    `;
    if (hasRealMedia) {
      mediaMarkup = work.realMediaUrl.endsWith(".mp4") || work.realMediaUrl.endsWith(".webm")
        ? `<video src="${work.realMediaUrl}" autoplay muted loop playsinline></video>`
        : `<img src="${work.realMediaUrl}" alt="${work.name}" loading="lazy" />`;
    }

    entry.innerHTML = `
      <button type="button" class="work-trigger" aria-expanded="${index === 0}">
        <div class="work-trigger-top">
          <h2 class="work-title">${work.name}</h2>
          <span class="work-toggle-icon">${index === 0 ? "−" : "+"}</span>
        </div>
        <div class="work-meta-line">
          <span>${work.poetic}</span>
          <span class="work-medium">${work.kind}</span>
        </div>
      </button>
      <div class="work-drawer">
        <div class="work-drawer-inner">
          <div class="work-drawer-content">
            <div class="work-media-frame">${mediaMarkup}</div>
            <p class="work-quote">${work.quote}</p>
            <p class="work-story">${work.story}</p>
          </div>
        </div>
      </div>
    `;

    const trigger = entry.querySelector(".work-trigger");
    const icon = entry.querySelector(".work-toggle-icon");
    trigger.addEventListener("click", () => {
      const opening = !entry.classList.contains("is-open");
      container.querySelectorAll(".work-entry.is-open").forEach((other) => {
        other.classList.remove("is-open");
        other.querySelector(".work-trigger")?.setAttribute("aria-expanded", "false");
        const oi = other.querySelector(".work-toggle-icon");
        if (oi) oi.textContent = "+";
      });
      if (opening) {
        entry.classList.add("is-open");
        trigger.setAttribute("aria-expanded", "true");
        icon.textContent = "−";
        fluid.burst(3);
      }
    });

    container.appendChild(entry);
  });
}

/* ==========================================================================
   3. Trace Experiment — Dissolve Any Thought Directly into Live WebGL Fluid
   ========================================================================== */
const echoLayer = document.getElementById("fluid-echo-layer");

function castThoughtIntoFluid(text) {
  const clean = text.trim();
  if (!clean) return;

  fluid.burst(5);

  if (echoLayer) {
    const el = document.createElement("span");
    el.className = "fluid-echo-word";
    el.textContent = clean;
    el.style.left = `${28 + Math.random() * 44}%`;
    el.style.top = `${38 + Math.random() * 28}%`;
    echoLayer.appendChild(el);
    setTimeout(() => el.remove(), 4800);
  }
  showToast(`「${clean}」已化入画面`);
}

document.querySelectorAll(".trace-word").forEach((btn) => {
  btn.addEventListener("click", () => castThoughtIntoFluid(btn.textContent));
});

const traceForm = document.getElementById("trace-form");
const traceInput = document.getElementById("trace-input");
traceForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!traceInput.value.trim()) {
    showToast("先写下一句奇思妙想");
    return;
  }
  castThoughtIntoFluid(traceInput.value);
  traceInput.value = "";
});

/* ==========================================================================
   4. Portrait, QR & Contact Bindings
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

initWorksIndex();
initContactsAndMedia();
