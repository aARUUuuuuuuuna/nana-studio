/**
 * NANA V8 · True WebGL 2.5D Depth-Map Parallax + Physical Water-Refraction
 * + Liquid-Glass Optical Morph Engine (Zero external dependencies, 60/120fps)
 *
 * Features:
 * 1. Dual-pass 2.5D relief parallax driven by pixel-aligned scene depth maps
 *    (continuous studio orbit + desktop cursor + mobile gentle inertia, never steals scroll).
 * 2. Real physical water-ripple heightfield refracting the actual 3D artwork pixels
 *    with subtle RGB chromatic caustics and zero milky black-level washout.
 * 3. Cinema liquid-glass depth-push transition between Act 01 / 02 / 03.
 * 4. Living scene-anchored glow pulses (moon orb, golden star, arched window & whale cube)
 *    plus floating micro-stardust motes.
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
uniform float uTrans; // 0 = Scene A, 0..1 = liquid-glass morph to Scene B

uniform float uRippleOn;
uniform vec4 uRipples[12]; // xy = uv pos, z = age (sec), w = strength

const vec3 STUDIO_BG_TOP = vec3(0.027, 0.044, 0.102);
const vec3 STUDIO_BG_BOT = vec3(0.018, 0.030, 0.072);

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec3 studioBackdrop(vec2 uv) {
  float d = length((uv - vec2(0.5, 0.36)) * vec2(uAspect * 0.65, 1.0));
  return mix(STUDIO_BG_TOP, STUDIO_BG_BOT, smoothstep(0.0, 0.95, d));
}

// Compute physical water-ripple normal displacement & narrow crest specular
void computeWaterField(vec2 uv, out vec2 refractOff, out float specGlow) {
  refractOff = vec2(0.0);
  specGlow = 0.0;
  if (uRippleOn < 0.5) return;

  for (int i = 0; i < 12; i++) {
    vec4 rp = uRipples[i];
    if (rp.w <= 0.001) continue;

    vec2 delta = (uv - rp.xy) * vec2(uAspect, 1.0);
    float dist = length(delta);
    float radius = rp.z * 0.36;
    float band = dist - radius;

    // Tight physical ring packet so blacks outside the wave stay 100% pitch-dark
    float env = exp(-band * band * 480.0) * exp(-rp.z * 1.35) * rp.w;
    if (env > 0.001) {
      vec2 dir = delta / max(dist, 0.0008);
      float wave = cos(band * 62.0) * env;
      refractOff += dir * wave * 0.014;
      specGlow += pow(max(0.0, sin(band * 62.0 + 0.6)), 3.0) * env;
    }
  }
}

// Living scene-anchored light pulses & micro-stardust in scene-local UV [0..1]
vec3 sceneLivingLights(vec2 suv, float sceneId, float t) {
  vec3 addLight = vec3(0.0);

  if (sceneId < 0.5) {
    // Scene 01: warm moonlight glow pulsing inside the crystal orb on the right
    vec2 orbPos = vec2(0.84, 0.36);
    float dOrb = length((suv - orbPos) * vec2(0.5625, 1.0));
    float pulse = 0.72 + 0.28 * sin(t * 2.1);
    addLight += vec3(1.0, 0.84, 0.55) * exp(-dOrb * dOrb * 95.0) * 0.16 * pulse;
    // Soft sakura aura near orb edge
    addLight += vec3(0.91, 0.66, 0.74) * exp(-dOrb * dOrb * 28.0) * 0.06 * pulse;
  } else if (sceneId < 1.5) {
    // Scene 02: twinkling golden starlight above the palm kitten
    vec2 starPos = vec2(0.72, 0.27);
    float dStar = length((suv - starPos) * vec2(0.5625, 1.0));
    float twinkle = 0.65 + 0.35 * sin(t * 3.4) * cos(t * 1.7);
    addLight += vec3(1.0, 0.87, 0.52) * exp(-dStar * dStar * 140.0) * 0.24 * twinkle;
    addLight += vec3(0.95, 0.72, 0.80) * exp(-dStar * dStar * 34.0) * 0.07 * twinkle;
  } else {
    // Scene 03: warm breathing candlelight in wooden arched window + whale cube + CRT star
    vec2 winPos = vec2(0.71, 0.41);
    float dWin = length((suv - winPos) * vec2(0.5625, 1.0));
    float candle = 0.76 + 0.24 * sin(t * 2.6 + sin(t * 1.3));
    addLight += vec3(1.0, 0.78, 0.46) * exp(-dWin * dWin * 82.0) * 0.18 * candle;

    vec2 whalePos = vec2(0.73, 0.55);
    float dWhale = length((suv - whalePos) * vec2(0.5625, 1.0));
    addLight += vec3(0.95, 0.67, 0.79) * exp(-dWhale * dWhale * 68.0) * 0.09 * (0.75 + 0.25 * sin(t * 1.8 + 1.2));

    vec2 crtPos = vec2(0.70, 0.69);
    float dCrt = length((suv - crtPos) * vec2(0.5625, 1.0));
    addLight += vec3(0.98, 0.86, 0.58) * exp(-dCrt * dCrt * 78.0) * 0.11 * (0.85 + 0.15 * sin(t * 5.2));
  }

  return addLight;
}

// Delicate rising studio stardust motes
vec3 microStardust(vec2 uv, float t) {
  vec3 glow = vec3(0.0);
  for (int i = 0; i < 14; i++) {
    float fi = float(i);
    float seed = hash21(vec2(fi * 7.13, fi * 3.71));
    float speed = 0.018 + seed * 0.025;
    vec2 p = vec2(
      fract(seed * 3.17 + sin(t * (0.28 + seed * 0.3) + fi) * 0.035),
      fract(hash21(vec2(fi, 9.2)) - t * speed)
    );
    float d = length((uv - p) * vec2(uAspect, 1.0));
    float twinkle = 0.45 + 0.55 * sin(t * (2.2 + seed * 3.0) + fi * 2.1);
    float size = 0.0022 + seed * 0.0026;
    float spark = smoothstep(size * 3.2, 0.0, d) * twinkle;
    vec3 tint = mod(fi, 2.0) < 0.5 ? vec3(0.95, 0.73, 0.82) : vec3(0.98, 0.86, 0.62);
    glow += tint * spark * 0.32;
  }
  return glow;
}

// Sample a 2.5D depth-displaced scene cleanly inside its frame-safe rect
vec3 sampleScene(
  sampler2D cTex,
  sampler2D dTex,
  vec4 rect,
  float sceneId,
  vec2 canvasUv,
  vec2 cam,
  vec2 distortUv,
  float chromAmt,
  float depthPush
) {
  vec3 bg = studioBackdrop(canvasUv);
  vec2 localUv = (canvasUv - rect.xy) / rect.zw;

  // Apply liquid distortion + subtle radial depth push
  vec2 centered = localUv - vec2(0.5);
  vec2 uv = localUv + distortUv + centered * depthPush;

  // Soft seamless mask at rect boundaries so non-full-bleed Scene 03 fades invisibly into studio void
  float featherX = sceneId > 1.5 ? 0.075 : 0.02;
  float maskX = smoothstep(0.0, featherX, uv.x) * smoothstep(1.0, 1.0 - featherX, uv.x);
  float maskY = smoothstep(0.0, 0.015, uv.y) * smoothstep(1.0, 0.96, uv.y);
  float edgeMask = maskX * maskY;
  if (edgeMask <= 0.001) return bg;

  vec2 clampedUv = clamp(uv, 0.002, 0.998);

  // Two-step 2.5D relief parallax using pixel-aligned Z-depth map
  float d0 = texture2D(dTex, clampedUv).r;
  vec2 step1 = clamp(clampedUv - cam * (d0 - 0.52) * uParallaxAmt, 0.002, 0.998);
  float d1 = texture2D(dTex, step1).r;
  float depth = mix(d0, d1, 0.58);

  // Gentle depth-modulated breathing zoom so foreground hand/kittens breathe ahead of background
  vec2 breathUv = clampedUv - cam * (depth - 0.52) * uParallaxAmt;
  breathUv = clamp(breathUv, 0.002, 0.998);

  // Chromatic dispersion along liquid refraction vector
  vec2 chromOff = normalize(distortUv + vec2(0.0001, 0.0001)) * chromAmt;
  float r = texture2D(cTex, clamp(breathUv + chromOff, 0.002, 0.998)).r;
  float g = texture2D(cTex, breathUv).g;
  float b = texture2D(cTex, clamp(breathUv - chromOff, 0.002, 0.998)).b;
  vec3 col = vec3(r, g, b);

  // Add scene-anchored living glow pulses
  col += sceneLivingLights(breathUv, sceneId, uTime);

  return mix(bg, col, edgeMask);
}

void main() {
  // 1. Real physical water-ripple refraction field
  vec2 waterRefract;
  float waterSpec;
  computeWaterField(vUv, waterRefract, waterSpec);

  // 2. Smooth cinema transition curve (liquid glass refraction + depth push)
  float t = clamp(uTrans, 0.0, 1.0);
  float ease = t * t * (3.0 - 2.0 * t);
  float bell = sin(ease * 3.14159265);

  vec2 deltaC = (vUv - vec2(0.5, 0.44)) * vec2(uAspect, 1.0);
  float distC = length(deltaC);
  vec2 radialDir = deltaC / max(distC, 0.001);

  // Expanding liquid-glass shockwave during scene transition
  float waveFront = exp(-pow((distC - ease * 1.15) * 5.2, 2.0)) * bell;
  vec2 morphSwirl =
    radialDir * waveFront * 0.036 +
    vec2(
      sin(vUv.y * 12.0 + ease * 5.5),
      cos(vUv.x * 10.0 - ease * 4.8)
    ) * bell * 0.012;

  vec2 totalDistortA = waterRefract + morphSwirl * (0.4 + ease * 0.9);
  vec2 totalDistortB = waterRefract - morphSwirl * (1.3 - ease * 0.9);

  float chromA = length(waterRefract) * 0.28 + bell * 0.0065;
  float chromB = length(waterRefract) * 0.28 + bell * 0.0065;

  vec3 colA = sampleScene(
    uColorA, uDepthA, uRectA, uSceneA, vUv, uCam,
    totalDistortA, chromA, -ease * 0.075
  );

  vec3 finalCol = colA;

  if (t > 0.001) {
    vec3 colB = sampleScene(
      uColorB, uDepthB, uRectB, uSceneB, vUv, uCam,
      totalDistortB, chromB, (1.0 - ease) * 0.075
    );
    // Optical wave-masked blend so Scene B washes gracefully across Scene A
    float spatialMix = smoothstep(-0.22, 0.22, (ease * 1.35 - distC * 0.45) - 0.12);
    float blend = mix(ease, spatialMix, 0.55);
    finalCol = mix(colA, colB, blend);

    // Subtle sakura-gold luminous refraction crest along the transition wave
    finalCol += mix(vec3(0.92, 0.67, 0.76), vec3(0.96, 0.84, 0.60), 0.45) * waveFront * 0.22;
  }

  // 3. Crisp specular highlights on active water-ripple wave crests
  finalCol += mix(vec3(0.92, 0.68, 0.77), vec3(0.86, 0.91, 1.0), 0.45) * waterSpec * 0.34;

  // 4. Floating studio stardust motes
  finalCol += microStardust(vUv, uTime);

  gl_FragColor = vec4(clamp(finalCol, 0.0, 1.0), 1.0);
}
`;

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

export function initWebGLCinemaStage(canvas, scenes, onReady) {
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

  // Fullscreen quad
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
    uRippleOn: gl.getUniformLocation(prog, "uRippleOn"),
    uRipples: gl.getUniformLocation(prog, "uRipples[0]"),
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
    loaded: false,
  }));

  let firstSceneReady = false;
  scenes.forEach((sc, idx) => {
    Promise.all([
      loadImage(sc.image),
      sc.depth ? loadImage(sc.depth).catch(() => null) : Promise.resolve(null),
    ])
      .then(([colorImg, depthImg]) => {
        texSet[idx].color = createTexture(gl, colorImg);
        texSet[idx].depth = depthImg ? createTexture(gl, depthImg) : fallbackDepth;
        texSet[idx].loaded = true;
        if (idx === 0 && !firstSceneReady) {
          firstSceneReady = true;
          canvas.classList.add("is-ready");
          onReady?.();
        }
      })
      .catch(() => {});
  });

  // Sizing & frame-safe normalized rects matching exact 9:16 framing on Mobile & Desktop
  let width = 1;
  let height = 1;
  const IMG_ASPECT = 9 / 16;

  function computeRect(sceneIdx) {
    if (window.innerWidth >= 860) {
      return [0, 0, 1, 1];
    }
    // Mobile portrait: keep chrome "NANA" clear of top nav on Scene 01, boots + CRT clear of HUD on Scene 03
    const padTop = sceneIdx === 0 ? 52 : sceneIdx === 1 ? 36 : 44;
    const padBot = sceneIdx === 2 ? 222 : 0;
    const availW = width;
    const availH = Math.max(120, height - padTop - padBot);

    let drawW = availW;
    let drawH = drawW / IMG_ASPECT;
    if (drawH > availH && sceneIdx === 2) {
      drawH = availH;
      drawW = drawH * IMG_ASPECT;
    }

    const xMin = (width - drawW) * 0.5 / width;
    const yMin = (sceneIdx === 2 ? padTop + (availH - drawH) * 0.5 : padTop) / height;
    return [xMin, yMin, drawW / width, drawH / height];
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

  // Camera state (auto studio figure-8 orbit + desktop pointer + mobile subtle drag/gyro)
  let ptrTargetX = 0;
  let ptrTargetY = 0;
  let ptrX = 0;
  let ptrY = 0;

  // Physical water ripples ring buffer (12 waves max)
  const MAX_RIPPLES = 12;
  const ripples = [];
  let rippleEnabled = true;
  let lastRippleMs = 0;

  function addRippleAtClient(clientX, clientY, strength = 1.0) {
    if (!rippleEnabled) return;
    const rect = canvas.getBoundingClientRect();
    if (
      clientX < rect.left ||
      clientX > rect.right ||
      clientY < rect.top ||
      clientY > rect.bottom
    ) {
      return;
    }
    const ux = (clientX - rect.left) / rect.width;
    const uy = (clientY - rect.top) / rect.height;
    ripples.push({ x: ux, y: uy, birth: performance.now() * 0.001, strength });
    if (ripples.length > MAX_RIPPLES) ripples.shift();
  }

  window.addEventListener(
    "pointermove",
    (e) => {
      const rect = canvas.getBoundingClientRect();
      if (e.clientY <= rect.bottom + 80) {
        const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
        const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
        ptrTargetX = Math.max(-1, Math.min(1, nx));
        ptrTargetY = Math.max(-1, Math.min(1, ny));
      }

      const now = performance.now();
      if (now - lastRippleMs > 65) {
        lastRippleMs = now;
        addRippleAtClient(e.clientX, e.clientY, 0.72);
      }
    },
    { passive: true }
  );

  window.addEventListener(
    "pointerdown",
    (e) => {
      addRippleAtClient(e.clientX, e.clientY, 1.28);
    },
    { passive: true }
  );

  // Gentle mobile gyroscope 3D depth parallax (when supported without prompt friction)
  window.addEventListener(
    "deviceorientation",
    (e) => {
      if (window.innerWidth >= 860 || e.gamma == null || e.beta == null) return;
      ptrTargetX = Math.max(-1, Math.min(1, e.gamma / 28));
      ptrTargetY = Math.max(-1, Math.min(1, (e.beta - 45) / 28));
    },
    { passive: true }
  );

  // Scene & transition state
  let sceneA = 0;
  let sceneB = 0;
  let transStart = 0;
  let transDuration = 1.15;
  let isMorphing = false;

  const rippleUniformArray = new Float32Array(MAX_RIPPLES * 4);
  const startTime = performance.now() * 0.001;

  function render(nowMs) {
    requestAnimationFrame(render);
    if (document.hidden) return;

    // Skip GPU work when scrolled completely past the hero stage
    if (window.scrollY > window.innerHeight * 1.15) return;

    const now = nowMs * 0.001;
    const elapsed = now - startTime;

    // Smooth camera inertia
    ptrX += (ptrTargetX - ptrX) * 0.065;
    ptrY += (ptrTargetY - ptrY) * 0.065;

    // Continuous organic studio figure-8 drift so 3D scenes ALWAYS feel genuinely sculpted & alive
    const driftX = Math.sin(elapsed * 0.58) * 0.42;
    const driftY = Math.cos(elapsed * 0.44) * 0.30;
    const isDesktop = window.innerWidth >= 860;
    const camX = driftX + ptrX * (isDesktop ? 0.85 : 0.48);
    const camY = driftY + ptrY * (isDesktop ? 0.65 : 0.38);

    // Transition progress
    let trans = 0;
    if (isMorphing) {
      trans = Math.min(1, (now - transStart) / transDuration);
      if (trans >= 1) {
        sceneA = sceneB;
        trans = 0;
        isMorphing = false;
      }
    }

    // Update active water ripples buffer
    rippleUniformArray.fill(0);
    for (let i = ripples.length - 1; i >= 0; i--) {
      const age = now - ripples[i].birth;
      if (age > 2.8) {
        ripples.splice(i, 1);
      }
    }
    for (let i = 0; i < ripples.length && i < MAX_RIPPLES; i++) {
      const rp = ripples[i];
      rippleUniformArray[i * 4 + 0] = rp.x;
      rippleUniformArray[i * 4 + 1] = rp.y;
      rippleUniformArray[i * 4 + 2] = now - rp.birth;
      rippleUniformArray[i * 4 + 3] = rp.strength;
    }

    // Bind textures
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

    gl.uniform4f(U.uRectA, rectA[0], rectA[1], rectA[2], rectA[3]);
    gl.uniform4f(U.uRectB, rectB[0], rectB[1], rectB[2], rectB[3]);
    gl.uniform1f(U.uSceneA, sceneA);
    gl.uniform1f(U.uSceneB, sceneB);
    gl.uniform1f(U.uTime, elapsed);
    gl.uniform1f(U.uAspect, width / height);
    gl.uniform2f(U.uCam, camX, camY);
    gl.uniform1f(U.uParallaxAmt, isDesktop ? 0.022 : 0.019);
    gl.uniform1f(U.uTrans, trans);
    gl.uniform1f(U.uRippleOn, rippleEnabled ? 1.0 : 0.0);
    gl.uniform4fv(U.uRipples, rippleUniformArray);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  requestAnimationFrame(render);

  return {
    transitionTo(targetIdx) {
      if (targetIdx === sceneB && isMorphing) return;
      if (targetIdx === sceneA && !isMorphing) return;
      if (isMorphing) {
        sceneA = sceneB;
      }
      sceneB = targetIdx;
      transStart = performance.now() * 0.001;
      isMorphing = true;
      // Emit a centered liquid-glass pulse wave on act change
      ripples.push({ x: 0.5, y: 0.44, birth: transStart, strength: 1.35 });
      if (ripples.length > MAX_RIPPLES) ripples.shift();
    },
    setRippleEnabled(on) {
      rippleEnabled = Boolean(on);
      if (!rippleEnabled) ripples.length = 0;
    },
    pulseCenter() {
      if (!rippleEnabled) return;
      ripples.push({ x: 0.5, y: 0.44, birth: performance.now() * 0.001, strength: 1.3 });
      if (ripples.length > MAX_RIPPLES) ripples.shift();
    },
  };
}
