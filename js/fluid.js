/**
 * Lightweight Real-Time WebGL Navier-Stokes Fluid Simulation
 * Inspired by PavelDoGreat/WebGL-Fluid-Simulation, tuned for dark obsidian editorial aesthetics:
 * muted smoked-ivory, warm ash-amber, and deep slate ink swirls at 60fps on mobile & desktop.
 */

export function createFluidCanvas(canvas) {
  const gl =
    canvas.getContext("webgl2", { alpha: true, antialias: false, depth: false, stencil: false }) ||
    canvas.getContext("webgl", { alpha: true, antialias: false, depth: false, stencil: false });

  if (!gl) {
    return { splatAt() {}, burst() {}, destroy() {} };
  }

  const isWebGL2 = typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext;
  let halfFloatTexType = gl.UNSIGNED_BYTE;
  let formatRGBA = { internalFormat: gl.RGBA, format: gl.RGBA };
  let formatRG = { internalFormat: gl.RGBA, format: gl.RGBA };
  let formatR = { internalFormat: gl.RGBA, format: gl.RGBA };
  let supportLinear = false;

  if (isWebGL2) {
    gl.getExtension("EXT_color_buffer_float");
    supportLinear = !!gl.getExtension("OES_texture_float_linear");
    halfFloatTexType = gl.HALF_FLOAT;
    formatRGBA = getSupportedFormat(gl, gl.RGBA16F, gl.RGBA, halfFloatTexType) || formatRGBA;
    formatRG = getSupportedFormat(gl, gl.RG16F, gl.RG, halfFloatTexType) || formatRGBA;
    formatR = getSupportedFormat(gl, gl.R16F, gl.RED, halfFloatTexType) || formatRGBA;
  } else {
    const halfFloat = gl.getExtension("OES_texture_half_float");
    supportLinear = !!gl.getExtension("OES_texture_half_float_linear");
    if (halfFloat) halfFloatTexType = halfFloat.HALF_FLOAT_OES;
  }

  function getSupportedFormat(glCtx, internalFormat, format, type) {
    const tex = glCtx.createTexture();
    glCtx.bindTexture(glCtx.TEXTURE_2D, tex);
    glCtx.texParameteri(glCtx.TEXTURE_2D, glCtx.TEXTURE_MIN_FILTER, glCtx.NEAREST);
    glCtx.texParameteri(glCtx.TEXTURE_2D, glCtx.TEXTURE_MAG_FILTER, glCtx.NEAREST);
    glCtx.texParameteri(glCtx.TEXTURE_2D, glCtx.TEXTURE_WRAP_S, glCtx.CLAMP_TO_EDGE);
    glCtx.texParameteri(glCtx.TEXTURE_2D, glCtx.TEXTURE_WRAP_T, glCtx.CLAMP_TO_EDGE);
    glCtx.texImage2D(glCtx.TEXTURE_2D, 0, internalFormat, 4, 4, 0, format, type, null);
    const fbo = glCtx.createFramebuffer();
    glCtx.bindFramebuffer(glCtx.FRAMEBUFFER, fbo);
    glCtx.framebufferTexture2D(glCtx.FRAMEBUFFER, glCtx.COLOR_ATTACHMENT0, glCtx.TEXTURE_2D, tex, 0);
    const status = glCtx.checkFramebufferStatus(glCtx.FRAMEBUFFER);
    glCtx.deleteTexture(tex);
    glCtx.deleteFramebuffer(fbo);
    glCtx.bindFramebuffer(glCtx.FRAMEBUFFER, null);
    return status === glCtx.FRAMEBUFFER_COMPLETE ? { internalFormat, format } : null;
  }

  const SIM_RES = 128;
  const DYE_RES = 512;
  const DENSITY_DISSIPATION = 0.975;
  const VELOCITY_DISSIPATION = 0.985;
  const PRESSURE_ITERATIONS = 16;
  const CURL_STRENGTH = 24;
  const SPLAT_RADIUS = 0.0022;

  const baseVertex = `
    precision highp float;
    attribute vec2 aPosition;
    varying vec2 vUv;
    varying vec2 vL;
    varying vec2 vR;
    varying vec2 vT;
    varying vec2 vB;
    uniform vec2 texelSize;
    void main () {
      vUv = aPosition * 0.5 + 0.5;
      vL = vUv - vec2(texelSize.x, 0.0);
      vR = vUv + vec2(texelSize.x, 0.0);
      vT = vUv + vec2(0.0, texelSize.y);
      vB = vUv - vec2(0.0, texelSize.y);
      gl_Position = vec4(aPosition, 0.0, 1.0);
    }
  `;

  const splatShader = compileProgram(
    baseVertex,
    `
    precision highp float;
    varying vec2 vUv;
    uniform sampler2D uTarget;
    uniform float aspectRatio;
    uniform vec3 color;
    uniform vec2 point;
    uniform float radius;
    void main () {
      vec2 p = vUv - point.xy;
      p.x *= aspectRatio;
      vec3 splat = exp(-dot(p, p) / radius) * color;
      vec3 base = texture2D(uTarget, vUv).xyz;
      gl_FragColor = vec4(base + splat, 1.0);
    }
  `
  );

  const advectionShader = compileProgram(
    baseVertex,
    `
    precision highp float;
    varying vec2 vUv;
    uniform sampler2D uVelocity;
    uniform sampler2D uSource;
    uniform vec2 texelSize;
    uniform float dt;
    uniform float dissipation;
    void main () {
      vec2 coord = vUv - dt * texture2D(uVelocity, vUv).xy * texelSize;
      gl_FragColor = dissipation * texture2D(uSource, coord);
      gl_FragColor.a = 1.0;
    }
  `
  );

  const divergenceShader = compileProgram(
    baseVertex,
    `
    precision mediump float;
    varying vec2 vUv;
    varying vec2 vL;
    varying vec2 vR;
    varying vec2 vT;
    varying vec2 vB;
    uniform sampler2D uVelocity;
    void main () {
      float L = texture2D(uVelocity, vL).x;
      float R = texture2D(uVelocity, vR).x;
      float T = texture2D(uVelocity, vT).y;
      float B = texture2D(uVelocity, vB).y;
      vec2 C = texture2D(uVelocity, vUv).xy;
      if (vL.x < 0.0) { L = -C.x; }
      if (vR.x > 1.0) { R = -C.x; }
      if (vT.y > 1.0) { T = -C.y; }
      if (vB.y < 0.0) { B = -C.y; }
      float div = 0.5 * (R - L + T - B);
      gl_FragColor = vec4(div, 0.0, 0.0, 1.0);
    }
  `
  );

  const curlShader = compileProgram(
    baseVertex,
    `
    precision mediump float;
    varying vec2 vUv;
    varying vec2 vL;
    varying vec2 vR;
    varying vec2 vT;
    varying vec2 vB;
    uniform sampler2D uVelocity;
    void main () {
      float L = texture2D(uVelocity, vL).y;
      float R = texture2D(uVelocity, vR).y;
      float T = texture2D(uVelocity, vT).x;
      float B = texture2D(uVelocity, vB).x;
      float vorticity = R - L - T + B;
      gl_FragColor = vec4(0.5 * vorticity, 0.0, 0.0, 1.0);
    }
  `
  );

  const vorticityShader = compileProgram(
    baseVertex,
    `
    precision highp float;
    varying vec2 vUv;
    varying vec2 vL;
    varying vec2 vR;
    varying vec2 vT;
    varying vec2 vB;
    uniform sampler2D uVelocity;
    uniform sampler2D uCurl;
    uniform float curl;
    uniform float dt;
    void main () {
      float L = texture2D(uCurl, vL).x;
      float R = texture2D(uCurl, vR).x;
      float T = texture2D(uCurl, vT).x;
      float B = texture2D(uCurl, vB).x;
      float C = texture2D(uCurl, vUv).x;
      vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
      force /= length(force) + 0.0001;
      force *= curl * C;
      force.y *= -1.0;
      vec2 vel = texture2D(uVelocity, vUv).xy;
      gl_FragColor = vec4(vel + force * dt, 0.0, 1.0);
    }
  `
  );

  const pressureShader = compileProgram(
    baseVertex,
    `
    precision mediump float;
    varying vec2 vUv;
    varying vec2 vL;
    varying vec2 vR;
    varying vec2 vT;
    varying vec2 vB;
    uniform sampler2D uPressure;
    uniform sampler2D uDivergence;
    void main () {
      float L = texture2D(uPressure, vL).x;
      float R = texture2D(uPressure, vR).x;
      float T = texture2D(uPressure, vT).x;
      float B = texture2D(uPressure, vB).x;
      float divergence = texture2D(uDivergence, vUv).x;
      float pressure = (L + R + B + T - divergence) * 0.25;
      gl_FragColor = vec4(pressure, 0.0, 0.0, 1.0);
    }
  `
  );

  const gradientSubtractShader = compileProgram(
    baseVertex,
    `
    precision mediump float;
    varying vec2 vUv;
    varying vec2 vL;
    varying vec2 vR;
    varying vec2 vT;
    varying vec2 vB;
    uniform sampler2D uPressure;
    uniform sampler2D uVelocity;
    void main () {
      float L = texture2D(uPressure, vL).x;
      float R = texture2D(uPressure, vR).x;
      float T = texture2D(uPressure, vT).x;
      float B = texture2D(uPressure, vB).x;
      vec2 velocity = texture2D(uVelocity, vUv).xy;
      velocity.xy -= vec2(R - L, T - B);
      gl_FragColor = vec4(velocity, 0.0, 1.0);
    }
  `
  );

  const displayShader = compileProgram(
    baseVertex,
    `
    precision highp float;
    varying vec2 vUv;
    uniform sampler2D uTexture;
    void main () {
      vec3 c = texture2D(uTexture, vUv).rgb;
      // Filmic soft-clamp so fluid stays rich moody ink and never washes out typography
      vec3 tone = (1.0 - exp(-c * 0.85)) * 0.56;
      vec3 base = vec3(0.043, 0.043, 0.047);
      gl_FragColor = vec4(base + tone, 1.0);
    }
  `
  );

  function compileShader(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  }

  function compileProgram(vsSrc, fsSrc) {
    const program = gl.createProgram();
    gl.attachShader(program, compileShader(gl.VERTEX_SHADER, vsSrc));
    gl.attachShader(program, compileShader(gl.FRAGMENT_SHADER, fsSrc));
    gl.linkProgram(program);
    const uniforms = {};
    const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < count; i++) {
      const name = gl.getActiveUniform(program, i).name;
      uniforms[name] = gl.getUniformLocation(program, name);
    }
    return { program, uniforms };
  }

  // Fullscreen quad
  const quadBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, -1, 1, 1, 1, 1, -1]), gl.STATIC_DRAW);
  const idxBuf = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([0, 1, 2, 0, 2, 3]), gl.STATIC_DRAW);

  function blit(target) {
    if (target == null) {
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    } else {
      gl.viewport(0, 0, target.width, target.height);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
    }
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(0);
    gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
  }

  function createFBO(w, h, internalFormat, format, type, param) {
    gl.activeTexture(gl.TEXTURE0);
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, param);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, param);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, w, h, 0, format, type, null);
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    gl.viewport(0, 0, w, h);
    gl.clear(gl.COLOR_BUFFER_BIT);
    return {
      texture,
      fbo,
      width: w,
      height: h,
      attach(id) {
        gl.activeTexture(gl.TEXTURE0 + id);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        return id;
      },
    };
  }

  function createDoubleFBO(w, h, internalFormat, format, type, param) {
    let fbo1 = createFBO(w, h, internalFormat, format, type, param);
    let fbo2 = createFBO(w, h, internalFormat, format, type, param);
    return {
      width: w,
      height: h,
      texelSizeX: 1 / w,
      texelSizeY: 1 / h,
      get read() {
        return fbo1;
      },
      get write() {
        return fbo2;
      },
      swap() {
        const tmp = fbo1;
        fbo1 = fbo2;
        fbo2 = tmp;
      },
    };
  }

  const filtering = supportLinear ? gl.LINEAR : gl.NEAREST;
  let dye, velocity, divergence, curl, pressure;

  function initFramebuffers() {
    const aspect = canvas.width / Math.max(canvas.height, 1);
    const simW = aspect > 1 ? Math.round(SIM_RES * aspect) : SIM_RES;
    const simH = aspect > 1 ? SIM_RES : Math.round(SIM_RES / Math.max(aspect, 0.35));
    const dyeW = aspect > 1 ? Math.round(DYE_RES * aspect) : DYE_RES;
    const dyeH = aspect > 1 ? DYE_RES : Math.round(DYE_RES / Math.max(aspect, 0.35));

    dye = createDoubleFBO(dyeW, dyeH, formatRGBA.internalFormat, formatRGBA.format, halfFloatTexType, filtering);
    velocity = createDoubleFBO(simW, simH, formatRG.internalFormat, formatRG.format, halfFloatTexType, filtering);
    divergence = createFBO(simW, simH, formatR.internalFormat, formatR.format, halfFloatTexType, gl.NEAREST);
    curl = createFBO(simW, simH, formatR.internalFormat, formatR.format, halfFloatTexType, gl.NEAREST);
    pressure = createDoubleFBO(simW, simH, formatR.internalFormat, formatR.format, halfFloatTexType, gl.NEAREST);
  }

  // Restrained gallery ink palette (smoked bone, muted ochre-amber, deep slate-blue, subtle rust)
  const PALETTE = [
    [0.34, 0.30, 0.25],
    [0.38, 0.26, 0.17],
    [0.20, 0.24, 0.32],
    [0.30, 0.22, 0.24],
  ];
  let paletteIdx = 0;

  function nextColor(intensity = 1) {
    const c = PALETTE[paletteIdx % PALETTE.length];
    paletteIdx++;
    return [c[0] * intensity, c[1] * intensity, c[2] * intensity];
  }

  function splat(x, y, dx, dy, color) {
    gl.useProgram(splatShader.program);
    gl.uniform1i(splatShader.uniforms.uTarget, velocity.read.attach(0));
    gl.uniform1f(splatShader.uniforms.aspectRatio, canvas.width / Math.max(canvas.height, 1));
    gl.uniform2f(splatShader.uniforms.point, x, y);
    gl.uniform3f(splatShader.uniforms.color, dx, dy, 0.0);
    gl.uniform1f(splatShader.uniforms.radius, SPLAT_RADIUS);
    blit(velocity.write);
    velocity.swap();

    gl.uniform1i(splatShader.uniforms.uTarget, dye.read.attach(0));
    gl.uniform3f(splatShader.uniforms.color, color[0], color[1], color[2]);
    blit(dye.write);
    dye.swap();
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(Math.round(rect.width * dpr), 2);
    const h = Math.max(Math.round(rect.height * dpr), 2);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      initFramebuffers();
    }
  }

  let lastX = 0;
  let lastY = 0;
  let pointerActive = false;

  function handlePointer(clientX, clientY, isDown) {
    const rect = canvas.getBoundingClientRect();
    const x = (clientX - rect.left) / rect.width;
    const y = 1.0 - (clientY - rect.top) / rect.height;
    if (x < 0 || x > 1 || y < 0 || y > 1) return;
    if (isDown || !pointerActive) {
      lastX = x;
      lastY = y;
      pointerActive = true;
      splat(x, y, (Math.random() - 0.5) * 140, (Math.random() - 0.5) * 140, nextColor(1.05));
      return;
    }
    const dx = (x - lastX) * 4800;
    const dy = (y - lastY) * 4800;
    lastX = x;
    lastY = y;
    if (Math.abs(dx) + Math.abs(dy) > 0.5) {
      splat(x, y, dx, dy, nextColor(0.85));
    }
  }

  const onMove = (e) => handlePointer(e.clientX, e.clientY, false);
  const onDown = (e) => handlePointer(e.clientX, e.clientY, true);
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerdown", onDown, { passive: true });
  window.addEventListener("resize", resize);

  resize();

  // Gentle organic opening ink drift so frame 1 is immediately alive & poetic
  setTimeout(() => {
    splat(0.35, 0.58, 160, 120, nextColor(1.1));
    splat(0.68, 0.44, -150, 90, nextColor(1.0));
  }, 120);

  let rafId = null;
  let lastTime = performance.now();
  let autoSeedTimer = 0;

  function step(now) {
    rafId = requestAnimationFrame(step);
    if (document.hidden) return;
    const dt = Math.min((now - lastTime) / 1000, 0.0166);
    lastTime = now;

    // Subtle slow breathing ink currents every ~4.5s
    autoSeedTimer += dt;
    if (autoSeedTimer > 4.5) {
      autoSeedTimer = 0;
      const sx = 0.22 + Math.random() * 0.56;
      const sy = 0.25 + Math.random() * 0.5;
      const angle = Math.random() * Math.PI * 2;
      splat(sx, sy, Math.cos(angle) * 110, Math.sin(angle) * 110, nextColor(0.75));
    }

    // Curl
    gl.useProgram(curlShader.program);
    gl.uniform2f(curlShader.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
    gl.uniform1i(curlShader.uniforms.uVelocity, velocity.read.attach(0));
    blit(curl);

    // Vorticity
    gl.useProgram(vorticityShader.program);
    gl.uniform2f(vorticityShader.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
    gl.uniform1i(vorticityShader.uniforms.uVelocity, velocity.read.attach(0));
    gl.uniform1i(vorticityShader.uniforms.uCurl, curl.attach(1));
    gl.uniform1f(vorticityShader.uniforms.curl, CURL_STRENGTH);
    gl.uniform1f(vorticityShader.uniforms.dt, dt);
    blit(velocity.write);
    velocity.swap();

    // Divergence
    gl.useProgram(divergenceShader.program);
    gl.uniform2f(divergenceShader.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
    gl.uniform1i(divergenceShader.uniforms.uVelocity, velocity.read.attach(0));
    blit(divergence);

    // Pressure solve
    gl.useProgram(pressureShader.program);
    gl.uniform2f(pressureShader.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
    gl.uniform1i(pressureShader.uniforms.uDivergence, divergence.attach(0));
    for (let i = 0; i < PRESSURE_ITERATIONS; i++) {
      gl.uniform1i(pressureShader.uniforms.uPressure, pressure.read.attach(1));
      blit(pressure.write);
      pressure.swap();
    }

    // Gradient subtract
    gl.useProgram(gradientSubtractShader.program);
    gl.uniform2f(gradientSubtractShader.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
    gl.uniform1i(gradientSubtractShader.uniforms.uPressure, pressure.read.attach(0));
    gl.uniform1i(gradientSubtractShader.uniforms.uVelocity, velocity.read.attach(1));
    blit(velocity.write);
    velocity.swap();

    // Advect velocity
    gl.useProgram(advectionShader.program);
    gl.uniform2f(advectionShader.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
    gl.uniform1i(advectionShader.uniforms.uVelocity, velocity.read.attach(0));
    gl.uniform1i(advectionShader.uniforms.uSource, velocity.read.attach(0));
    gl.uniform1f(advectionShader.uniforms.dt, dt);
    gl.uniform1f(advectionShader.uniforms.dissipation, VELOCITY_DISSIPATION);
    blit(velocity.write);
    velocity.swap();

    // Advect dye
    gl.uniform1i(advectionShader.uniforms.uVelocity, velocity.read.attach(0));
    gl.uniform1i(advectionShader.uniforms.uSource, dye.read.attach(1));
    gl.uniform1f(advectionShader.uniforms.dissipation, DENSITY_DISSIPATION);
    blit(dye.write);
    dye.swap();

    // Display
    gl.useProgram(displayShader.program);
    gl.uniform1i(displayShader.uniforms.uTexture, dye.read.attach(0));
    blit(null);
  }

  rafId = requestAnimationFrame(step);

  return {
    burst(count = 4) {
      for (let i = 0; i < count; i++) {
        const x = 0.25 + Math.random() * 0.5;
        const y = 0.3 + Math.random() * 0.42;
        const a = Math.random() * Math.PI * 2;
        splat(x, y, Math.cos(a) * 260, Math.sin(a) * 260, nextColor(1.2));
      }
    },
    destroy() {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("resize", resize);
    },
  };
}
