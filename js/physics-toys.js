/**
 * NANA V11 · Tactile 2D Rigid-Body Physics Art-Toy Playground (60/120fps)
 * Grab, fling, bounce, slam, stack, shake-explode, and switch Zero-G / Gravity!
 * All 9 bespoke NANA luxury art-toy objects tumble into the stage from second 0,
 * react to fast cursor sweeps, make material-specific sounds on impact, and spawn
 * sparks + whimsical kid-idea bubbles on collision!
 */
import {
  playBubble,
  playCatBoop,
  playChime,
  playChromeClank,
  playGlassPing,
  playMusicBoxArp,
  playWindowKnock,
  playZeroGWhoosh,
} from "./sound.js?v=11";

const WILD_IDEAS = [
  "「把奶奶喊你名字的声波，做成一幅发光的画」",
  "「给两座城各装一扇窗，敲一下这边，那边就亮灯」",
  "「用古老蒙古文字母，种一棵伸手就会发光的树」",
  "「让两只小黑猫在透明水晶球里看月亮打呼噜」",
  "「如果一只粉色鲸鱼住在融化不了的玻璃冰块里」",
  "「摇一摇手机，整间暗夜房间就会飘起失重星尘」",
  "「孩子负责天马行空，我们一起做成能玩的作品」",
  "「把你的颜色染进文字里，看展的人本身就是画」",
];

const TOY_TEMPLATES = [
  { kind: "window", label: "暖光拱窗", r: 44, sound: "wood", accent: "#f4c878" },
  { kind: "whale", label: "粉鲸冰砖", r: 44, sound: "glass", accent: "#f2a4be" },
  { kind: "crt", label: "星星电视", r: 45, sound: "wood", accent: "#f7d486" },
  { kind: "cats", label: "双黑猫胶囊", r: 46, sound: "cat", accent: "#e8a8bc" },
  { kind: "orb", label: "弯月水晶球", r: 40, sound: "glass", accent: "#ffd98a" },
  { kind: "vinyl", label: "声波黑胶", r: 42, sound: "chime", accent: "#e8a8bc" },
  { kind: "chromeN", label: "液态银 N", r: 36, sound: "chrome", accent: "#dce6ff" },
  { kind: "idea", label: "脑洞胶囊", r: 42, sound: "bubble", accent: "#f2a4be" },
  { kind: "medallion", label: "黑丝绣徽", r: 38, sound: "chime", accent: "#e8a8bc" },
];

export function initPhysicsPlayground(canvas, hooks = {}) {
  if (!canvas) return null;
  const ctx = canvas.getContext("2d");
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  let w = 1;
  let h = 1;
  let zeroG = false;
  let soundUnlocked = false;
  let ideaIdx = 0;

  const bodies = [];
  const sparks = [];
  const popTexts = [];

  // Pointer state
  let ptrX = -9999;
  let ptrY = -9999;
  let prevPtrX = -9999;
  let prevPtrY = -9999;
  let ptrVx = 0;
  let ptrVy = 0;
  let grabbed = null;
  let grabOffsetX = 0;
  let grabOffsetY = 0;
  let pointerDownTime = 0;
  let pointerMovedDist = 0;
  let hoveredBody = null;

  function isMobile() {
    return w < 860;
  }

  function toyScale() {
    return isMobile() ? 0.72 : 1.0;
  }

  function floorY() {
    // Keep toys resting cleanly ABOVE the bottom control dock
    return h - (isMobile() ? 114 : 94);
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    w = Math.max(300, rect.width);
    h = Math.max(480, rect.height);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Clamp existing bodies smoothly inside new bounds
    const fY = floorY();
    for (const b of bodies) {
      b.r = b.baseR * toyScale();
      b.x = Math.max(b.r + 8, Math.min(w - b.r - 8, b.x));
      b.y = Math.min(fY - b.r, b.y);
    }
  }

  function spawnBody(template, x, y, vx = 0, vy = 0) {
    const sc = toyScale();
    const b = {
      id: Math.random().toString(36).slice(2, 8),
      kind: template.kind,
      label: template.label,
      sound: template.sound,
      accent: template.accent,
      baseR: template.r,
      r: template.r * sc,
      mass: (template.r / 40) * (template.r / 40),
      x,
      y,
      vx,
      vy,
      angle: (Math.random() - 0.5) * 0.5,
      va: (Math.random() - 0.5) * 0.06,
      lit: true,
      mood: 0, // changes CRT face / cat blink / pulse
      hitFlash: 0,
      seed: Math.random() * 100,
    };
    bodies.push(b);
    return b;
  }

  function seedInitialToys() {
    bodies.length = 0;
    // Drop toys onto LEFT and RIGHT wings so NANA's 3D figure in the center stays glorious & unobstructed!
    const count = isMobile() ? 6 : 9;
    const chosen = TOY_TEMPLATES.slice(0, count);

    chosen.forEach((tpl, i) => {
      const isLeft = i % 2 === 0;
      let spawnX;
      if (isMobile()) {
        spawnX = isLeft
          ? 44 + Math.random() * (w * 0.28)
          : w - 44 - Math.random() * (w * 0.28);
      } else {
        spawnX = isLeft
          ? 70 + Math.random() * (w * 0.24)
          : w - 70 - Math.random() * (w * 0.24);
      }
      const spawnY = -40 - i * 85;
      const vx = (isLeft ? 1 : -1) * (0.6 + Math.random() * 1.4);
      spawnBody(tpl, spawnX, spawnY, vx, 1.5 + Math.random() * 2);
    });
  }

  function emitSparks(x, y, color, count = 8, speed = 4.2) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = (0.4 + Math.random() * 0.9) * speed;
      sparks.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 0.6,
        r: 1.4 + Math.random() * 2.2,
        life: 1,
        color,
      });
    }
    if (sparks.length > 90) sparks.splice(0, sparks.length - 90);
  }

  function emitPopText(x, y, text) {
    popTexts.push({
      x: Math.max(120, Math.min(w - 120, x)),
      y: Math.max(96, Math.min(floorY() - 50, y - 34)),
      vy: -0.55,
      text,
      life: 1,
    });
    if (popTexts.length > 4) popTexts.shift();
  }

  let lastSoundMs = 0;
  function triggerToySound(body, impact = 0.7) {
    if (!soundUnlocked) return;
    const now = performance.now();
    if (now - lastSoundMs < 65) return;
    lastSoundMs = now;

    if (body.sound === "glass") playGlassPing(impact);
    else if (body.sound === "wood") playWindowKnock(impact);
    else if (body.sound === "cat") playCatBoop();
    else if (body.sound === "chrome") playChromeClank(impact);
    else if (body.sound === "bubble") playBubble();
    else playChime(Math.floor(Math.random() * 7), 0.065);
  }

  function triggerToySpecial(body) {
    body.hitFlash = 1;
    body.mood = (body.mood + 1) % 3;
    emitSparks(body.x, body.y, body.accent, 14, 5.2);
    triggerToySound(body, 1.0);

    if (body.kind === "window") {
      body.lit = !body.lit;
      hooks.onWhisper?.(body.lit ? "「叩叩——另一座城的窗为你亮起来了。」" : "「窗灯轻暗，留一抹夜色。」");
    } else if (body.kind === "cats") {
      hooks.onWhisper?.("「喵呜——两只小黑猫被你逗开心了！」");
    } else if (body.kind === "idea") {
      const idea = WILD_IDEAS[ideaIdx % WILD_IDEAS.length];
      ideaIdx++;
      emitPopText(body.x, body.y, idea);
      hooks.onWhisper?.(`抽中一颗脑洞：${idea}`);
    } else if (body.kind === "crt") {
      hooks.onWhisper?.("「星星电视切换了隐藏表情 ★▽★」");
    } else if (body.kind === "orb") {
      playMusicBoxArp();
      hooks.onWhisper?.("「弯月水晶球把今晚的念头封存好了。」");
    } else if (body.kind === "whale") {
      hooks.onWhisper?.("「粉鲸在透明冰砖里甩了一下尾巴～」");
    } else if (body.kind === "vinyl") {
      body.va += 0.35;
      playMusicBoxArp();
      hooks.onWhisper?.("「声波黑胶转起来了——听见那句呼唤了吗？」");
    }
  }

  function findBodyAt(x, y) {
    for (let i = bodies.length - 1; i >= 0; i--) {
      const b = bodies[i];
      if (Math.hypot(x - b.x, y - b.y) <= b.r * 1.12) return b;
    }
    return null;
  }

  function getLocalPos(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function onPointerDown(e) {
    soundUnlocked = true;
    const p = getLocalPos(e);
    ptrX = prevPtrX = p.x;
    ptrY = prevPtrY = p.y;
    ptrVx = ptrVy = 0;

    const hit = findBodyAt(p.x, p.y);
    if (hit) {
      e.preventDefault();
      grabbed = hit;
      grabOffsetX = hit.x - p.x;
      grabOffsetY = hit.y - p.y;
      pointerDownTime = performance.now();
      pointerMovedDist = 0;
      // Bring grabbed toy to front
      const idx = bodies.indexOf(hit);
      if (idx >= 0) {
        bodies.splice(idx, 1);
        bodies.push(hit);
      }
      hit.hitFlash = 0.7;
      canvas.setPointerCapture?.(e.pointerId);
      canvas.classList.add("is-grabbing");
    }
  }

  function onPointerMove(e) {
    const p = getLocalPos(e);
    ptrVx = p.x - ptrX;
    ptrVy = p.y - ptrY;
    prevPtrX = ptrX;
    prevPtrY = ptrY;
    ptrX = p.x;
    ptrY = p.y;

    if (grabbed) {
      e.preventDefault();
      pointerMovedDist += Math.hypot(ptrVx, ptrVy);
      return;
    }

    // Hover detection & gentle kinetic nudge when sweeping mouse fast through toys!
    const hit = findBodyAt(p.x, p.y);
    hoveredBody = hit;
    canvas.classList.toggle("is-hovering-toy", Boolean(hit));

    const speed = Math.hypot(ptrVx, ptrVy);
    if (hit && speed > 4 && e.pointerType === "mouse") {
      hit.vx += Math.max(-7, Math.min(7, ptrVx * 0.22));
      hit.vy += Math.max(-7, Math.min(7, ptrVy * 0.22));
      hit.va += ptrVx * 0.008;
      hit.hitFlash = Math.max(hit.hitFlash, 0.45);
      if (speed > 16) {
        emitSparks(hit.x, hit.y, hit.accent, 3, 2.8);
      }
    }
  }

  function onPointerUp(e) {
    if (!grabbed) return;
    const elapsed = performance.now() - pointerDownTime;
    const body = grabbed;
    grabbed = null;
    canvas.classList.remove("is-grabbing");
    try {
      canvas.releasePointerCapture?.(e.pointerId);
    } catch {}

    if (elapsed < 260 && pointerMovedDist < 14) {
      // Quick tap / poke on toy -> playful hop + special Easter egg!
      body.vy -= zeroG ? 2.5 : 8.5;
      body.va += (Math.random() - 0.5) * 0.18;
      triggerToySpecial(body);
    } else {
      // Fling with tactile momentum!
      body.vx = Math.max(-26, Math.min(26, ptrVx * 1.15));
      body.vy = Math.max(-26, Math.min(26, ptrVy * 1.15));
      body.va = Math.max(-0.28, Math.min(0.28, ptrVx * 0.015));
      triggerToySound(body, Math.min(1, Math.hypot(body.vx, body.vy) / 14));
      emitSparks(body.x, body.y, body.accent, 8, 4.4);
    }
  }

  canvas.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove, { passive: false });
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerUp);
  window.addEventListener("resize", resize);

  resize();
  seedInitialToys();

  /* ========================================================================
     Physics Simulation Step
     ======================================================================== */
  function stepPhysics(t) {
    const fY = floorY();
    const topWall = 62;
    const gravity = zeroG ? 0 : 0.46;
    const airDrag = zeroG ? 0.992 : 0.994;

    for (const b of bodies) {
      b.hitFlash = Math.max(0, b.hitFlash - 0.045);

      if (b === grabbed) {
        const tx = ptrX + grabOffsetX;
        const ty = ptrY + grabOffsetY;
        b.vx = (tx - b.x) * 0.45;
        b.vy = (ty - b.y) * 0.45;
        b.x += b.vx;
        b.y += b.vy;
        b.va = b.va * 0.85 + b.vx * 0.008;
        b.angle += b.va;
        continue;
      }

      if (zeroG) {
        // Gentle dreamy zero-G orbital float + subtle buoyancy
        b.vx += Math.sin(t * 0.7 + b.seed) * 0.014;
        b.vy += Math.cos(t * 0.55 + b.seed * 1.3) * 0.014;
      } else {
        b.vy += gravity;
      }

      b.vx *= airDrag;
      b.vy *= airDrag;
      b.va *= 0.985;

      b.x += b.vx;
      b.y += b.vy;
      b.angle += b.va;

      const bounce = b.kind === "orb" ? 0.84 : 0.68;

      // Walls & floor
      if (b.x - b.r < 10) {
        b.x = 10 + b.r;
        if (Math.abs(b.vx) > 2.5) {
          emitSparks(b.x - b.r, b.y, b.accent, 4, 2.8);
          triggerToySound(b, Math.min(1, Math.abs(b.vx) / 14));
        }
        b.vx = Math.abs(b.vx) * bounce;
      } else if (b.x + b.r > w - 10) {
        b.x = w - 10 - b.r;
        if (Math.abs(b.vx) > 2.5) {
          emitSparks(b.x + b.r, b.y, b.accent, 4, 2.8);
          triggerToySound(b, Math.min(1, Math.abs(b.vx) / 14));
        }
        b.vx = -Math.abs(b.vx) * bounce;
      }

      if (b.y + b.r > fY) {
        b.y = fY - b.r;
        if (b.vy > 3.2) {
          b.hitFlash = Math.min(1, b.vy / 16);
          emitSparks(b.x, fY, b.accent, 5, 3.2);
          triggerToySound(b, Math.min(1, b.vy / 16));
        }
        b.vy = -Math.abs(b.vy) * bounce;
        if (!zeroG && Math.abs(b.vy) < 0.8) b.vy = 0;
        b.vx *= 0.93;
        b.va = b.vx / Math.max(20, b.r);
      } else if (b.y - b.r < topWall && b.vy < 0 && b.y > -20) {
        b.y = topWall + b.r;
        b.vy = Math.abs(b.vy) * bounce;
      }
    }

    // Circle-to-circle elastic collisions with impulse & spin transfer
    for (let iter = 0; iter < 2; iter++) {
      for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) {
          const a = bodies[i];
          const b = bodies[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);
          const minDist = a.r + b.r + 2;

          if (dist < minDist && dist > 0.001) {
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = minDist - dist;

            const totalM = a.mass + b.mass;
            const ratioA = a === grabbed ? 0 : b === grabbed ? 1 : b.mass / totalM;
            const ratioB = b === grabbed ? 0 : a === grabbed ? 1 : a.mass / totalM;

            a.x -= nx * overlap * ratioA;
            a.y -= ny * overlap * ratioA;
            b.x += nx * overlap * ratioB;
            b.y += ny * overlap * ratioB;

            const rvx = b.vx - a.vx;
            const rvy = b.vy - a.vy;
            const velAlongNormal = rvx * nx + rvy * ny;

            if (velAlongNormal < 0) {
              const e = 0.72;
              const jImp = (-(1 + e) * velAlongNormal) / (1 / a.mass + 1 / b.mass);
              if (a !== grabbed) {
                a.vx -= (jImp / a.mass) * nx;
                a.vy -= (jImp / a.mass) * ny;
                a.va += (rvy * nx - rvx * ny) * 0.003;
              }
              if (b !== grabbed) {
                b.vx += (jImp / b.mass) * nx;
                b.vy += (jImp / b.mass) * ny;
                b.va -= (rvy * nx - rvx * ny) * 0.003;
              }

              const impact = Math.abs(velAlongNormal);
              if (impact > 3.6 && iter === 0) {
                const cx = a.x + nx * a.r;
                const cy = a.y + ny * a.r;
                a.hitFlash = Math.min(1, impact / 12);
                b.hitFlash = Math.min(1, impact / 12);
                emitSparks(cx, cy, a.accent, 7, 4.0);
                triggerToySound(a, Math.min(1, impact / 12));

                // Slamming the Idea Capsule hard pops a surprise kid-idea bubble!
                if ((a.kind === "idea" || b.kind === "idea") && impact > 7.5) {
                  const idea = WILD_IDEAS[ideaIdx % WILD_IDEAS.length];
                  ideaIdx++;
                  emitPopText(cx, cy, idea);
                }
                if (a.kind === "crt" && impact > 5.5) a.mood = (a.mood + 1) % 3;
                if (b.kind === "crt" && impact > 5.5) b.mood = (b.mood + 1) % 3;
              }
            }
          }
        }
      }
    }
  }

  /* ========================================================================
     Bespoke Luxury 3D-Shaded Canvas Renderers for All 9 NANA Art-Toys
     ======================================================================== */
  function drawRoundedRect(x, y, rw, rh, rad) {
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + rw, y, x + rw, y + rh, rad);
    ctx.arcTo(x + rw, y + rh, x, y + rh, rad);
    ctx.arcTo(x, y + rh, x, y, rad);
    ctx.arcTo(x, y, x + rw, y, rad);
    ctx.closePath();
  }

  function drawToy(b, t) {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);

    const r = b.r;
    const isHov = b === hoveredBody || b === grabbed;
    const flash = b.hitFlash;

    // Soft outer darkroom aura
    if (isHov || flash > 0.1) {
      const aura = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 1.48);
      aura.addColorStop(0, `rgba(232, 168, 188, ${0.22 + flash * 0.25})`);
      aura.addColorStop(1, "transparent");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.48, 0, Math.PI * 2);
      ctx.fill();
    }

    if (b.kind === "window") {
      // Warm Wooden Arched Window Box
      const s = r * 0.88;
      drawRoundedRect(-s, -s, s * 2, s * 2, s * 0.24);
      const wood = ctx.createLinearGradient(-s, -s, s, s);
      wood.addColorStop(0, "#7c5c43");
      wood.addColorStop(0.5, "#4c3626");
      wood.addColorStop(1, "#2a1d14");
      ctx.fillStyle = wood;
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 224, 174, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Inner arched glass pane
      ctx.beginPath();
      ctx.arc(0, -s * 0.08, s * 0.56, Math.PI, 0);
      ctx.lineTo(s * 0.56, s * 0.66);
      ctx.lineTo(-s * 0.56, s * 0.66);
      ctx.closePath();
      if (b.lit) {
        const candle = 0.85 + 0.15 * Math.sin(t * 4.5 + b.seed);
        const g = ctx.createRadialGradient(0, s * 0.2, 2, 0, s * 0.1, s * 0.8);
        g.addColorStop(0, `rgba(255, 240, 188, ${candle})`);
        g.addColorStop(0.65, `rgba(242, 172, 92, ${0.85 * candle})`);
        g.addColorStop(1, "#693e24");
        ctx.fillStyle = g;
      } else {
        ctx.fillStyle = "#121a35";
      }
      ctx.fill();

      // Window cross mullions
      ctx.strokeStyle = "#4d3625";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.64);
      ctx.lineTo(0, s * 0.66);
      ctx.moveTo(-s * 0.56, s * 0.14);
      ctx.lineTo(s * 0.56, s * 0.14);
      ctx.stroke();
    } else if (b.kind === "whale") {
      // Frosted Acrylic Glass Cube with Live Swimming Pink Whale
      const s = r * 0.88;
      drawRoundedRect(-s, -s, s * 2, s * 2, s * 0.28);
      const glass = ctx.createLinearGradient(-s, -s, s, s);
      glass.addColorStop(0, "rgba(255, 232, 244, 0.34)");
      glass.addColorStop(0.5, "rgba(196, 174, 212, 0.16)");
      glass.addColorStop(1, "rgba(110, 128, 178, 0.28)");
      ctx.fillStyle = glass;
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 230, 244, 0.65)";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Cute floating pink whale swimming gently inside
      const swimY = Math.sin(t * 2.8 + b.seed) * 4;
      ctx.save();
      ctx.translate(0, swimY);
      ctx.fillStyle = "#f7b2ca";
      ctx.beginPath();
      ctx.ellipse(-s * 0.08, 0, s * 0.44, s * 0.25, -0.1, 0, Math.PI * 2);
      ctx.fill();
      // Whale tail fin
      ctx.beginPath();
      ctx.moveTo(s * 0.28, 0);
      ctx.quadraticCurveTo(s * 0.56, -s * 0.28, s * 0.64, -s * 0.18);
      ctx.quadraticCurveTo(s * 0.5, 0, s * 0.62, s * 0.18);
      ctx.quadraticCurveTo(s * 0.46, s * 0.16, s * 0.28, s * 0.04);
      ctx.fill();
      // Whale eye
      ctx.fillStyle = "#1b1424";
      ctx.beginPath();
      ctx.arc(-s * 0.3, -s * 0.03, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Glass corner sheen
      ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-s * 0.72, -s * 0.48);
      ctx.lineTo(-s * 0.42, -s * 0.74);
      ctx.stroke();
    } else if (b.kind === "crt") {
      // Retro Matte-Black Smiling-Star CRT TV
      const s = r * 0.9;
      drawRoundedRect(-s, -s * 0.88, s * 2, s * 1.76, s * 0.24);
      const bodyGrad = ctx.createLinearGradient(-s, -s, s, s);
      bodyGrad.addColorStop(0, "#2f323d");
      bodyGrad.addColorStop(1, "#12141c");
      ctx.fillStyle = bodyGrad;
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Glowing CRT screen
      drawRoundedRect(-s * 0.76, -s * 0.66, s * 1.52, s * 1.08, s * 0.16);
      const scr = ctx.createRadialGradient(0, -s * 0.12, 2, 0, -s * 0.12, s * 0.9);
      scr.addColorStop(0, "#4a4332");
      scr.addColorStop(1, "#15171e");
      ctx.fillStyle = scr;
      ctx.fill();

      // Smiling neon star face (switches mood on bump!)
      ctx.strokeStyle = "#ffe296";
      ctx.shadowColor = "#ffd475";
      ctx.shadowBlur = 10;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      const spikes = 5;
      const outer = s * 0.36;
      const inner = s * 0.17;
      for (let i = 0; i < spikes * 2; i++) {
        const rad = i % 2 === 0 ? outer : inner;
        const ang = (i * Math.PI) / spikes - Math.PI / 2;
        const px = Math.cos(ang) * rad;
        const py = -s * 0.12 + Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Tiny eyes & mouth depending on mood
      ctx.fillStyle = "#ffe296";
      ctx.font = `bold ${Math.round(s * 0.28)}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const face = b.mood === 0 ? "◠‿◠" : b.mood === 1 ? "★▽★" : ">ᴗ<";
      ctx.fillText(face, 0, -s * 0.1);

      // Power LED
      ctx.fillStyle = "#ff8fb1";
      ctx.beginPath();
      ctx.arc(s * 0.56, s * 0.62, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (b.kind === "cats") {
      // Glossy Sakura-Obsidian Capsule with Eye-Tracking Luo-Xiaohei Black Kitten!
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      const cap = ctx.createRadialGradient(-r * 0.3, -r * 0.35, 3, 0, 0, r);
      cap.addColorStop(0, "#2b2038");
      cap.addColorStop(0.7, "#11101d");
      cap.addColorStop(1, "#080912");
      ctx.fillStyle = cap;
      ctx.fill();
      ctx.strokeStyle = "rgba(232, 168, 188, 0.68)";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Big-head cute black kitten silhouette
      ctx.fillStyle = "#08080c";
      ctx.beginPath();
      ctx.arc(0, r * 0.08, r * 0.54, 0, Math.PI * 2);
      ctx.fill();
      // Pointy cat ears with soft sakura inner ear
      [[-1, -1], [1, 1]].forEach(([dir]) => {
        ctx.fillStyle = "#08080c";
        ctx.beginPath();
        ctx.moveTo(dir * r * 0.14, -r * 0.34);
        ctx.lineTo(dir * r * 0.48, -r * 0.68);
        ctx.lineTo(dir * r * 0.52, -r * 0.14);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "rgba(232, 168, 188, 0.48)";
        ctx.beginPath();
        ctx.moveTo(dir * r * 0.22, -r * 0.32);
        ctx.lineTo(dir * r * 0.42, -r * 0.54);
        ctx.lineTo(dir * r * 0.44, -r * 0.2);
        ctx.closePath();
        ctx.fill();
      });

      // Golden eyes tracking the cursor!
      const lookAng = Math.atan2(ptrY - b.y, ptrX - b.x) - b.angle;
      const lx = Math.cos(lookAng) * r * 0.07;
      const ly = Math.sin(lookAng) * r * 0.06;
      const blink = Math.sin(t * 2.1 + b.seed) > 0.96 ? 0.15 : 1;

      [-r * 0.21, r * 0.21].forEach((ex) => {
        ctx.save();
        ctx.translate(ex, r * 0.04);
        ctx.scale(1, blink);
        ctx.fillStyle = "#ffd97d";
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#0a0810";
        ctx.beginPath();
        ctx.arc(lx, ly, r * 0.075, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(lx - 2, ly - 2, r * 0.032, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    } else if (b.kind === "orb") {
      // Glowing Crescent-Moon Crystal Orb
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      const orbG = ctx.createRadialGradient(-r * 0.28, -r * 0.28, 2, 0, 0, r);
      orbG.addColorStop(0, "rgba(255, 242, 200, 0.52)");
      orbG.addColorStop(0.55, "rgba(235, 192, 118, 0.22)");
      orbG.addColorStop(1, "rgba(255, 224, 160, 0.58)");
      ctx.fillStyle = orbG;
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 236, 186, 0.78)";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Golden Crescent Moon inside
      ctx.save();
      ctx.shadowColor = "#ffd980";
      ctx.shadowBlur = 12;
      ctx.fillStyle = "#ffe59c";
      ctx.beginPath();
      ctx.arc(-r * 0.04, 0, r * 0.46, 0.35, Math.PI * 2 - 0.35);
      ctx.arc(r * 0.16, -r * 0.08, r * 0.38, Math.PI * 2 - 0.5, 0.5, true);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (b.kind === "vinyl") {
      // Spinning Voice-Wave Sakura Vinyl Disc
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = "#0e111f";
      ctx.fill();
      ctx.strokeStyle = "rgba(232, 168, 188, 0.55)";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      for (let g = 0.48; g < 0.92; g += 0.14) {
        ctx.beginPath();
        ctx.arc(0, 0, r * g, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(255, 255, 255, 0.11)";
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
      ctx.fillStyle = "#e8a8bc";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.1, 0, Math.PI * 2);
      ctx.fillStyle = "#070c1b";
      ctx.fill();
    } else if (b.kind === "chromeN") {
      // Liquid-Chrome Sculptural "N" Badge
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      const ch = ctx.createLinearGradient(-r, -r, r, r);
      ch.addColorStop(0, "#ffffff");
      ch.addColorStop(0.32, "#aeb8d6");
      ch.addColorStop(0.55, "#2b334f");
      ch.addColorStop(0.82, "#e8f0ff");
      ch.addColorStop(1, "#7985a8");
      ctx.fillStyle = ch;
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = "#0a1024";
      ctx.font = `700 ${Math.round(r * 1.05)}px Georgia, serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("N", 0, 2);
    } else if (b.kind === "idea") {
      // Wild-Idea Gacha Pill Capsule (Tap or Slam to Pop Kid Ideas!)
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      const topHalf = ctx.createLinearGradient(0, -r, 0, 0);
      topHalf.addColorStop(0, "#f4b4c8");
      topHalf.addColorStop(1, "#c97995");
      ctx.fillStyle = topHalf;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI);
      ctx.fillStyle = "#161d38";
      ctx.fill();

      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255, 232, 240, 0.7)";
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.fillStyle = "#fff7fa";
      ctx.font = `600 ${Math.round(r * 0.36)}px "PingFang SC", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("脑洞", 0, -r * 0.3);
      ctx.fillStyle = "#f6d48a";
      ctx.font = `600 ${Math.round(r * 0.34)}px monospace`;
      ctx.fillText("✦ TAP", 0, r * 0.35);
    } else {
      // Black Silk & Sakura-Gold Mongolian Medallion Charm
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = "#101322";
      ctx.fill();
      ctx.strokeStyle = "#e8a8bc";
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.strokeStyle = "#ebc98a";
      ctx.lineWidth = 1.1;
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * r * 0.36, Math.sin(a) * r * 0.36, r * 0.22, r * 0.11, a, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = "#f2b8cb";
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  let lastAttrSync = 0;
  function render(nowMs) {
    requestAnimationFrame(render);
    if (document.hidden) return;
    if (window.scrollY > window.innerHeight * 1.1) return;

    const t = nowMs * 0.001;
    stepPhysics(t);

    if (nowMs - lastAttrSync > 160) {
      lastAttrSync = nowMs;
      canvas.dataset.bodyCount = String(bodies.length);
      if (bodies[0]) {
        canvas.dataset.firstBody = `${Math.round(bodies[0].x)},${Math.round(bodies[0].y)}`;
      }
    }

    ctx.clearRect(0, 0, w, h);

    // Draw elastic grab tether ribbon if dragging a toy
    if (grabbed) {
      ctx.save();
      ctx.strokeStyle = "rgba(232, 168, 188, 0.55)";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.moveTo(ptrX, ptrY);
      ctx.lineTo(grabbed.x, grabbed.y);
      ctx.stroke();
      ctx.restore();
    }

    // Draw all 9+ physical art-toy bodies
    for (const b of bodies) {
      drawToy(b, t);
    }

    // Draw collision sparks
    for (let i = sparks.length - 1; i >= 0; i--) {
      const sp = sparks[i];
      sp.x += sp.vx;
      sp.y += sp.vy;
      sp.vy += zeroG ? 0 : 0.08;
      sp.life -= 0.032;
      if (sp.life <= 0) {
        sparks.splice(i, 1);
        continue;
      }
      ctx.fillStyle = sp.color;
      ctx.globalAlpha = sp.life;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.r * sp.life, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Draw floating popped kid-idea bubbles
    for (let i = popTexts.length - 1; i >= 0; i--) {
      const pt = popTexts[i];
      pt.y += pt.vy;
      pt.life -= 0.008;
      if (pt.life <= 0) {
        popTexts.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.min(1, pt.life * 2);
      ctx.font = `500 13px "PingFang SC", sans-serif`;
      const tw = ctx.measureText(pt.text).width;
      const bw = Math.min(w - 28, tw + 26);
      const bh = 32;
      const cx = Math.max(bw / 2 + 12, Math.min(w - bw / 2 - 12, pt.x));
      drawRoundedRect(cx - bw / 2, pt.y - bh / 2, bw, bh, 16);
      ctx.fillStyle = "rgba(9, 14, 34, 0.92)";
      ctx.fill();
      ctx.strokeStyle = "rgba(235, 201, 138, 0.65)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = "#fae7c2";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(pt.text, cx, pt.y + 0.5, bw - 16);
      ctx.restore();
    }
  }

  requestAnimationFrame(render);

  return {
    toggleZeroG() {
      soundUnlocked = true;
      zeroG = !zeroG;
      playZeroGWhoosh(zeroG);
      for (const b of bodies) {
        if (zeroG) {
          b.vy -= 3.5 + Math.random() * 4;
          b.vx += (Math.random() - 0.5) * 4;
          b.va += (Math.random() - 0.5) * 0.14;
        } else {
          b.vy += 2.5;
        }
      }
      return zeroG;
    },
    shakeBurst() {
      soundUnlocked = true;
      playMusicBoxArp();
      for (const b of bodies) {
        b.vy = -(10 + Math.random() * 9);
        b.vx = (Math.random() - 0.5) * 16;
        b.va = (Math.random() - 0.5) * 0.34;
        b.hitFlash = 1;
        emitSparks(b.x, b.y, b.accent, 6, 4.5);
      }
      const idea = WILD_IDEAS[ideaIdx % WILD_IDEAS.length];
      ideaIdx++;
      hooks.onWhisper?.(`奇物箱摇出灵感：${idea}`);
    },
    spawnExtraToy() {
      soundUnlocked = true;
      if (bodies.length >= 18) {
        bodies.shift();
      }
      const tpl = TOY_TEMPLATES[Math.floor(Math.random() * TOY_TEMPLATES.length)];
      const sx = 90 + Math.random() * (w - 180);
      const b = spawnBody(tpl, sx, 72, (Math.random() - 0.5) * 6, 2);
      b.hitFlash = 1;
      emitSparks(b.x, b.y, b.accent, 10, 4.5);
      triggerToySound(b, 0.9);
      return bodies.length;
    },
    getBodyCount: () => bodies.length,
    getBodiesDebug: () => bodies.map((b) => ({ kind: b.kind, x: Math.round(b.x), y: Math.round(b.y), r: Math.round(b.r) })),
  };
}
