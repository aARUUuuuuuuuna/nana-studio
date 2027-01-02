/**
 * NANA V15 · True 2D Shallow-Water Wave Equation (PDE Ping-Pong Heightfield)
 * + Exact-Box 9:16 2.5D Depth Parallax Layer
 *
 * Replaces artificial analytic concentric rings with a real-time 126x224
 * damped 2D fluid heightfield simulation:
 * - Continuous smooth liquid wake along pointer/finger movement
 * - Authentic wave interference, propagation & silky viscous damping
 * - Subtle optical Snell-like refraction + crisp glassy moonlight crest specular
 *   (ZERO jagged bullseye rings, ZERO RGB glitch fringe, ZERO garish pink glow)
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
uniform sampler2D uWater;
uniform float uSceneId;
uniform float uTime;
uniform vec2 uCam;
uniform vec2 uLightUv;
uniform float uParallaxAmt;
uniform float uRippleOn;

vec3 sceneLivingLights(vec2 uv, float sid, float t) {
  vec3 add = vec3(0.0);
  if (sid < 0.5) {
    float d = length((uv - vec2(0.84, 0.36)) * vec2(0.5625, 1.0));
    add += vec3(1.0, 0.85, 0.56) * exp(-d * d * 90.0) * 0.14 * (0.76 + 0.24 * sin(t * 2.2));
  } else if (sid < 1.5) {
    float d = length((uv - vec2(0.72, 0.27)) * vec2(0.5625, 1.0));
    add += vec3(1.0, 0.88, 0.54) * exp(-d * d * 124.0) * 0.18 * (0.74 + 0.26 * sin(t * 3.2));
  } else {
    float d = length((uv - vec2(0.71, 0.41)) * vec2(0.5625, 1.0));
    add += vec3(1.0, 0.78, 0.46) * exp(-d * d * 76.0) * 0.16 * (0.78 + 0.22 * sin(t * 2.5));
  }
  return add;
}

void main() {
  // Sample true 2D wave-equation surface slope (normalX, normalY) and height
  vec2 wGrad = vec2(0.0);
  float wHeight = 0.0;
  if (uRippleOn > 0.5) {
    vec4 ws = texture2D(uWater, vUv);
    wGrad = (ws.rg - 0.5) * 2.0;
    wHeight = (ws.b - 0.5) * 2.0;
  }

  // Smooth optical water refraction (gentle liquid distortion, zero harsh jitter)
  vec2 refractOff = wGrad * vec2(0.015, 0.010);
  vec2 uv0 = clamp(vUv + refractOff, 0.002, 0.998);

  // Subtle 2.5D depth parallax
  float d0 = texture2D(uDepth, uv0).r;
  vec2 step1 = clamp(uv0 - uCam * (d0 - 0.50) * uParallaxAmt, 0.002, 0.998);
  float d1 = texture2D(uDepth, step1).r;
  float depth = mix(d0, d1, 0.6);
  vec2 uv = clamp(uv0 - uCam * (depth - 0.50) * uParallaxAmt, 0.002, 0.998);

  vec3 col = texture2D(uColor, uv).rgb;

  // Delicate 3D normal-map rim lighting tracking pointer with filmic roll-off
  float subj = smoothstep(0.08, 0.30, depth);
  if (subj > 0.01) {
    vec2 eps = vec2(0.005, 0.005 * 0.5625);
    float dL = texture2D(uDepth, clamp(uv - vec2(eps.x, 0.0), 0.002, 0.998)).r;
    float dR = texture2D(uDepth, clamp(uv + vec2(eps.x, 0.0), 0.002, 0.998)).r;
    float dU = texture2D(uDepth, clamp(uv - vec2(0.0, eps.y), 0.002, 0.998)).r;
    float dD = texture2D(uDepth, clamp(uv + vec2(0.0, eps.y), 0.002, 0.998)).r;
    vec3 N = normalize(vec3((dL - dR) * 3.2, (dU - dD) * 3.2, 0.40));

    vec3 L = normalize(vec3(uLightUv.x, uLightUv.y, 0.60) - vec3(uv.x, uv.y, depth * 0.40));
    vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
    float distL = length((uv - uLightUv) * vec2(0.5625, 1.0));
    float atten = exp(-distL * distL * 4.2);
    float ndl = max(dot(N, L), 0.0);
    float spec = pow(max(dot(N, H), 0.0), 18.0);
    vec3 tint = mix(vec3(0.98, 0.78, 0.86), vec3(1.0, 0.91, 0.72), 0.45);
    col += (vec3(1.0) - col) * (col * ndl * 0.14 + tint * spec * 0.12) * atten * subj;
  }

  col += (vec3(1.0) - col) * sceneLivingLights(uv, uSceneId, uTime);

  // Authentic water-surface specular reflection & subtle dark-trough / bright-crest shading
  if (uRippleOn > 0.5) {
    float slopeMag = length(wGrad);
    vec3 wNorm = normalize(vec3(-wGrad.x * 2.2, -wGrad.y * 2.2, 1.0));
    vec3 keyDir = normalize(vec3(-0.34, -0.54, 0.77));
    vec3 halfVec = normalize(keyDir + vec3(0.0, 0.0, 1.0));
    float glint = pow(max(dot(wNorm, halfVec), 0.0), 48.0) * smoothstep(0.015, 0.16, slopeMag);
    float caustic = clamp(dot(wGrad, vec2(-0.55, -0.83)) * 0.14 + wHeight * 0.04, -0.05, 0.08);
    col = clamp(col + caustic * (0.35 + col * 0.65), 0.0, 1.0);
    col += (vec3(1.0) - col) * vec3(0.88, 0.93, 1.0) * glint * 0.34;
  }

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
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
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
  if (!canvas || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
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
    uWater: gl.getUniformLocation(prog, "uWater"),
    uSceneId: gl.getUniformLocation(prog, "uSceneId"),
    uTime: gl.getUniformLocation(prog, "uTime"),
    uCam: gl.getUniformLocation(prog, "uCam"),
    uLightUv: gl.getUniformLocation(prog, "uLightUv"),
    uParallaxAmt: gl.getUniformLocation(prog, "uParallaxAmt"),
    uRippleOn: gl.getUniformLocation(prog, "uRippleOn"),
  };
  gl.uniform1i(U.uColor, 0);
  gl.uniform1i(U.uDepth, 1);
  gl.uniform1i(U.uWater, 2);

  const fallbackColor = createPlaceholderTexture(gl, 7, 12, 27);
  const fallbackDepth = createPlaceholderTexture(gl, 128, 128, 128);
  const texSet = scenes.map(() => ({ color: fallbackColor, depth: fallbackDepth }));

  const useSmallPlate = window.innerWidth < 860;
  scenes.forEach((sc, idx) => {
    const imgUrl = useSmallPlate && sc.imageSm ? sc.imageSm : sc.image;
    Promise.all([
      loadImage(imgUrl),
      sc.depth ? loadImage(sc.depth).catch(() => null) : Promise.resolve(null),
    ])
      .then(([colorImg, depthImg]) => {
        texSet[idx].color = createTexture(gl, colorImg);
        texSet[idx].depth = depthImg ? createTexture(gl, depthImg) : fallbackDepth;
        if (idx === 0) canvas.classList.add("is-ready");
      })
      .catch(() => {});
  });

  // 2D Shallow-Water Wave Equation Simulation Buffers (exact 9:16 aspect!)
  const SIM_W = 126;
  const SIM_H = 224;
  const SIM_N = SIM_W * SIM_H;
  let prevBuf = new Float32Array(SIM_N);
  let currBuf = new Float32Array(SIM_N);
  const waterPixels = new Uint8Array(SIM_N * 4);
  for (let i = 0; i < SIM_N; i++) {
    waterPixels[i * 4 + 0] = 128;
    waterPixels[i * 4 + 1] = 128;
    waterPixels[i * 4 + 2] = 128;
    waterPixels[i * 4 + 3] = 255;
  }

  const waterTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, waterTex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, SIM_W, SIM_H, 0, gl.RGBA, gl.UNSIGNED_BYTE, waterPixels);

  let waterEnergy = 0;

  function clearWater() {
    prevBuf.fill(0);
    currBuf.fill(0);
    waterEnergy = 0;
    for (let i = 0; i < SIM_N; i++) {
      waterPixels[i * 4 + 0] = 128;
      waterPixels[i * 4 + 1] = 128;
      waterPixels[i * 4 + 2] = 128;
      waterPixels[i * 4 + 3] = 255;
    }
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, waterTex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, SIM_W, SIM_H, gl.RGBA, gl.UNSIGNED_BYTE, waterPixels);
  }

  function dropImpulse(u, v, radiusCells, strength) {
    const cx = u * (SIM_W - 1);
    const cy = v * (SIM_H - 1);
    const r = Math.ceil(radiusCells);
    const minX = Math.max(2, Math.floor(cx - r));
    const maxX = Math.min(SIM_W - 3, Math.ceil(cx + r));
    const minY = Math.max(2, Math.floor(cy - r));
    const maxY = Math.min(SIM_H - 3, Math.ceil(cy + r));
    const invR = 1 / radiusCells;

    for (let y = minY; y <= maxY; y++) {
      const dy = (y - cy) * invR;
      const dy2 = dy * dy;
      const row = y * SIM_W;
      for (let x = minX; x <= maxX; x++) {
        const dx = (x - cx) * invR;
        const d2 = dx * dx + dy2;
        if (d2 < 1.0) {
          // Smooth C2 cosine bell depression (zero sharp edges!)
          const falloff = 0.5 + 0.5 * Math.cos(Math.sqrt(d2) * Math.PI);
          currBuf[row + x] = Math.max(-1.0, Math.min(1.0, currBuf[row + x] - strength * falloff));
        }
      }
    }
    waterEnergy = 1.0;
  }

  function stepWater() {
    if (!rippleEnabled || waterEnergy < 0.0005) return;
    let maxAbs = 0;
    const damping = 0.964;

    for (let y = 1; y < SIM_H - 1; y++) {
      const row = y * SIM_W;
      for (let x = 1; x < SIM_W - 1; x++) {
        const idx = row + x;
        const avg = (currBuf[idx - 1] + currBuf[idx + 1] + currBuf[idx - SIM_W] + currBuf[idx + SIM_W]) * 0.5;
        let next = (avg - prevBuf[idx]) * damping;
        if (next > 1.0) next = 1.0;
        else if (next < -1.0) next = -1.0;
        prevBuf[idx] = next;
        const a = next < 0 ? -next : next;
        if (a > maxAbs) maxAbs = a;
      }
    }

    // Swap buffers (prevBuf holds newest wave state -> becomes currBuf)
    const tmp = prevBuf;
    prevBuf = currBuf;
    currBuf = tmp;
    waterEnergy = maxAbs;

    if (waterEnergy < 0.0005) {
      clearWater();
      return;
    }

    // Encode smooth surface gradients (dx, dy) and height into RGBA texture
    for (let y = 1; y < SIM_H - 1; y++) {
      const row = y * SIM_W;
      for (let x = 1; x < SIM_W - 1; x++) {
        const idx = row + x;
        const gx = (currBuf[idx + 1] - currBuf[idx - 1]) * 1.15;
        const gy = (currBuf[idx + SIM_W] - currBuf[idx - SIM_W]) * 1.15;
        const h = currBuf[idx];
        const p = idx * 4;
        waterPixels[p + 0] = Math.max(0, Math.min(255, Math.round(128 + gx * 127)));
        waterPixels[p + 1] = Math.max(0, Math.min(255, Math.round(128 + gy * 127)));
        waterPixels[p + 2] = Math.max(0, Math.min(255, Math.round(128 + h * 127)));
      }
    }

    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, waterTex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, SIM_W, SIM_H, gl.RGBA, gl.UNSIGNED_BYTE, waterPixels);
  }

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
  let lastU = null;
  let lastV = null;

  function isStageVisible() {
    const rect = canvas.getBoundingClientRect();
    return rect.bottom > 0 && rect.top < window.innerHeight;
  }

  window.addEventListener(
    "pointermove",
    (e) => {
      if (paused || !isStageVisible()) {
        lastU = null;
        return;
      }
      const rect = canvas.getBoundingClientRect();
      if (e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom) {
        hasPointer = true;
        const ux = (e.clientX - rect.left) / Math.max(1, rect.width);
        const uy = (e.clientY - rect.top) / Math.max(1, rect.height);
        ptrTargetX = (ux - 0.5) * 2;
        ptrTargetY = (uy - 0.5) * 2;
        lightTargetX = ux;
        lightTargetY = uy;

        if (rippleEnabled) {
          if (lastU !== null) {
            const dist = Math.hypot(ux - lastU, uy - lastV);
            if (dist > 0.002 && dist < 0.35) {
              const steps = Math.max(1, Math.min(8, Math.ceil(dist / 0.014)));
              const amp = Math.min(0.24, 0.05 + dist * 2.0) / Math.sqrt(steps);
              for (let s = 1; s <= steps; s++) {
                const t = s / steps;
                dropImpulse(lastU + (ux - lastU) * t, lastV + (uy - lastV) * t, 4.2, amp);
              }
            }
          }
          lastU = ux;
          lastV = uy;
        }
      } else {
        lastU = null;
      }
    },
    { passive: true }
  );

  window.addEventListener(
    "pointerdown",
    (e) => {
      if (paused || !rippleEnabled || !isStageVisible()) return;
      const rect = canvas.getBoundingClientRect();
      if (e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom) {
        const ux = (e.clientX - rect.left) / Math.max(1, rect.width);
        const uy = (e.clientY - rect.top) / Math.max(1, rect.height);
        dropImpulse(ux, uy, 6.2, 0.38);
      }
    },
    { passive: true }
  );

  window.addEventListener("pointerleave", () => {
    lastU = null;
  });

  const startTime = performance.now() * 0.001;

  function render(nowMs) {
    requestAnimationFrame(render);
    if (document.hidden || paused || !isStageVisible()) return;

    const now = nowMs * 0.001;
    const elapsed = now - startTime;
    ptrX += (ptrTargetX - ptrX) * 0.08;
    ptrY += (ptrTargetY - ptrY) * 0.08;

    const idleLX = 0.5 + Math.sin(elapsed * 0.65) * 0.22;
    const idleLY = 0.36 + Math.cos(elapsed * 0.48) * 0.12;
    lightX += ((hasPointer ? lightTargetX : idleLX) - lightX) * 0.08;
    lightY += ((hasPointer ? lightTargetY : idleLY) - lightY) * 0.08;

    const isDesktop = window.innerWidth >= 860;
    const camX = Math.sin(elapsed * 0.5) * 0.22 + ptrX * (isDesktop ? 0.58 : 0.28);
    const camY = Math.cos(elapsed * 0.4) * 0.16 + ptrY * (isDesktop ? 0.42 : 0.20);

    stepWater();

    const set = texSet[activeScene] || texSet[0];
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, set.color);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, set.depth);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, waterTex);

    gl.uniform1f(U.uSceneId, activeScene);
    gl.uniform1f(U.uTime, elapsed);
    gl.uniform2f(U.uCam, camX, camY);
    gl.uniform2f(U.uLightUv, lightX, lightY);
    gl.uniform1f(U.uParallaxAmt, isDesktop ? 0.019 : 0.013);
    gl.uniform1f(U.uRippleOn, rippleEnabled ? 1.0 : 0.0);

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
      if (paused) clearWater();
    },
    setRippleEnabled(on) {
      rippleEnabled = Boolean(on);
      if (!rippleEnabled) clearWater();
    },
  };
}
