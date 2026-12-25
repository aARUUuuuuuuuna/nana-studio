/**
 * NANA V12 · Exact-Box 9:16 WebGL Depth Parallax + Physical Water Refraction Layer
 * Mounted inside `.character-stage` (100% identical bounding box as the 4 real MP4 videos)
 * so handoffs between live interactive 2.5D resting states and Seedance 2.6 character videos
 * have ZERO pixel jump!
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

uniform sampler2D uColor;
uniform sampler2D uDepth;
uniform float uSceneId;
uniform float uTime;
uniform vec2 uCam;
uniform vec2 uLightUv;
uniform float uParallaxAmt;
uniform float uRippleOn;
uniform vec4 uRipples[12];

void computeWaterField(vec2 uv, out vec2 refractOff, out float specGlow) {
  refractOff = vec2(0.0);
  specGlow = 0.0;
  if (uRippleOn < 0.5) return;

  for (int i = 0; i < 12; i++) {
    vec4 rp = uRipples[i];
    if (rp.w <= 0.001) continue;
    vec2 delta = (uv - rp.xy) * vec2(0.5625, 1.0);
    float dist = length(delta);
    float radius = rp.z * 0.34;
    float band = dist - radius;
    float env = exp(-band * band * 520.0) * exp(-rp.z * 1.45) * rp.w;
    if (env > 0.001) {
      vec2 dir = delta / max(dist, 0.0008);
      float wave = cos(band * 62.0) * env;
      refractOff += dir * wave * 0.013;
      specGlow += pow(max(0.0, sin(band * 62.0 + 0.6)), 3.0) * env;
    }
  }
}

vec3 sceneLivingLights(vec2 uv, float sid, float t) {
  vec3 add = vec3(0.0);
  if (sid < 0.5) {
    float d = length((uv - vec2(0.84, 0.36)) * vec2(0.5625, 1.0));
    add += vec3(1.0, 0.85, 0.56) * exp(-d * d * 90.0) * 0.16 * (0.75 + 0.25 * sin(t * 2.2));
  } else if (sid < 1.5) {
    float d = length((uv - vec2(0.72, 0.27)) * vec2(0.5625, 1.0));
    add += vec3(1.0, 0.88, 0.54) * exp(-d * d * 124.0) * 0.22 * (0.72 + 0.28 * sin(t * 3.4));
  } else {
    float d = length((uv - vec2(0.71, 0.41)) * vec2(0.5625, 1.0));
    add += vec3(1.0, 0.78, 0.46) * exp(-d * d * 76.0) * 0.18 * (0.78 + 0.22 * sin(t * 2.6));
  }
  return add;
}

void main() {
  vec2 waterOff;
  float waterSpec;
  computeWaterField(vUv, waterOff, waterSpec);

  vec2 uv0 = clamp(vUv + waterOff, 0.002, 0.998);
  float d0 = texture2D(uDepth, uv0).r;
  vec2 step1 = clamp(uv0 - uCam * (d0 - 0.50) * uParallaxAmt, 0.002, 0.998);
  float d1 = texture2D(uDepth, step1).r;
  float depth = mix(d0, d1, 0.6);
  vec2 uv = clamp(uv0 - uCam * (depth - 0.50) * uParallaxAmt, 0.002, 0.998);

  vec2 chromOff = normalize(waterOff + vec2(0.0001)) * length(waterOff) * 0.28;
  float r = texture2D(uColor, clamp(uv + chromOff, 0.002, 0.998)).r;
  float g = texture2D(uColor, uv).g;
  float b = texture2D(uColor, clamp(uv - chromOff, 0.002, 0.998)).b;
  vec3 col = vec3(r, g, b);

  // Subtle 3D normal-map rim lighting tracking pointer with filmic roll-off
  float subj = smoothstep(0.08, 0.30, depth);
  if (subj > 0.01) {
    vec2 eps = vec2(0.005, 0.005 * 0.5625);
    float dL = texture2D(uDepth, clamp(uv - vec2(eps.x, 0.0), 0.002, 0.998)).r;
    float dR = texture2D(uDepth, clamp(uv + vec2(eps.x, 0.0), 0.002, 0.998)).r;
    float dU = texture2D(uDepth, clamp(uv - vec2(0.0, eps.y), 0.002, 0.998)).r;
    float dD = texture2D(uDepth, clamp(uv + vec2(0.0, eps.y), 0.002, 0.998)).r;
    vec3 N = normalize(vec3((dL - dR) * 3.8, (dU - dD) * 3.8, 0.36));

    vec3 L = normalize(vec3(uLightUv.x, uLightUv.y, 0.56) - vec3(uv.x, uv.y, depth * 0.42));
    vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
    float distL = length((uv - uLightUv) * vec2(0.5625, 1.0));
    float atten = exp(-distL * distL * 4.5);
    float ndl = max(dot(N, L), 0.0);
    float spec = pow(max(dot(N, H), 0.0), 16.0);
    vec3 tint = mix(vec3(0.98, 0.74, 0.84), vec3(1.0, 0.89, 0.65), 0.45);
    col += (vec3(1.0) - col) * (col * ndl * 0.20 + tint * spec * 0.18) * atten * subj;
  }

  col += (vec3(1.0) - col) * sceneLivingLights(uv, uSceneId, uTime);
  col += (vec3(1.0) - col) * mix(vec3(0.92, 0.68, 0.77), vec3(0.86, 0.91, 1.0), 0.45) * waterSpec * 0.28;

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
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
    uColor: gl.getUniformLocation(prog, "uColor"),
    uDepth: gl.getUniformLocation(prog, "uDepth"),
    uSceneId: gl.getUniformLocation(prog, "uSceneId"),
    uTime: gl.getUniformLocation(prog, "uTime"),
    uCam: gl.getUniformLocation(prog, "uCam"),
    uLightUv: gl.getUniformLocation(prog, "uLightUv"),
    uParallaxAmt: gl.getUniformLocation(prog, "uParallaxAmt"),
    uRippleOn: gl.getUniformLocation(prog, "uRippleOn"),
    uRipples: gl.getUniformLocation(prog, "uRipples[0]"),
  };
  gl.uniform1i(U.uColor, 0);
  gl.uniform1i(U.uDepth, 1);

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

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  resize();
  window.addEventListener("resize", resize);

  let activeScene = 0;
  let paused = false;
  let rippleEnabled = true;

  let ptrTargetX = 0;
  let ptrTargetY = 0;
  let ptrX = 0;
  let ptrY = 0;
  let lightTargetX = 0.5;
  let lightTargetY = 0.36;
  let lightX = 0.5;
  let lightY = 0.36;
  let hasPointer = false;

  const MAX_RIPPLES = 12;
  const ripples = [];
  let lastRippleMs = 0;
  const rippleUniformArray = new Float32Array(MAX_RIPPLES * 4);

  function addRippleAtClient(cx, cy, strength = 0.9) {
    if (!rippleEnabled || paused) return;
    const rect = canvas.getBoundingClientRect();
    if (cx < rect.left || cx > rect.right || cy < rect.top || cy > rect.bottom) return;
    const ux = (cx - rect.left) / Math.max(1, rect.width);
    const uy = (cy - rect.top) / Math.max(1, rect.height);
    ripples.push({ x: ux, y: uy, birth: performance.now() * 0.001, strength });
    if (ripples.length > MAX_RIPPLES) ripples.shift();
  }

  window.addEventListener(
    "pointermove",
    (e) => {
      if (paused || window.scrollY > window.innerHeight) return;
      const rect = canvas.getBoundingClientRect();
      if (e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom) {
        hasPointer = true;
        const ux = (e.clientX - rect.left) / Math.max(1, rect.width);
        const uy = (e.clientY - rect.top) / Math.max(1, rect.height);
        ptrTargetX = (ux - 0.5) * 2;
        ptrTargetY = (uy - 0.5) * 2;
        lightTargetX = ux;
        lightTargetY = uy;
        const now = performance.now();
        if (now - lastRippleMs > 60) {
          lastRippleMs = now;
          addRippleAtClient(e.clientX, e.clientY, 0.72);
        }
      }
    },
    { passive: true }
  );

  const startTime = performance.now() * 0.001;

  function render(nowMs) {
    requestAnimationFrame(render);
    if (document.hidden || paused || window.scrollY > window.innerHeight * 1.1) return;

    const now = nowMs * 0.001;
    const elapsed = now - startTime;
    ptrX += (ptrTargetX - ptrX) * 0.08;
    ptrY += (ptrTargetY - ptrY) * 0.08;

    const idleLX = 0.5 + Math.sin(elapsed * 0.7) * 0.25;
    const idleLY = 0.36 + Math.cos(elapsed * 0.5) * 0.14;
    lightX += ((hasPointer ? lightTargetX : idleLX) - lightX) * 0.08;
    lightY += ((hasPointer ? lightTargetY : idleLY) - lightY) * 0.08;

    const isDesktop = window.innerWidth >= 860;
    const camX = Math.sin(elapsed * 0.55) * 0.28 + ptrX * (isDesktop ? 0.65 : 0.32);
    const camY = Math.cos(elapsed * 0.42) * 0.20 + ptrY * (isDesktop ? 0.48 : 0.24);

    rippleUniformArray.fill(0);
    for (let i = ripples.length - 1; i >= 0; i--) {
      if (now - ripples[i].birth > 2.5) ripples.splice(i, 1);
    }
    for (let i = 0; i < ripples.length && i < MAX_RIPPLES; i++) {
      const rp = ripples[i];
      rippleUniformArray[i * 4 + 0] = rp.x;
      rippleUniformArray[i * 4 + 1] = rp.y;
      rippleUniformArray[i * 4 + 2] = now - rp.birth;
      rippleUniformArray[i * 4 + 3] = rp.strength;
    }

    const set = texSet[activeScene] || texSet[0];
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, set.color);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, set.depth);

    gl.uniform1f(U.uSceneId, activeScene);
    gl.uniform1f(U.uTime, elapsed);
    gl.uniform2f(U.uCam, camX, camY);
    gl.uniform2f(U.uLightUv, lightX, lightY);
    gl.uniform1f(U.uParallaxAmt, isDesktop ? 0.022 : 0.015);
    gl.uniform1f(U.uRippleOn, rippleEnabled ? 1.0 : 0.0);
    gl.uniform4fv(U.uRipples, rippleUniformArray);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  requestAnimationFrame(render);

  return {
    setScene(idx) {
      activeScene = Math.max(0, Math.min(scenes.length - 1, idx));
      ptrX = ptrTargetX = 0;
      ptrY = ptrTargetY = 0;
    },
    setPaused(flag) {
      paused = Boolean(flag);
      canvas.classList.toggle("is-video-active", paused);
    },
    setRippleEnabled(on) {
      rippleEnabled = Boolean(on);
      if (!rippleEnabled) ripples.length = 0;
    },
  };
}
