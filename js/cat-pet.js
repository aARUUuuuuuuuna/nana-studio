/**
 * Roaming Chibi Black Kitten Companion (Luo-Xiaohei Big-Head Style!)
 * Follows user's mobile taps along the bottom dock, blinks amber eyes, purrs & drops quirky quotes.
 */
import { playCatMeow } from "./sound.js";

const CAT_QUOTES = [
  "喵～我是从袖子里溜出来的",
  "点一下上面的水晶球试试？",
  "今晚想把云朵做成软糖",
  "点作品卡片可以直接上手玩！",
  "嘘，另一只猫在小电视顶上打盹",
];

export function initRoamingKitten() {
  const el = document.createElement("button");
  el.type = "button";
  el.className = "roaming-cat";
  el.id = "roaming-cat";
  el.setAttribute("aria-label", "互动小黑猫彩蛋");
  el.hidden = true;
  el.innerHTML = `
    <span class="cat-bubble" id="cat-bubble"></span>
    <svg viewBox="0 0 64 56" width="46" height="40" aria-hidden="true">
      <!-- Tail -->
      <path class="cat-tail" d="M46 42 Q58 34 55 20" fill="none" stroke="#121218" stroke-width="4.5" stroke-linecap="round"/>
      <!-- Tiny round body -->
      <ellipse cx="32" cy="43" rx="12" ry="9" fill="#121218"/>
      <!-- Big Luo-Xiaohei head -->
      <ellipse cx="30" cy="25" rx="19" ry="15" fill="#121218"/>
      <!-- Pointed ears + sakura inner ear -->
      <polygon points="14,17 17,3 27,13" fill="#121218"/>
      <polygon points="46,17 43,3 33,13" fill="#121218"/>
      <polygon points="16.5,14 18.5,6.5 24,12.5" fill="#e8a8bc"/>
      <polygon points="43.5,14 41.5,6.5 36,12.5" fill="#e8a8bc"/>
      <!-- Glossy amber eyes -->
      <g class="cat-eyes">
        <circle cx="22.5" cy="26" r="4.2" fill="#f0c06c"/>
        <circle cx="37.5" cy="26" r="4.2" fill="#f0c06c"/>
        <circle cx="22.5" cy="26" r="2.2" fill="#151218"/>
        <circle cx="37.5" cy="26" r="2.2" fill="#151218"/>
        <circle cx="21.3" cy="24.5" r="1" fill="#fff"/>
        <circle cx="36.3" cy="24.5" r="1" fill="#fff"/>
      </g>
      <!-- Tiny pink nose -->
      <ellipse cx="30" cy="30.5" rx="1.6" ry="1.1" fill="#e8a8bc"/>
    </svg>
  `;
  document.body.appendChild(el);

  const bubble = el.querySelector("#cat-bubble");
  let active = false;
  let currentX = Math.min(window.innerWidth * 0.72, window.innerWidth - 64);
  let targetX = currentX;
  let quoteIdx = 0;
  let bubbleTimer = null;
  let raf = null;

  function say(text) {
    if (!bubble) return;
    bubble.textContent = text;
    bubble.classList.add("is-shown");
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => bubble.classList.remove("is-shown"), 2400);
  }

  function step() {
    if (!active) return;
    const dx = targetX - currentX;
    if (Math.abs(dx) > 1.2) {
      currentX += dx * 0.085;
      el.classList.add("is-walking");
      el.style.setProperty("--cat-dir", dx < 0 ? "-1" : "1");
    } else {
      el.classList.remove("is-walking");
    }
    el.style.transform = `translate3d(${currentX}px, 0, 0)`;
    raf = requestAnimationFrame(step);
  }

  el.addEventListener("click", (e) => {
    e.stopPropagation();
    playCatMeow((quoteIdx % 3) * 45);
    say(CAT_QUOTES[quoteIdx % CAT_QUOTES.length]);
    quoteIdx++;
  });

  window.addEventListener(
    "pointerdown",
    (e) => {
      if (!active || e.target.closest("#roaming-cat") || e.target.closest("dialog")) return;
      const clamped = Math.max(16, Math.min(window.innerWidth - 64, e.clientX - 23));
      targetX = clamped;
    },
    { passive: true }
  );

  return {
    toggle() {
      active = !active;
      el.hidden = !active;
      if (active) {
        playCatMeow(20);
        currentX = Math.min(window.innerWidth * 0.72, window.innerWidth - 64);
        targetX = currentX;
        el.style.transform = `translate3d(${currentX}px, 0, 0)`;
        say("喵！点屏幕任意位置我就跑过去");
        raf = requestAnimationFrame(step);
      } else {
        cancelAnimationFrame(raf);
      }
      return active;
    },
    isActive() {
      return active;
    },
  };
}
