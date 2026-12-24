/**
 * NANA V10 · Continuous Scroll-Scrubbed Living 3D WebGL Cinema Stage
 * - Alive from Millisecond 0: cinematic opening bloom + orbiting rim light
 * - Real-time 3D Surface Normals computed from pixel-aligned Z-depth maps so the user's
 *   cursor physically casts a sculpted 3D sakura-gold studio key-light across NANA's face,
 *   pink hair waves, black silk damask, chrome "NANA", and black kittens!
 * - Bold 2.5D Volumetric Depth Parallax (hand pops forward, chrome NANA floats behind)
 * - 100% Continuous Scroll-Driven Morph (`progress 0..1` via 360vh sticky stage — ZERO
 *   discrete 1-2-3 slide clicking or stuck wheel-hijack!)
 * - Real physical water-ripple refraction ("流光水波") + direct 3D object burst on click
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
uniform float uIntro;     // 0 -> 1 opening bloom reveal on page load
uniform float uAspect;
uniform vec2 uCam;
uniform vec2 uLightUv;    // Real-time 3D cursor / ambient studio spotlight pos [0..1]
uniform float uParallaxAmt;
uniform float uTrans;     // 0..1 continuous scroll-scrubbed liquid-glass morph

uniform float uRippleOn;
uniform vec4 uRipples[12]; // xy = uv pos, z = age (sec), w = strength

uniform vec2 uHotspotPos;
uniform float uHotspotHover;
uniform vec4 uBurst;       // xy = canvas uv, z = age (sec), w = strength

const vec3 STUDIO_BG_TOP = vec3(0.032, 0.052, 0.122);
const vec3 STUDIO_BG_BOT = vec3(0.016, 0.028, 0.066);

vec3 studioBackdrop(vec2 uv, float lightX) {
  float d = length((uv - vec2(lightX, 0.36)) * vec2(uAspect * 0.54, 1.0));
  vec3 base = mix(STUDIO_BG_TOP, STUDIO_BG_BOT, smoothstep(0.0, 0.94, d));
  // Subtle ambient moonlight glow following the user's cursor across the studio void
  float dCur = length((uv - uLightUv) * vec2(uAspect, 1.0));
  base += vec3(0.11, 0.08, 0.16) * exp(-dCur * dCur * 5.2);
  return base;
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
    float radius = rp.z * 0.36;
    float band = dist - radius;

    float env = exp(-band * band * 480.0) * exp(-rp.z * 1.38) * rp.w;
    if (env > 0.001) {
      vec2 dir = delta / max(dist, 0.0008);
      float wave = cos(band * 60.0) * env;
      refractOff += dir * wave * 0.015;
      specGlow += pow(max(0.0, sin(band * 60.0 + 0.6)), 3.0) * env;
    }
  }
}

vec3 sceneLivingLights(vec2 suv, float sceneId, float t, float hoverBoost) {
  vec3 addLight = vec3(0.0);

  if (sceneId < 0.5) {
    vec2 orbPos = vec2(0.84, 0.36);
    float dOrb = length((suv - orbPos) * vec2(0.5625, 1.0));
    float pulse = (0.72 + 0.28 * sin(t * 2.2)) * (1.0 + hoverBoost * 0.9);
    addLight += vec3(1.0, 0.85, 0.55) * exp(-dOrb * dOrb * 86.0) * 0.20 * pulse;
    addLight += vec3(0.92, 0.67, 0.76) * exp(-dOrb * dOrb * 24.0) * 0.07 * pulse;
  } else if (sceneId < 1.5) {
    vec2 starPos = vec2(0.72, 0.27);
    float dStar = length((suv - starPos) * vec2(0.5625, 1.0));
    float twinkle = (0.68 + 0.32 * sin(t * 3.5) * cos(t * 1.7)) * (1.0 + hoverBoost * 0.95);
    addLight += vec3(1.0, 0.88, 0.54) * exp(-dStar * dStar * 124.0) * 0.27 * twinkle;
    addLight += vec3(0.95, 0.72, 0.80) * exp(-dStar * dStar * 28.0) * 0.08 * twinkle;
  } else {
    vec2 winPos = vec2(0.71, 0.41);
    float dWin = length((suv - winPos) * vec2(0.5625, 1.0));
    float candle = (0.76 + 0.24 * sin(t * 2.7 + sin(t * 1.3))) * (1.0 + hoverBoost * 0.95);
    addLight += vec3(1.0, 0.78, 0.46) * exp(-dWin * dWin * 74.0) * 0.21 * candle;

    vec2 whalePos = vec2(0.73, 0.55);
    float dWhale = length((suv - whalePos) * vec2(0.5625, 1.0));
    addLight += vec3(0.95, 0.67, 0.79) * exp(-dWhale * dWhale * 60.0) * 0.11 * (0.75 + 0.25 * sin(t * 1.9 + 1.2) + hoverBoost * 0.5);

    vec2 crtPos = vec2(0.70, 0.69);
    float dCrt = length((suv - crtPos) * vec2(0.5625, 1.0));
    addLight += vec3(0.98, 0.86, 0.58) * exp(-dCrt * dCrt * 70.0) * 0.13 * (0.85 + 0.15 * sin(t * 5.2) + hoverBoost * 0.45);
  }

  return addLight;
}

// Sample a 2.5D depth-displaced scene WITH REAL-TIME 3D NORMAL-MAP CURSOR LIGHTING!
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

  float featherX = uAspect > 1.0 ? 0.15 : 0.075;
  float featherTop = 0.018;
  float featherBot = 0.065;
  float maskX = smoothstep(0.0, featherX, uv.x) * smoothstep(1.0, 1.0 - featherX, uv.x);
  float maskY = smoothstep(0.0, featherTop, uv.y) * smoothstep(1.0, 1.0 - featherBot, uv.y);
  float edgeMask = maskX * maskY;
  if (edgeMask <= 0.001) return vec4(0.0);

  vec2 clampedUv = clamp(uv, 0.002, 0.998);

  // Two-step 2.5D relief parallax using pixel-aligned Z-depth map
  float d0 = texture2D(dTex, clampedUv).r;
  vec2 step1 = clamp(clampedUv - cam * (d0 - 0.50) * uParallaxAmt, 0.002, 0.998);
  float d1 = texture2D(dTex, step1).r;
  float depth = mix(d0, d1, 0.62);

  vec2 breathUv = clamp(clampedUv - cam * (depth - 0.50) * uParallaxAmt, 0.002, 0.998);

  vec2 chromOff = normalize(distortUv + vec2(0.0001, 0.0001)) * chromAmt;
  float r = texture2D(cTex, clamp(breathUv + chromOff, 0.002, 0.998)).r;
  float g = texture2D(cTex, breathUv).g;
  float b = texture2D(cTex, clamp(breathUv - chromOff, 0.002, 0.998)).b;
  vec3 col = vec3(r, g, b);

  // REAL-TIME 3D SURFACE NORMAL LIGHTING FROM CURSOR POSITION!
  // Moving mouse/finger physically sweeps a sakura-gold studio rim-light over the 3D sculpture!
  float subjectMask = smoothstep(0.06, 0.28, depth);
  if (subjectMask > 0.01) {
    vec2 eps = vec2(0.005, 0.005 * 0.5625);
    float dL = texture2D(dTex, clamp(breathUv - vec2(eps.x, 0.0), 0.002, 0.998)).r;
    float dR = texture2D(dTex, clamp(breathUv + vec2(eps.x, 0.0), 0.002, 0.998)).r;
    float dU = texture2D(dTex, clamp(breathUv - vec2(0.0, eps.y), 0.002, 0.998)).r;
    float dD = texture2D(dTex, clamp(breathUv + vec2(0.0, eps.y), 0.002, 0.998)).r;
    vec3 N = normalize(vec3((dL - dR) * 4.2, (dU - dD) * 4.2, 0.34));

    vec3 lightPos = vec3(uLightUv.x, uLightUv.y, 0.58);
    vec3 fragPos = vec3(canvasUv.x, canvasUv.y, depth * 0.42);
    vec3 L = normalize(lightPos - fragPos);
    vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));

    float distL = length((canvasUv - uLightUv) * vec2(uAspect, 1.0));
    float atten = exp(-distL * distL * 4.2);
    float ndl = max(dot(N, L), 0.0);
    float spec = pow(max(dot(N, H), 0.0), 16.0);

    vec3 rimTint = mix(vec3(0.98, 0.74, 0.84), vec3(1.0, 0.89, 0.65), 0.45);
    vec3 lightAdd = (col * ndl * 0.24 + rimTint * spec * 0.22) * atten * subjectMask;
    col += (vec3(1.0) - col) * lightAdd;
  }

  col += sceneLivingLights(breathUv, sceneId, uTime, hoverBoost);
  return vec4(col, edgeMask);
}

void main() {
  float t = clamp(uTrans, 0.0, 1.0);
  float ease = t * t * (3.0 - 2.0 * t);
  float bell = sin(ease * 3.14159265);

  float lightX = mix(uRectA.x + uRectA.z * 0.5, uRectB.x + uRectB.z * 0.5, ease);
  vec3 bg = studioBackdrop(vUv, lightX);

  // 1. Physical water-ripple refraction field
  vec2 waterRefract;
  float waterSpec;
  computeWaterField(vUv, waterRefract, waterSpec);

  // 2. Opening entrance sweep wave (alive from millisecond 0!)
  float introEase = 1.0 - pow(1.0 - clamp(uIntro, 0.0, 1.0), 3.0);
  float introZoom = (1.0 - introEase) * -0.10;
  float introFade = smoothstep(0.0, 0.45, uIntro);

  // 3. Direct 3D object burst shockwave
  vec2 burstRefract = vec2(0.0);
  vec3 burstGlow = vec3(0.0);
  if (uBurst.w > 0.001 && uBurst.z < 1.6) {
    vec2 bd = (vUv - uBurst.xy) * vec2(uAspect, 1.0);
    float bDist = length(bd);
    float bRad = uBurst.z * 0.48;
    float bRing = exp(-pow((bDist - bRad) * 18.0, 2.0)) * exp(-uBurst.z * 2.2) * uBurst.w;
    vec2 bDir = bd / max(bDist, 0.001);
    burstRefract = bDir * bRing * 0.024;
    burstGlow += mix(vec3(1.0, 0.85, 0.55), vec3(0.95, 0.68, 0.78), 0.45) * bRing * 0.36;
    float bCore = exp(-bDist * bDist * 140.0) * exp(-uBurst.z * 4.5) * uBurst.w;
    burstGlow += vec3(1.0, 0.92, 0.74) * bCore * 0.26;
  }

  // 4. Continuous scroll-scrubbed optical liquid-glass morph & spatial glide
  vec2 deltaC = (vUv - vec2(0.5, 0.44)) * vec2(uAspect, 1.0);
  float distC = length(deltaC);
  vec2 radialDir = deltaC / max(distC, 0.001);

  float waveFront = exp(-pow((distC - ease * 1.15) * 4.6, 2.0)) * bell;
  vec2 morphSwirl =
    radialDir * waveFront * 0.030 +
    vec2(sin(vUv.y * 10.0 + ease * 5.2), cos(vUv.x * 9.0 - ease * 4.4)) * bell * 0.011;

  vec2 refractAll = waterRefract + burstRefract;
  vec2 distortA = refractAll + morphSwirl * (0.35 + ease * 0.85);
  vec2 distortB = refractAll - morphSwirl * (1.2 - ease * 0.85);
  float chrom = length(refractAll) * 0.28 + bell * 0.0065;

  // Smoothly interpolate rect during scroll so NANA glides continuously Center -> Left -> Right!
  vec4 activeRectA = mix(uRectA, uRectB, ease * 0.42);
  vec4 activeRectB = mix(uRectA, uRectB, 0.58 + ease * 0.42);

  vec4 sampA = sampleScene(
    uColorA, uDepthA, activeRectA, uSceneA, vUv, uCam,
    distortA, chrom, introZoom - ease * 0.068, t < 0.04 ? uHotspotHover : 0.0
  );
  vec3 colA = mix(bg, sampA.rgb, sampA.a * introFade);
  vec3 finalCol = colA;

  if (t > 0.001) {
    vec4 sampB = sampleScene(
      uColorB, uDepthB, activeRectB, uSceneB, vUv, uCam,
      distortB, chrom, (1.0 - ease) * 0.068, t > 0.96 ? uHotspotHover : 0.0
    );
    vec3 colB = mix(bg, sampB.rgb, sampB.a * introFade);

    float spatialMix = smoothstep(-0.24, 0.24, (ease * 1.32 - distC * 0.42) - 0.10);
    float blend = mix(ease, spatialMix, 0.46);
    finalCol = mix(colA, colB, blend);
    finalCol += mix(vec3(0.92, 0.67, 0.76), vec3(0.96, 0.84, 0.60), 0.45) * waveFront * 0.19;
  }

  if (uHotspotHover > 0.01 && (t < 0.05 || t > 0.95)) {
    float dh = length((vUv - uHotspotPos) * vec2(uAspect, 1.0));
    float ring = exp(-pow((dh - 0.064) * 30.0, 2.0)) * uHotspotHover * 0.28;
    finalCol += vec3(0.98, 0.84, 0.62) * ring;
  }

  finalCol += (vec3(1.0) - finalCol) * burstGlow;
  finalCol += (vec3(1.0) - finalCol) * mix(vec3(0.92, 0.68, 0.77), vec3(0.86, 0.91, 1.0), 0.45) * waterSpec * 0.28;

  gl_FragColor = vec4(clamp(finalCol, 0.0, 1.0), 1.0);
}
`;

const SCENE_HOTSPOTS = [
  {
    id: "orb",
    sx: 0.84,
    sy: 0.36,
    radius: 0.14,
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

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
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
    uIntro: gl.getUniformLocation(prog, "uIntro"),
    uAspect: gl.getUniformLocation(prog, "uAspect"),
    uCam: gl.getUniformLocation(prog, "uCam"),
    uLightUv: gl.getUniformLocation(prog, "uLightUv"),
    uParallaxAmt: gl.getUniformLocation(prog, "uParallaxAmt"),
    uTrans: gl.getUniformLocation(prog, "uTrans"),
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

  const texSet = scenes.map(() => ({ color: fallbackColor, depth: fallbackDepth }));

  let firstReadyAt = null;
  scenes.forEach((sc, idx) => {
    Promise.all([
      loadImage(sc.image),
      sc.depth ? loadImage(sc.depth).catch(() => null) : Promise.resolve(null),
    ])
      .then(([colorImg, depthImg]) => {
        texSet[idx].color = createTexture(gl, colorImg);
        texSet[idx].depth = depthImg ? createTexture(gl, depthImg) : fallbackDepth;
        if (idx === 0 && firstReadyAt === null) {
          firstReadyAt = performance.now() * 0.001;
          canvas.classList.add("is-ready");
          addRippleUv(0.5, 0.42, 1.3);
          hooks.onReady?.();
        }
      })
      .catch(() => {});
  });

  let width = 1;
  let height = 1;
  const IMG_ASPECT = 9 / 16;

  function computeRect(sceneIdx) {
    const isDesktop = window.innerWidth >= 860;
    if (isDesktop) {
      const topMargin = sceneIdx === 0 ? 44 : 26;
      const botMargin = sceneIdx === 0 ? 32 : 18;
      const drawH = Math.max(240, height - topMargin - botMargin);
      const drawW = drawH * IMG_ASPECT;
      const centerX = sceneIdx === 0 ? 0.5 : sceneIdx === 1 ? 0.28 : 0.72;
      const xMin = centerX - (drawW * 0.5) / width;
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

    const xMin = ((width - drawW) * 0.5) / width;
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

  // Continuous scroll progress [0..1]
  let scrollTarget = 0;
  let scrollSmooth = 0;
  let activeSceneIdx = 0;

  // Interactive cursor + ambient 3D light
  let hasPointer = false;
  let ptrTargetX = 0;
  let ptrTargetY = 0;
  let ptrX = 0;
  let ptrY = 0;
  let lightTargetX = 0.5;
  let lightTargetY = 0.36;
  let lightX = 0.5;
  let lightY = 0.36;

  const MAX_RIPPLES = 12;
  const ripples = [];
  let rippleEnabled = true;
  let lastRippleMs = 0;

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
    const { inBounds, ux, uy } = clientToCanvasUv(clientX, clientY);
    if (!inBounds) return null;
    const hs = getHotspotCanvasPos(activeSceneIdx);
    const aspect = width / height;
    const dist = Math.hypot((ux - hs.x) * aspect, uy - hs.y);
    const hitRad = Math.max(0.085, hs.radius * 1.2);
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
      const { inBounds, ux, uy } = clientToCanvasUv(e.clientX, e.clientY);
      if (inBounds) {
        hasPointer = true;
        ptrTargetX = Math.max(-1, Math.min(1, (ux - 0.5) * 2));
        ptrTargetY = Math.max(-1, Math.min(1, (uy - 0.5) * 2));
        lightTargetX = ux;
        lightTargetY = uy;

        const now = performance.now();
        if (now - lastRippleMs > 56) {
          lastRippleMs = now;
          addRippleUv(ux, uy, 0.78);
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
      const { inBounds, ux, uy } = clientToCanvasUv(e.clientX, e.clientY);
      if (inBounds) {
        hasPointer = true;
        lightTargetX = ux;
        lightTargetY = uy;
        addRippleUv(ux, uy, 1.3);
      }
    },
    { passive: true }
  );

  window.addEventListener(
    "deviceorientation",
    (e) => {
      if (window.innerWidth >= 860 || e.gamma == null || e.beta == null) return;
      ptrTargetX = Math.max(-1, Math.min(1, e.gamma / 24));
      ptrTargetY = Math.max(-1, Math.min(1, (e.beta - 45) / 24));
      lightTargetX = 0.5 + ptrTargetX * 0.35;
      lightTargetY = 0.38 + ptrTargetY * 0.25;
      hasPointer = true;
    },
    { passive: true }
  );

  const rippleUniformArray = new Float32Array(MAX_RIPPLES * 4);
  const startTime = performance.now() * 0.001;

  function render(nowMs) {
    requestAnimationFrame(render);
    if (document.hidden) return;

    const stageRect = canvas.getBoundingClientRect();
    if (stageRect.bottom < -40) return;

    const now = nowMs * 0.001;
    const elapsed = now - startTime;
    const intro = firstReadyAt === null ? 0 : Math.min(1, (now - firstReadyAt) / 1.3);

    // Silky spring damping on scroll progress & camera/3D cursor spotlight
    scrollSmooth += (scrollTarget - scrollSmooth) * 0.12;
    ptrX += (ptrTargetX - ptrX) * 0.085;
    ptrY += (ptrTargetY - ptrY) * 0.085;
    hoverSmooth += (hoverTarget - hoverSmooth) * 0.12;

    // When idle before mouse moves, smoothly orbit a gentle studio spotlight across NANA!
    const idleLightX = 0.5 + Math.sin(elapsed * 0.72) * 0.28;
    const idleLightY = 0.36 + Math.cos(elapsed * 0.54) * 0.16;
    const targetLX = hasPointer ? lightTargetX : idleLightX;
    const targetLY = hasPointer ? lightTargetY : idleLightY;
    lightX += (targetLX - lightX) * 0.09;
    lightY += (targetLY - lightY) * 0.09;

    const isDesktop = window.innerWidth >= 860;
    const driftX = Math.sin(elapsed * 0.62) * 0.45;
    const driftY = Math.cos(elapsed * 0.48) * 0.32;
    const camX = driftX + ptrX * (isDesktop ? 1.05 : 0.62);
    const camY = driftY + ptrY * (isDesktop ? 0.78 : 0.45);

    // Map continuous scrollSmooth [0..1] into (sceneA, sceneB, trans):
    // 0.00..0.16: Act 01 solo
    // 0.16..0.44: Smooth liquid-glass morph & spatial glide Act 01 -> Act 02
    // 0.44..0.58: Act 02 solo
    // 0.58..0.86: Smooth liquid-glass morph & spatial glide Act 02 -> Act 03
    // 0.86..1.00: Act 03 solo
    let sceneA = 0;
    let sceneB = 1;
    let trans = 0;
    if (scrollSmooth < 0.5) {
      sceneA = 0;
      sceneB = 1;
      trans = smoothstep(0.14, 0.44, scrollSmooth);
      activeSceneIdx = trans < 0.5 ? 0 : 1;
    } else {
      sceneA = 1;
      sceneB = 2;
      trans = smoothstep(0.56, 0.86, scrollSmooth);
      activeSceneIdx = trans < 0.5 ? 1 : 2;
    }

    // Update water ripples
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
    const hs = getHotspotCanvasPos(activeSceneIdx);

    gl.uniform4f(U.uRectA, rectA[0], rectA[1], rectA[2], rectA[3]);
    gl.uniform4f(U.uRectB, rectB[0], rectB[1], rectB[2], rectB[3]);
    gl.uniform1f(U.uSceneA, sceneA);
    gl.uniform1f(U.uSceneB, sceneB);
    gl.uniform1f(U.uTime, elapsed);
    gl.uniform1f(U.uIntro, intro);
    gl.uniform1f(U.uAspect, width / height);
    gl.uniform2f(U.uCam, camX, camY);
    gl.uniform2f(U.uLightUv, lightX, lightY);
    gl.uniform1f(U.uParallaxAmt, isDesktop ? 0.042 : 0.028);
    gl.uniform1f(U.uTrans, trans);
    gl.uniform1f(U.uRippleOn, rippleEnabled ? 1.0 : 0.0);
    gl.uniform4fv(U.uRipples, rippleUniformArray);
    gl.uniform2f(U.uHotspotPos, hs.x, hs.y);
    gl.uniform1f(U.uHotspotHover, hoverSmooth);
    gl.uniform4f(U.uBurst, burst.x, burst.y, now - burst.birth, burst.strength);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  requestAnimationFrame(render);

  return {
    setScrollProgress(p) {
      scrollTarget = Math.max(0, Math.min(1, p));
    },
    tryObjectClick(clientX, clientY) {
      const hit = hitTestHotspot(clientX, clientY);
      if (!hit) return null;
      burst = { x: hit.x, y: hit.y, birth: performance.now() * 0.001, strength: 1.0 };
      addRippleUv(hit.x, hit.y, 1.45);
      return hit.meta;
    },
    setRippleEnabled(on) {
      rippleEnabled = Boolean(on);
      if (!rippleEnabled) ripples.length = 0;
    },
  };
}
