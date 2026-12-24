/**
 * NANA V9 · Full-Bleed 100vw × 100dvh WebGL 2.5D Depth-Map Cinema Stage
 * - True full-bleed desktop canvas: NANA smoothly glides Center (Act 0) -> Left (Act 1) -> Right (Act 2)
 * - Dual-pass Z-depth relief parallax + real physical water-ripple refraction ("水面拖尾")
 * - Forward & Reverse liquid-glass optical depth morph transitions
 * - Invisible-until-touched 3D object interaction (orb / kittens+star / glowing tower)
 *   with localized GLSL light burst & hover glow — ZERO ugly pulsing dots!
 */

const VERT_SRC = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG_SRC = `
precision highp float;

varying vec2 vUv;

uniform sampler2D uColorA;
uniform sampler2D uDepthA;
uniform sampler2D uColorB;
uniform sampler2D uDepthB;

uniform vec4 uRectA; // xMin, yMin, width, height in [0..1] canvas coords
uniform vec4 uRectB;
uniform float uSceneA;
uniform float uSceneB;

uniform float uTime;
uniform float uAspect;
uniform vec2 uCam;
uniform float uParallaxAmt;
uniform float uTrans; // 0 = Scene A, 0..1 = morph to Scene B
uniform float uDir;   // +1 forward, -1 reverse

uniform float uRippleOn;
uniform vec4 uRipples[12]; // xy = uv pos, z = age (sec), w = strength

// Interactive 3D object localized glow & burst pulse (canvas UV space)
uniform vec2 uHotspotPos;
uniform float uHotspotHover; // 0..1 smooth hover glow
uniform vec4 uBurst;         // xy = canvas uv, z = age (sec), w = strength

const vec3 STUDIO_BG_TOP = vec3(0.030, 0.049, 0.114);
const vec3 STUDIO_BG_BOT = vec3(0.017, 0.029, 0.068);

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec3 studioBackdrop(vec2 uv, float lightX) {
  float d = length((uv - vec2(lightX, 0.36)) * vec2(uAspect * 0.56, 1.0));
  return mix(STUDIO_BG_TOP, STUDIO_BG_BOT, smoothstep(0.0, 0.92, d));
}

void computeWaterField(vec2 uv, out vec2 refractOff, out float specGlow) {
  refractOff = vec2(0.0);
  specGlow = 0.0;
  if (uRippleOn < 0.5) return;

  for (int i = 0; i < 12; i++) {
    vec4 rp = uRipples[i];
    if (rp.w <= 0.001) continue;

    vec2 delta = (uv - rp.xy) * vec2(uAspect, 1.0);
    float dist = length(delta);
    float radius = rp.z * 0.34;
    float band = dist - radius;

    float env = exp(-band * band * 520.0) * exp(-rp.z * 1.45) * rp.w;
    if (env > 0.001) {
      vec2 dir = delta / max(dist, 0.0008);
      float wave = cos(band * 62.0) * env;
      refractOff += dir * wave * 0.012;
      specGlow += pow(max(0.0, sin(band * 62.0 + 0.6)), 3.0) * env;
    }
  }
}

vec3 sceneLivingLights(vec2 suv, float sceneId, float t, float hoverBoost) {
  vec3 addLight = vec3(0.0);

  if (sceneId < 0.5) {
    vec2 orbPos = vec2(0.84, 0.36);
    float dOrb = length((suv - orbPos) * vec2(0.5625, 1.0));
    float pulse = (0.72 + 0.28 * sin(t * 2.1)) * (1.0 + hoverBoost * 0.85);
    addLight += vec3(1.0, 0.85, 0.56) * exp(-dOrb * dOrb * 90.0) * 0.17 * pulse;
    addLight += vec3(0.92, 0.67, 0.76) * exp(-dOrb * dOrb * 26.0) * 0.06 * pulse;
  } else if (sceneId < 1.5) {
    vec2 starPos = vec2(0.72, 0.27);
    float dStar = length((suv - starPos) * vec2(0.5625, 1.0));
    float twinkle = (0.68 + 0.32 * sin(t * 3.4) * cos(t * 1.7)) * (1.0 + hoverBoost * 0.9);
    addLight += vec3(1.0, 0.88, 0.54) * exp(-dStar * dStar * 130.0) * 0.25 * twinkle;
    addLight += vec3(0.95, 0.72, 0.80) * exp(-dStar * dStar * 30.0) * 0.07 * twinkle;
  } else {
    vec2 winPos = vec2(0.71, 0.41);
    float dWin = length((suv - winPos) * vec2(0.5625, 1.0));
    float candle = (0.76 + 0.24 * sin(t * 2.6 + sin(t * 1.3))) * (1.0 + hoverBoost * 0.9);
    addLight += vec3(1.0, 0.78, 0.46) * exp(-dWin * dWin * 76.0) * 0.19 * candle;

    vec2 whalePos = vec2(0.73, 0.55);
    float dWhale = length((suv - whalePos) * vec2(0.5625, 1.0));
    addLight += vec3(0.95, 0.67, 0.79) * exp(-dWhale * dWhale * 62.0) * 0.095 * (0.75 + 0.25 * sin(t * 1.8 + 1.2) + hoverBoost * 0.5);

    vec2 crtPos = vec2(0.70, 0.69);
    float dCrt = length((suv - crtPos) * vec2(0.5625, 1.0));
    addLight += vec3(0.98, 0.86, 0.58) * exp(-dCrt * dCrt * 72.0) * 0.115 * (0.85 + 0.15 * sin(t * 5.2) + hoverBoost * 0.45);
  }

  return addLight;
}

vec3 microStardust(vec2 uv, float t) {
  vec3 glow = vec3(0.0);
  for (int i = 0; i < 16; i++) {
    float fi = float(i);
    float seed = hash21(vec2(fi * 7.13, fi * 3.71));
    float speed = 0.015 + seed * 0.022;
    vec2 p = vec2(
      fract(seed * 3.17 + sin(t * (0.26 + seed * 0.28) + fi) * 0.03),
      fract(hash21(vec2(fi, 9.2)) - t * speed)
    );
    float d = length((uv - p) * vec2(uAspect, 1.0));
    float twinkle = 0.42 + 0.58 * sin(t * (2.1 + seed * 2.8) + fi * 2.1);
    float size = 0.002 + seed * 0.0024;
    float spark = smoothstep(size * 3.0, 0.0, d) * twinkle;
    vec3 tint = mod(fi, 2.0) < 0.5 ? vec3(0.95, 0.73, 0.82) : vec3(0.98, 0.86, 0.62);
    glow += tint * spark * 0.28;
  }
  return glow;
}

// Sample a 2.5D depth-displaced scene cleanly inside its frame-safe rect with seamless feathering
vec4 sampleScene(
  sampler2D cTex,
  sampler2D dTex,
  vec4 rect,
  float sceneId,
  vec2 canvasUv,
  vec2 cam,
  vec2 distortUv,
  float chromAmt,
  float depthPush,
  float hoverBoost
) {
  vec2 localUv = (canvasUv - rect.xy) / rect.zw;
  vec2 centered = localUv - vec2(0.5);
  vec2 uv = localUv + distortUv + centered * depthPush;

  // Wide silky edge fade so full-bleed desktop placement melts seamlessly into infinite midnight studio
  float featherX = uAspect > 1.0 ? 0.145 : 0.075;
  float featherTop = 0.018;
  float featherBot = 0.065;
  float maskX = smoothstep(0.0, featherX, uv.x) * smoothstep(1.0, 1.0 - featherX, uv.x);
  float maskY = smoothstep(0.0, featherTop, uv.y) * smoothstep(1.0, 1.0 - featherBot, uv.y);
  float edgeMask = maskX * maskY;
  if (edgeMask <= 0.001) return vec4(0.0);

  vec2 clampedUv = clamp(uv, 0.002, 0.998);

  // Two-step 2.5D relief parallax using pixel-aligned Z-depth map
  float d0 = texture2D(dTex, clampedUv).r;
  vec2 step1 = clamp(clampedUv - cam * (d0 - 0.52) * uParallaxAmt, 0.002, 0.998);
  float d1 = texture2D(dTex, step1).r;
  float depth = mix(d0, d1, 0.58);

  vec2 breathUv = clamp(clampedUv - cam * (depth - 0.52) * uParallaxAmt, 0.002, 0.998);

  vec2 chromOff = normalize(distortUv + vec2(0.0001, 0.0001)) * chromAmt;
  float r = texture2D(cTex, clamp(breathUv + chromOff, 0.002, 0.998)).r;
  float g = texture2D(cTex, breathUv).g;
  float b = texture2D(cTex, clamp(breathUv - chromOff, 0.002, 0.998)).b;
  vec3 col = vec3(r, g, b);

  col += sceneLivingLights(breathUv, sceneId, uTime, hoverBoost);
  return vec4(col, edgeMask);
}

void main() {
  float t0 = clamp(uTrans, 0.0, 1.0);
  float ease0 = t0 * t0 * (3.0 - 2.0 * t0);
  float lightX = mix(uRectA.x + uRectA.z * 0.5, uRectB.x + uRectB.z * 0.5, ease0);
  vec3 bg = studioBackdrop(vUv, lightX);

  // 1. Physical water-ripple refraction field
  vec2 waterRefract;
  float waterSpec;
  computeWaterField(vUv, waterRefract, waterSpec);

  // 2. Interactive 3D Object Burst Shockwave (when user taps orb / kittens / glowing tower)
  vec2 burstRefract = vec2(0.0);
  vec3 burstGlow = vec3(0.0);
  if (uBurst.w > 0.001 && uBurst.z < 1.6) {
    vec2 bd = (vUv - uBurst.xy) * vec2(uAspect, 1.0);
    float bDist = length(bd);
    float bRad = uBurst.z * 0.48;
    float bRing = exp(-pow((bDist - bRad) * 18.0, 2.0)) * exp(-uBurst.z * 2.2) * uBurst.w;
    vec2 bDir = bd / max(bDist, 0.001);
    burstRefract = bDir * bRing * 0.024;
    burstGlow += mix(vec3(1.0, 0.85, 0.55), vec3(0.95, 0.68, 0.78), 0.45) * bRing * 0.52;
    // Soft core flash at object center
    float bCore = exp(-bDist * bDist * 140.0) * exp(-uBurst.z * 4.5) * uBurst.w;
    burstGlow += vec3(1.0, 0.92, 0.74) * bCore * 0.42;
  }

  // 3. Forward / Reverse Cinema Liquid-Glass Morph + Spatial Glide
  float t = clamp(uTrans, 0.0, 1.0);
  float ease = t * t * (3.0 - 2.0 * t);
  float bell = sin(ease * 3.14159265);

  vec2 deltaC = (vUv - vec2(0.5, 0.44)) * vec2(uAspect, 1.0);
  float distC = length(deltaC);
  vec2 radialDir = deltaC / max(distC, 0.001);

  float waveRadius = uDir > 0.0 ? ease * 1.18 : (1.0 - ease) * 1.18;
  float waveFront = exp(-pow((distC - waveRadius) * 4.8, 2.0)) * bell;
  vec2 morphSwirl =
    radialDir * waveFront * 0.032 * uDir +
    vec2(sin(vUv.y * 11.0 + ease * 5.0 * uDir), cos(vUv.x * 9.0 - ease * 4.5 * uDir)) * bell * 0.011;

  vec2 refractAll = waterRefract + burstRefract;
  vec2 distortA = refractAll + morphSwirl * (0.35 + ease * 0.85);
  vec2 distortB = refractAll - morphSwirl * (1.2 - ease * 0.85);

  float chrom = length(refractAll) * 0.28 + bell * 0.006;

  // Smoothly interpolate spatial frame position during transition so NANA glides across the screen!
  vec4 activeRectA = mix(uRectA, uRectB, ease * 0.35);
  vec4 activeRectB = mix(uRectA, uRectB, 0.65 + ease * 0.35);

  vec4 sampA = sampleScene(
    uColorA, uDepthA, activeRectA, uSceneA, vUv, uCam,
    distortA, chrom, -ease * 0.065 * uDir, t < 0.01 ? uHotspotHover : 0.0
  );
  vec3 colA = mix(bg, sampA.rgb, sampA.a);
  vec3 finalCol = colA;

  if (t > 0.001) {
    vec4 sampB = sampleScene(
      uColorB, uDepthB, activeRectB, uSceneB, vUv, uCam,
      distortB, chrom, (1.0 - ease) * 0.065 * uDir, 0.0
    );
    vec3 colB = mix(bg, sampB.rgb, sampB.a);

    float spatialMix = uDir > 0.0
      ? smoothstep(-0.24, 0.24, (ease * 1.32 - distC * 0.42) - 0.10)
      : smoothstep(-0.24, 0.24, (ease * 1.32 + distC * 0.38) - 0.34);
    float blend = mix(ease, spatialMix, 0.48);
    finalCol = mix(colA, colB, blend);
    finalCol += mix(vec3(0.92, 0.67, 0.76), vec3(0.96, 0.84, 0.60), 0.45) * waveFront * 0.18;
  }

  // Subtle ambient hover halo over interactive 3D object (zero UI sticker needed!)
  if (uHotspotHover > 0.01 && t < 0.01) {
    float dh = length((vUv - uHotspotPos) * vec2(uAspect, 1.0));
    float ring = exp(-pow((dh - 0.062) * 32.0, 2.0)) * uHotspotHover * 0.26;
    finalCol += vec3(0.98, 0.84, 0.62) * ring;
  }

  finalCol += burstGlow;
  finalCol += mix(vec3(0.92, 0.68, 0.77), vec3(0.86, 0.91, 1.0), 0.45) * waterSpec * 0.32;
  finalCol += microStardust(vUv, uTime);

  gl_FragColor = vec4(clamp(finalCol, 0.0, 1.0), 1.0);
}
`;

// Scene-local normalized object centers [0..1] for magical direct touch/click response
const SCENE_HOTSPOTS = [
  {
    id: "orb",
    sx: 0.84,
    sy: 0.36,
    radius: 0.135,
    hint: "✦ 轻点水晶球，唤醒月亮与双黑猫",
    whisper: "「月亮和两只小黑猫，替你藏好今晚的念头。」",
  },
  {
    id: "star",
    sx: 0.74,
    sy: 0.31,
    radius: 0.15,
    hint: "✦ 轻点掌心小黑猫与星星",
    whisper: "「喵——这颗星星在等一个天马行空的点子。」",
  },
  {
    id: "tower",
    sx: 0.71,
    sy: 0.54,
    radius: 0.19,
    hint: "✦ 轻点发光拱窗与斜塔",
    whisper: "「叩叩——另一边的窗亮了，今晚也有人在造梦。」",
  },
];

function compileShader(gl, type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    console.warn("WebGL shader error:", gl.getShaderInfoLog(sh));
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

function createTexture(gl, img) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  return tex;
}

function createPlaceholderTexture(gl, r, g, b) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    1,
    1,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    new Uint8Array([r, g, b, 255])
  );
  return tex;
}

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

export function initWebGLCinemaStage(canvas, scenes, hooks = {}) {
  if (!canvas) return null;
  const gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: true,
    powerPreference: "high-performance",
  });
  if (!gl) return null;

  const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
  if (!vs || !fs) return null;

  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn("WebGL link error:", gl.getProgramInfoLog(prog));
    return null;
  }
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW
  );
  const posLoc = gl.getAttribLocation(prog, "aPos");
  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

  const U = {
    uColorA: gl.getUniformLocation(prog, "uColorA"),
    uDepthA: gl.getUniformLocation(prog, "uDepthA"),
    uColorB: gl.getUniformLocation(prog, "uColorB"),
    uDepthB: gl.getUniformLocation(prog, "uDepthB"),
    uRectA: gl.getUniformLocation(prog, "uRectA"),
    uRectB: gl.getUniformLocation(prog, "uRectB"),
    uSceneA: gl.getUniformLocation(prog, "uSceneA"),
    uSceneB: gl.getUniformLocation(prog, "uSceneB"),
    uTime: gl.getUniformLocation(prog, "uTime"),
    uAspect: gl.getUniformLocation(prog, "uAspect"),
    uCam: gl.getUniformLocation(prog, "uCam"),
    uParallaxAmt: gl.getUniformLocation(prog, "uParallaxAmt"),
    uTrans: gl.getUniformLocation(prog, "uTrans"),
    uDir: gl.getUniformLocation(prog, "uDir"),
    uRippleOn: gl.getUniformLocation(prog, "uRippleOn"),
    uRipples: gl.getUniformLocation(prog, "uRipples[0]"),
    uHotspotPos: gl.getUniformLocation(prog, "uHotspotPos"),
    uHotspotHover: gl.getUniformLocation(prog, "uHotspotHover"),
    uBurst: gl.getUniformLocation(prog, "uBurst"),
  };

  gl.uniform1i(U.uColorA, 0);
  gl.uniform1i(U.uDepthA, 1);
  gl.uniform1i(U.uColorB, 2);
  gl.uniform1i(U.uDepthB, 3);

  const fallbackColor = createPlaceholderTexture(gl, 7, 12, 27);
  const fallbackDepth = createPlaceholderTexture(gl, 128, 128, 128);

  const texSet = scenes.map(() => ({
    color: fallbackColor,
    depth: fallbackDepth,
  }));

  let firstReady = false;
  scenes.forEach((sc, idx) => {
    Promise.all([
      loadImage(sc.image),
      sc.depth ? loadImage(sc.depth).catch(() => null) : Promise.resolve(null),
    ])
      .then(([colorImg, depthImg]) => {
        texSet[idx].color = createTexture(gl, colorImg);
        texSet[idx].depth = depthImg ? createTexture(gl, depthImg) : fallbackDepth;
        if (idx === 0 && !firstReady) {
          firstReady = true;
          canvas.classList.add("is-ready");
          hooks.onReady?.();
        }
      })
      .catch(() => {});
  });

  let width = 1;
  let height = 1;
  const IMG_ASPECT = 9 / 16;

  // Compute full-bleed spatial framing:
  // Desktop: Act 0 centered, Act 1 glided left (copy on right), Act 2 glided right (timeline on left)
  // Mobile: Act 0 full height below nav, Act 1 upper frame, Act 2 full body above bottom copy
  function computeRect(sceneIdx) {
    const isDesktop = window.innerWidth >= 860;
    if (isDesktop) {
      const topMargin = sceneIdx === 0 ? 44 : 26;
      const botMargin = sceneIdx === 0 ? 34 : 18;
      const drawH = Math.max(240, height - topMargin - botMargin);
      const drawW = drawH * IMG_ASPECT;
      const centerX = sceneIdx === 0 ? 0.5 : sceneIdx === 1 ? 0.28 : 0.72;
      const xMin = centerX - drawW * 0.5 / width;
      const yMin = topMargin / height;
      return [xMin, yMin, drawW / width, drawH / height];
    }

    const padTop = sceneIdx === 0 ? 58 : sceneIdx === 1 ? 38 : 42;
    const padBot = sceneIdx === 0 ? 48 : sceneIdx === 1 ? 245 : 272;
    const availW = width;
    const availH = Math.max(180, height - padTop - padBot);

    let drawW = availW;
    let drawH = drawW / IMG_ASPECT;
    if (sceneIdx === 2 && drawH > availH) {
      drawH = availH;
      drawW = drawH * IMG_ASPECT;
    } else if (sceneIdx === 0 && drawH > height - padTop) {
      drawH = height - padTop;
      drawW = drawH * IMG_ASPECT;
    }

    const xMin = (width - drawW) * 0.5 / width;
    const yMin = (sceneIdx === 2 ? padTop + (availH - drawH) * 0.5 : padTop) / height;
    return [xMin, yMin, drawW / width, drawH / height];
  }

  function getHotspotCanvasPos(sceneIdx) {
    const rect = computeRect(sceneIdx);
    const hs = SCENE_HOTSPOTS[sceneIdx] || SCENE_HOTSPOTS[0];
    return {
      x: rect[0] + hs.sx * rect[2],
      y: rect[1] + hs.sy * rect[3],
      radius: hs.radius * Math.min(rect[2], rect[3]),
      meta: hs,
    };
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  resize();
  window.addEventListener("resize", resize);

  // Camera & ripple state
  let ptrTargetX = 0;
  let ptrTargetY = 0;
  let ptrX = 0;
  let ptrY = 0;

  const MAX_RIPPLES = 12;
  const ripples = [];
  let rippleEnabled = true;
  let lastRippleMs = 0;

  // Scene state
  let sceneA = 0;
  let sceneB = 0;
  let transStart = 0;
  let transDuration = 0.98;
  let transDir = 1;
  let isMorphing = false;

  // Hover & Burst state for 3D objects
  let hoverTarget = 0;
  let hoverSmooth = 0;
  let hoveringObject = false;
  let burst = { x: 0.5, y: 0.5, birth: -10, strength: 0 };

  function clientToCanvasUv(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      inBounds:
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom,
      ux: (clientX - rect.left) / Math.max(1, rect.width),
      uy: (clientY - rect.top) / Math.max(1, rect.height),
    };
  }

  function hitTestHotspot(clientX, clientY) {
    if (isMorphing) return null;
    const { inBounds, ux, uy } = clientToCanvasUv(clientX, clientY);
    if (!inBounds) return null;
    const hs = getHotspotCanvasPos(sceneA);
    const aspect = width / height;
    const dist = Math.hypot((ux - hs.x) * aspect, uy - hs.y);
    const hitRad = Math.max(0.085, hs.radius * 1.18);
    return dist <= hitRad ? { ...hs, ux, uy } : null;
  }

  function addRippleUv(ux, uy, strength = 1.0) {
    if (!rippleEnabled) return;
    ripples.push({ x: ux, y: uy, birth: performance.now() * 0.001, strength });
    if (ripples.length > MAX_RIPPLES) ripples.shift();
  }

  window.addEventListener(
    "pointermove",
    (e) => {
      if (window.scrollY > window.innerHeight * 0.9) return;
      const { inBounds, ux, uy } = clientToCanvasUv(e.clientX, e.clientY);
      if (inBounds) {
        ptrTargetX = Math.max(-1, Math.min(1, (ux - 0.5) * 2));
        ptrTargetY = Math.max(-1, Math.min(1, (uy - 0.5) * 2));

        const now = performance.now();
        if (now - lastRippleMs > 62) {
          lastRippleMs = now;
          addRippleUv(ux, uy, 0.72);
        }

        const hit = hitTestHotspot(e.clientX, e.clientY);
        const isHit = Boolean(hit);
        hoverTarget = isHit ? 1 : 0;
        if (isHit !== hoveringObject) {
          hoveringObject = isHit;
          hooks.onObjectHover?.(isHit ? hit.meta : null);
        }
      }
    },
    { passive: true }
  );

  window.addEventListener(
    "pointerdown",
    (e) => {
      if (window.scrollY > window.innerHeight * 0.9) return;
      const { inBounds, ux, uy } = clientToCanvasUv(e.clientX, e.clientY);
      if (inBounds) addRippleUv(ux, uy, 1.22);
    },
    { passive: true }
  );

  window.addEventListener(
    "deviceorientation",
    (e) => {
      if (window.innerWidth >= 860 || e.gamma == null || e.beta == null) return;
      ptrTargetX = Math.max(-1, Math.min(1, e.gamma / 28));
      ptrTargetY = Math.max(-1, Math.min(1, (e.beta - 45) / 28));
    },
    { passive: true }
  );

  const rippleUniformArray = new Float32Array(MAX_RIPPLES * 4);
  const startTime = performance.now() * 0.001;

  function render(nowMs) {
    requestAnimationFrame(render);
    if (document.hidden) return;
    if (window.scrollY > window.innerHeight * 1.15) return;

    const now = nowMs * 0.001;
    const elapsed = now - startTime;

    ptrX += (ptrTargetX - ptrX) * 0.065;
    ptrY += (ptrTargetY - ptrY) * 0.065;
    hoverSmooth += (hoverTarget - hoverSmooth) * 0.12;

    const isDesktop = window.innerWidth >= 860;
    const driftX = Math.sin(elapsed * 0.56) * 0.42;
    const driftY = Math.cos(elapsed * 0.42) * 0.28;
    const camX = driftX + ptrX * (isDesktop ? 0.85 : 0.46);
    const camY = driftY + ptrY * (isDesktop ? 0.65 : 0.36);

    let trans = 0;
    if (isMorphing) {
      trans = Math.min(1, (now - transStart) / transDuration);
      if (trans >= 1) {
        sceneA = sceneB;
        trans = 0;
        isMorphing = false;
      }
    }

    rippleUniformArray.fill(0);
    for (let i = ripples.length - 1; i >= 0; i--) {
      if (now - ripples[i].birth > 2.6) ripples.splice(i, 1);
    }
    for (let i = 0; i < ripples.length && i < MAX_RIPPLES; i++) {
      const rp = ripples[i];
      rippleUniformArray[i * 4 + 0] = rp.x;
      rippleUniformArray[i * 4 + 1] = rp.y;
      rippleUniformArray[i * 4 + 2] = now - rp.birth;
      rippleUniformArray[i * 4 + 3] = rp.strength;
    }

    const setA = texSet[sceneA] || texSet[0];
    const setB = texSet[sceneB] || texSet[0];

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, setA.color);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, setA.depth);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, setB.color);
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, setB.depth);

    const rectA = computeRect(sceneA);
    const rectB = computeRect(sceneB);
    const hs = getHotspotCanvasPos(sceneA);

    gl.uniform4f(U.uRectA, rectA[0], rectA[1], rectA[2], rectA[3]);
    gl.uniform4f(U.uRectB, rectB[0], rectB[1], rectB[2], rectB[3]);
    gl.uniform1f(U.uSceneA, sceneA);
    gl.uniform1f(U.uSceneB, sceneB);
    gl.uniform1f(U.uTime, elapsed);
    gl.uniform1f(U.uAspect, width / height);
    gl.uniform2f(U.uCam, camX, camY);
    gl.uniform1f(U.uParallaxAmt, isDesktop ? 0.022 : 0.018);
    gl.uniform1f(U.uTrans, trans);
    gl.uniform1f(U.uDir, transDir);
    gl.uniform1f(U.uRippleOn, rippleEnabled ? 1.0 : 0.0);
    gl.uniform4fv(U.uRipples, rippleUniformArray);
    gl.uniform2f(U.uHotspotPos, hs.x, hs.y);
    gl.uniform1f(U.uHotspotHover, hoverSmooth);
    gl.uniform4f(U.uBurst, burst.x, burst.y, now - burst.birth, burst.strength);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  requestAnimationFrame(render);

  return {
    transitionTo(targetIdx, { instant = false } = {}) {
      if (targetIdx < 0 || targetIdx >= scenes.length) return;
      if (instant) {
        sceneA = targetIdx;
        sceneB = targetIdx;
        isMorphing = false;
        hoverTarget = 0;
        return;
      }
      if (targetIdx === sceneB && isMorphing) return;
      if (targetIdx === sceneA && !isMorphing) return;
      if (isMorphing) sceneA = sceneB;
      transDir = targetIdx > sceneA ? 1 : -1;
      sceneB = targetIdx;
      transStart = performance.now() * 0.001;
      isMorphing = true;
      hoverTarget = 0;
      addRippleUv(0.5, 0.44, 1.3);
    },
    tryObjectClick(clientX, clientY) {
      const hit = hitTestHotspot(clientX, clientY);
      if (!hit) return null;
      burst = { x: hit.x, y: hit.y, birth: performance.now() * 0.001, strength: 1.0 };
      addRippleUv(hit.x, hit.y, 1.4);
      return hit.meta;
    },
    setRippleEnabled(on) {
      rippleEnabled = Boolean(on);
      if (!rippleEnabled) ripples.length = 0;
    },
    pulseCenter() {
      addRippleUv(0.5, 0.44, 1.25);
    },
  };
}
