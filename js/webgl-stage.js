/**
 * NANA V11 · 1-Screen Full-Bleed WebGL 3D Sculpture Centerpiece
 * Backs the interactive 2D rigid-body physics toy playground with:
 * - Bold 2.5D Z-depth volumetric parallax
 * - Real-time 3D normal-map cursor rim-lighting (with filmic highlight roll-off)
 * - 1-click liquid-glass pose cycling across NANA's 3 locked 3D art-toy scenes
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

uniform vec4 uRectA;
uniform vec4 uRectB;
uniform float uSceneA;
uniform float uSceneB;

uniform float uTime;
uniform float uAspect;
uniform vec2 uCam;
uniform vec2 uLightUv;
uniform float uParallaxAmt;
uniform float uTrans;

const vec3 STUDIO_BG_TOP = vec3(0.032, 0.052, 0.122);
const vec3 STUDIO_BG_BOT = vec3(0.014, 0.025, 0.062);

vec3 studioBackdrop(vec2 uv) {
  float d = length((uv - vec2(0.5, 0.36)) * vec2(uAspect * 0.54, 1.0));
  vec3 base = mix(STUDIO_BG_TOP, STUDIO_BG_BOT, smoothstep(0.0, 0.96, d));
  float dCur = length((uv - uLightUv) * vec2(uAspect, 1.0));
  base += vec3(0.09, 0.065, 0.13) * exp(-dCur * dCur * 5.0);
  return base;
}

vec3 sceneLivingLights(vec2 suv, float sceneId, float t) {
  vec3 addLight = vec3(0.0);
  if (sceneId < 0.5) {
    vec2 orbPos = vec2(0.84, 0.36);
    float dOrb = length((suv - orbPos) * vec2(0.5625, 1.0));
    float pulse = 0.75 + 0.25 * sin(t * 2.2);
    addLight += vec3(1.0, 0.85, 0.56) * exp(-dOrb * dOrb * 88.0) * 0.18 * pulse;
  } else if (sceneId < 1.5) {
    vec2 starPos = vec2(0.72, 0.27);
    float dStar = length((suv - starPos) * vec2(0.5625, 1.0));
    float twinkle = 0.70 + 0.30 * sin(t * 3.4);
    addLight += vec3(1.0, 0.88, 0.54) * exp(-dStar * dStar * 124.0) * 0.24 * twinkle;
  } else {
    vec2 winPos = vec2(0.71, 0.41);
    float dWin = length((suv - winPos) * vec2(0.5625, 1.0));
    addLight += vec3(1.0, 0.78, 0.46) * exp(-dWin * dWin * 76.0) * 0.18 * (0.78 + 0.22 * sin(t * 2.6));
  }
  return addLight;
}

vec4 sampleScene(
  sampler2D cTex,
  sampler2D dTex,
  vec4 rect,
  float sceneId,
  vec2 canvasUv,
  vec2 cam,
  vec2 distortUv,
  float depthPush
) {
  vec2 localUv = (canvasUv - rect.xy) / rect.zw;
  vec2 centered = localUv - vec2(0.5);
  vec2 uv = localUv + distortUv + centered * depthPush;

  float featherX = uAspect > 1.0 ? 0.15 : 0.065;
  float maskX = smoothstep(0.0, featherX, uv.x) * smoothstep(1.0, 1.0 - featherX, uv.x);
  float maskY = smoothstep(0.0, 0.018, uv.y) * smoothstep(1.0, 0.93, uv.y);
  float edgeMask = maskX * maskY;
  if (edgeMask <= 0.001) return vec4(0.0);

  vec2 clampedUv = clamp(uv, 0.002, 0.998);
  float d0 = texture2D(dTex, clampedUv).r;
  vec2 step1 = clamp(clampedUv - cam * (d0 - 0.50) * uParallaxAmt, 0.002, 0.998);
  float d1 = texture2D(dTex, step1).r;
  float depth = mix(d0, d1, 0.62);
  vec2 breathUv = clamp(clampedUv - cam * (depth - 0.50) * uParallaxAmt, 0.002, 0.998);

  vec3 col = texture2D(cTex, breathUv).rgb;

  // Real-time 3D surface-normal cursor lighting with filmic highlight roll-off
  float subjectMask = smoothstep(0.06, 0.28, depth);
  if (subjectMask > 0.01) {
    vec2 eps = vec2(0.005, 0.005 * 0.5625);
    float dL = texture2D(dTex, clamp(breathUv - vec2(eps.x, 0.0), 0.002, 0.998)).r;
    float dR = texture2D(dTex, clamp(breathUv + vec2(eps.x, 0.0), 0.002, 0.998)).r;
    float dU = texture2D(dTex, clamp(breathUv - vec2(0.0, eps.y), 0.002, 0.998)).r;
    float dD = texture2D(dTex, clamp(breathUv + vec2(0.0, eps.y), 0.002, 0.998)).r;
    vec3 N = normalize(vec3((dL - dR) * 4.0, (dU - dD) * 4.0, 0.35));

    vec3 lightPos = vec3(uLightUv.x, uLightUv.y, 0.58);
    vec3 fragPos = vec3(canvasUv.x, canvasUv.y, depth * 0.42);
    vec3 L = normalize(lightPos - fragPos);
    vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));

    float distL = length((canvasUv - uLightUv) * vec2(uAspect, 1.0));
    float atten = exp(-distL * distL * 4.4);
    float ndl = max(dot(N, L), 0.0);
    float spec = pow(max(dot(N, H), 0.0), 16.0);

    vec3 rimTint = mix(vec3(0.98, 0.74, 0.84), vec3(1.0, 0.89, 0.65), 0.45);
    vec3 lightAdd = (col * ndl * 0.22 + rimTint * spec * 0.20) * atten * subjectMask;
    col += (vec3(1.0) - col) * lightAdd;
  }

  col += (vec3(1.0) - col) * sceneLivingLights(breathUv, sceneId, uTime);
  return vec4(col, edgeMask);
}

void main() {
  vec3 bg = studioBackdrop(vUv);

  float t = clamp(uTrans, 0.0, 1.0);
  float ease = t * t * (3.0 - 2.0 * t);
  float bell = sin(ease * 3.14159265);

  vec2 deltaC = (vUv - vec2(0.5, 0.44)) * vec2(uAspect, 1.0);
  float distC = length(deltaC);
  vec2 radialDir = deltaC / max(distC, 0.001);
  float waveFront = exp(-pow((distC - ease * 1.15) * 4.8, 2.0)) * bell;
  vec2 morphSwirl = radialDir * waveFront * 0.028;

  vec4 sampA = sampleScene(uColorA, uDepthA, uRectA, uSceneA, vUv, uCam, morphSwirl * ease, -ease * 0.06);
  vec3 colA = mix(bg, sampA.rgb, sampA.a);
  vec3 finalCol = colA;

  if (t > 0.001) {
    vec4 sampB = sampleScene(uColorB, uDepthB, uRectB, uSceneB, vUv, uCam, -morphSwirl * (1.0 - ease), (1.0 - ease) * 0.06);
    vec3 colB = mix(bg, sampB.rgb, sampB.a);
    finalCol = mix(colA, colB, ease);
    finalCol += (vec3(1.0) - finalCol) * vec3(0.94, 0.72, 0.80) * waveFront * 0.16;
  }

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
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([r, g, b, 255]));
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

export function initWebGLCinemaStage(canvas, scenes) {
  if (!canvas) return null;
  const gl = canvas.getContext("webgl", { alpha: false, antialias: true, powerPreference: "high-performance" });
  if (!gl) return null;

  const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
  if (!vs || !fs) return null;

  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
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
    uLightUv: gl.getUniformLocation(prog, "uLightUv"),
    uParallaxAmt: gl.getUniformLocation(prog, "uParallaxAmt"),
    uTrans: gl.getUniformLocation(prog, "uTrans"),
  };

  gl.uniform1i(U.uColorA, 0);
  gl.uniform1i(U.uDepthA, 1);
  gl.uniform1i(U.uColorB, 2);
  gl.uniform1i(U.uDepthB, 3);

  const fallbackColor = createPlaceholderTexture(gl, 7, 12, 27);
  const fallbackDepth = createPlaceholderTexture(gl, 128, 128, 128);
  const texSet = scenes.map(() => ({ color: fallbackColor, depth: fallbackDepth }));

  scenes.forEach((sc, idx) => {
    Promise.all([
      loadImage(sc.image),
      sc.depth ? loadImage(sc.depth).catch(() => null) : Promise.resolve(null),
    ])
      .then(([colorImg, depthImg]) => {
        texSet[idx].color = createTexture(gl, colorImg);
        texSet[idx].depth = depthImg ? createTexture(gl, depthImg) : fallbackDepth;
        if (idx === 0) canvas.classList.add("is-ready");
      })
      .catch(() => {});
  });

  let width = 1;
  let height = 1;
  const IMG_ASPECT = 9 / 16;

  function computeRect(sceneIdx) {
    const isDesktop = window.innerWidth >= 860;
    const padTop = isDesktop ? 50 : 54;
    const padBot = isDesktop ? 76 : 92;
    const availH = Math.max(220, height - padTop - padBot);
    let drawH = availH;
    let drawW = drawH * IMG_ASPECT;
    if (drawW > width * (isDesktop ? 0.48 : 0.96)) {
      drawW = width * (isDesktop ? 0.48 : 0.96);
      drawH = drawW / IMG_ASPECT;
    }
    const xMin = (width - drawW) * 0.5 / width;
    const yMin = (padTop + (availH - drawH) * 0.42) / height;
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

  let ptrTargetX = 0;
  let ptrTargetY = 0;
  let ptrX = 0;
  let ptrY = 0;
  let lightTargetX = 0.5;
  let lightTargetY = 0.36;
  let lightX = 0.5;
  let lightY = 0.36;
  let hasPointer = false;

  let sceneA = 0;
  let sceneB = 0;
  let transStart = 0;
  let isMorphing = false;

  window.addEventListener(
    "pointermove",
    (e) => {
      if (window.scrollY > window.innerHeight) return;
      hasPointer = true;
      const ux = e.clientX / Math.max(1, window.innerWidth);
      const uy = e.clientY / Math.max(1, window.innerHeight);
      ptrTargetX = Math.max(-1, Math.min(1, (ux - 0.5) * 2));
      ptrTargetY = Math.max(-1, Math.min(1, (uy - 0.5) * 2));
      lightTargetX = ux;
      lightTargetY = uy;
    },
    { passive: true }
  );

  const startTime = performance.now() * 0.001;

  function render(nowMs) {
    requestAnimationFrame(render);
    if (document.hidden || window.scrollY > window.innerHeight * 1.15) return;

    const now = nowMs * 0.001;
    const elapsed = now - startTime;

    ptrX += (ptrTargetX - ptrX) * 0.08;
    ptrY += (ptrTargetY - ptrY) * 0.08;

    const idleLX = 0.5 + Math.sin(elapsed * 0.72) * 0.25;
    const idleLY = 0.36 + Math.cos(elapsed * 0.52) * 0.14;
    lightX += ((hasPointer ? lightTargetX : idleLX) - lightX) * 0.08;
    lightY += ((hasPointer ? lightTargetY : idleLY) - lightY) * 0.08;

    const isDesktop = window.innerWidth >= 860;
    const camX = Math.sin(elapsed * 0.55) * 0.38 + ptrX * (isDesktop ? 0.92 : 0.48);
    const camY = Math.cos(elapsed * 0.42) * 0.26 + ptrY * (isDesktop ? 0.68 : 0.36);

    let trans = 0;
    if (isMorphing) {
      trans = Math.min(1, (now - transStart) / 0.85);
      if (trans >= 1) {
        sceneA = sceneB;
        trans = 0;
        isMorphing = false;
      }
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
    gl.uniform4f(U.uRectA, rectA[0], rectA[1], rectA[2], rectA[3]);
    gl.uniform4f(U.uRectB, rectB[0], rectB[1], rectB[2], rectB[3]);
    gl.uniform1f(U.uSceneA, sceneA);
    gl.uniform1f(U.uSceneB, sceneB);
    gl.uniform1f(U.uTime, elapsed);
    gl.uniform1f(U.uAspect, width / height);
    gl.uniform2f(U.uCam, camX, camY);
    gl.uniform2f(U.uLightUv, lightX, lightY);
    gl.uniform1f(U.uParallaxAmt, isDesktop ? 0.036 : 0.024);
    gl.uniform1f(U.uTrans, trans);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  requestAnimationFrame(render);

  return {
    cyclePose() {
      const next = (sceneB + 1) % scenes.length;
      if (isMorphing) sceneA = sceneB;
      sceneB = next;
      transStart = performance.now() * 0.001;
      isMorphing = true;
      return next;
    },
    getPoseIndex: () => sceneB,
  };
}
