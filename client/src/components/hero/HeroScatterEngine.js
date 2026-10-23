/**
 * HeroScatterEngine.js
 * Clean, high-performance particle scatter and image reconstruction engine.
 *
 * - Renders the actual hero artwork as an interactive particle field.
 * - Hardware-accelerated WebGL primary renderer with Canvas 2D fallback.
 * - High-density particles (~8,000 - 12,000) for sharp detail.
 * - Air-scatter impulse with natural variation and velocity drag.
 * - Center diffusion to eliminate any hollow cursor dead zones or rings.
 * - Smooth critically damped spring return: no liquid/jelly wobbling.
 * - Guaranteed settling: no particles stuck in background.
 * - Preserves authentic colors, proportions, and genuine transparency.
 */

export const defaultHeroConfig = {
  interactionRadius: 60,      // CSS px: tight, precise brush radius
  scatterStrength: 3.4,       // peak impulse force
  cursorVelocityFactor: 0.16, // transfer of cursor momentum to particles
  returnSpeed: 0.046,         // spring pull back to home
  baseDrag: 0.895,            // air resistance (0.88 - 0.92)
  particleStep: 2.6,          // sampling step in px (high density)
  alphaThreshold: 25,         // ignore pixels with alpha <= threshold
  respectReducedMotion: true,
};

export function createHeroScatter(canvas, imageSource, userConfig = {}) {
  const config = { ...defaultHeroConfig, ...userConfig };
  let isDestroyed = false;
  let rafId = null;

  // Reduced motion check
  if (
    config.respectReducedMotion &&
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  ) {
    renderStaticFallback(canvas, imageSource);
    return () => {};
  }

  // Dimension & state tracking
  let cssWidth = 0;
  let cssHeight = 0;
  let dpr = 1;
  let renderWidth = 0;
  let renderHeight = 0;
  let fitOffsetX = 0;
  let fitOffsetY = 0;
  let fitWidth = 0;
  let fitHeight = 0;

  // Particle data arrays
  let particleCount = 0;
  let normX = null;        // [0..1]
  let normY = null;        // [0..1]
  let posX = null;         // current render px
  let posY = null;         // current render px
  let homeX = null;        // home render px
  let homeY = null;        // home render px
  let velX = null;         // velocity x
  let velY = null;         // velocity y
  let mass = null;         // per-particle mass
  let drag = null;         // per-particle air drag
  let seedAngle = null;    // randomized angle for center diffusion
  let angleJitter = null;  // directional spread
  let speedMult = null;    // impulse variance
  let pSize = null;        // particle size in render px
  let pColors = null;      // RGBA color bytes [r, g, b, a] for 2D fallback
  let pUv = null;          // [u, v] for WebGL texture sampling
  let activeFlags = null;  // Uint8Array: 1 if displaced, 0 if home
  let activeIndices = null;// Uint32Array list of displaced particles
  let activeCount = 0;

  // Pre-allocated GL buffers to prevent per-frame garbage collection
  let glPosData = null;
  let glAlphaData = null;

  // Cursor state
  const cursor = {
    x: -9999,
    y: -9999,
    vx: 0,
    vy: 0,
    lastX: -9999,
    lastY: -9999,
    active: false,
  };

  // Rendering context
  let gl = null;
  let glProgram = null;
  let glTexture = null;
  let glPositionBuffer = null;
  let glUvBuffer = null;
  let glSizeBuffer = null;
  let glAlphaBuffer = null;
  let glQuadBuffer = null;
  let uResolutionLoc = null;
  let uIsQuadLoc = null;
  let uUvSpanLoc = null;
  let ctx2d = null;
  let isUsingWebGL = false;

  // Image data cache
  let imgElement = null;
  let imgNaturalW = 0;
  let imgNaturalH = 0;

  if (!canvas || typeof canvas.getContext !== 'function') {
    return () => {};
  }

  // ─────────────────────────────────────────────────────────────
  // 1. Initialize Context (WebGL preferred, 2D fallback)
  // ─────────────────────────────────────────────────────────────
  try {
    gl = canvas.getContext('webgl', {
      alpha: true,
      antialias: false,
      premultipliedAlpha: false,
      depth: false,
      stencil: false,
    });
    if (gl) {
      isUsingWebGL = initWebGL();
    }
  } catch {
    isUsingWebGL = false;
  }

  if (!isUsingWebGL) {
    try {
      ctx2d = canvas.getContext('2d');
    } catch {
      ctx2d = null;
    }
  }

  function initWebGL() {
    const vsSource = `
      attribute vec2 a_position;
      attribute vec2 a_uv;
      attribute float a_size;
      attribute float a_alpha;
      uniform vec2 u_resolution;
      uniform float u_is_quad;
      varying vec2 v_uv;
      varying float v_alpha;
      varying float v_is_quad;

      void main() {
        vec2 zeroToOne = a_position / u_resolution;
        vec2 clipSpace = (zeroToOne * 2.0 - 1.0) * vec2(1.0, -1.0);
        gl_Position = vec4(clipSpace, 0.0, 1.0);
        gl_PointSize = a_size;
        v_uv = a_uv;
        v_alpha = a_alpha;
        v_is_quad = u_is_quad;
      }
    `;

    const fsSource = `
      precision mediump float;
      uniform sampler2D u_texture;
      uniform vec2 u_uvSpan;
      varying vec2 v_uv;
      varying float v_alpha;
      varying float v_is_quad;

      void main() {
        if (v_is_quad > 0.5) {
          gl_FragColor = texture2D(u_texture, v_uv);
        } else {
          vec2 delta = gl_PointCoord - vec2(0.5, 0.5);
          vec2 uv = v_uv + delta * u_uvSpan;
          vec4 color = texture2D(u_texture, uv);
          if (color.a < 0.03) discard;
          gl_FragColor = vec4(color.rgb, color.a * v_alpha);
        }
      }
    `;

    const createShader = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        gl.deleteShader(s);
        return null;
      }
      return s;
    };

    const vs = createShader(gl.VERTEX_SHADER, vsSource);
    const fs = createShader(gl.FRAGMENT_SHADER, fsSource);
    if (!vs || !fs) return false;

    glProgram = gl.createProgram();
    gl.attachShader(glProgram, vs);
    gl.attachShader(glProgram, fs);
    gl.linkProgram(glProgram);
    if (!gl.getProgramParameter(glProgram, gl.LINK_STATUS)) return false;

    gl.useProgram(glProgram);

    uResolutionLoc = gl.getUniformLocation(glProgram, 'u_resolution');
    uIsQuadLoc = gl.getUniformLocation(glProgram, 'u_is_quad');
    uUvSpanLoc = gl.getUniformLocation(glProgram, 'u_uvSpan');

    // Buffers
    glPositionBuffer = gl.createBuffer();
    glUvBuffer = gl.createBuffer();
    glSizeBuffer = gl.createBuffer();
    glAlphaBuffer = gl.createBuffer();
    glQuadBuffer = gl.createBuffer();

    // Blending for authentic genuine transparency
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    return true;
  }

  // ─────────────────────────────────────────────────────────────
  // 2. Load and Sample Image
  // ─────────────────────────────────────────────────────────────
  function loadImage(src, callback) {
    if (src instanceof HTMLImageElement && src.complete && src.naturalWidth) {
      onLoaded(src);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => onLoaded(img);
    img.onerror = () => {
      renderStaticFallback(canvas, src);
    };
    img.src = typeof src === 'string' ? src : src.src;

    function onLoaded(loadedImg) {
      if (isDestroyed) return;
      imgElement = loadedImg;
      imgNaturalW = loadedImg.naturalWidth;
      imgNaturalH = loadedImg.naturalHeight;
      sampleImage(loadedImg);
      if (isUsingWebGL) {
        initTexture(loadedImg);
      }
      handleResize();
      wake();
      callback?.();
    }
  }

  function initTexture(img) {
    if (!gl) return;
    glTexture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, glTexture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    // Enable high-fidelity anisotropic filtering if supported by hardware
    const ext =
      gl.getExtension('EXT_texture_filter_anisotropic') ||
      gl.getExtension('MOZ_EXT_texture_filter_anisotropic') ||
      gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic');
    if (ext) {
      const maxAniso = gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT) || 4;
      gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, maxAniso);
    }
  }

  function sampleImage(img) {
    // Ultra-sharp sampling at native resolution up to 1024px
    const sampleW = Math.min(1024, imgNaturalW || 1024);
    const sampleH = Math.round((sampleW * (imgNaturalH || 576)) / (imgNaturalW || 1024));

    const offscreen = document.createElement('canvas');
    offscreen.width = sampleW;
    offscreen.height = sampleH;
    const offCtx = offscreen.getContext('2d', { willReadFrequently: true });
    offCtx.imageSmoothingEnabled = true;
    offCtx.imageSmoothingQuality = 'high';
    offCtx.drawImage(img, 0, 0, sampleW, sampleH);

    const imgData = offCtx.getImageData(0, 0, sampleW, sampleH);
    const pixels = imgData.data;

    const rawNormX = [];
    const rawNormY = [];
    const rawColors = [];
    const rawUv = [];

    const step = 2;
    for (let sy = 0; sy < sampleH; sy += step) {
      for (let sx = 0; sx < sampleW; sx += step) {
        const idx = (sy * sampleW + sx) * 4;
        const a = pixels[idx + 3];
        if (a <= config.alphaThreshold) continue;

        const r = pixels[idx];
        const g = pixels[idx + 1];
        const b = pixels[idx + 2];

        rawNormX.push(sx / sampleW);
        rawNormY.push(sy / sampleH);
        rawUv.push(sx / sampleW, sy / sampleH);
        rawColors.push(r, g, b, a);
      }
    }

    particleCount = rawNormX.length;
    normX = new Float32Array(rawNormX);
    normY = new Float32Array(rawNormY);
    posX = new Float32Array(particleCount);
    posY = new Float32Array(particleCount);
    homeX = new Float32Array(particleCount);
    homeY = new Float32Array(particleCount);
    velX = new Float32Array(particleCount);
    velY = new Float32Array(particleCount);
    mass = new Float32Array(particleCount);
    drag = new Float32Array(particleCount);
    seedAngle = new Float32Array(particleCount);
    angleJitter = new Float32Array(particleCount);
    speedMult = new Float32Array(particleCount);
    pSize = new Float32Array(particleCount);
    pColors = new Uint8Array(rawColors);
    pUv = new Float32Array(rawUv);
    activeFlags = new Uint8Array(particleCount);
    activeIndices = new Uint32Array(particleCount);
    activeCount = 0;

    // Pre-allocated typed arrays for WebGL
    glPosData = new Float32Array(particleCount * 2);
    glAlphaData = new Float32Array(particleCount);
    for (let i = 0; i < particleCount; i++) {
      glAlphaData[i] = 1.0;
    }

    // Initialize individual physics attributes
    for (let i = 0; i < particleCount; i++) {
      mass[i] = 0.85 + Math.random() * 0.35;
      drag[i] = config.baseDrag + (Math.random() - 0.5) * 0.035;
      seedAngle[i] = Math.random() * Math.PI * 2;
      angleJitter[i] = (Math.random() - 0.5) * 1.35;
      speedMult[i] = 0.75 + Math.random() * 0.55;
    }

    // Upload static UV buffer
    if (isUsingWebGL && gl) {
      gl.bindBuffer(gl.ARRAY_BUFFER, glUvBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, pUv, gl.STATIC_DRAW);

      gl.bindBuffer(gl.ARRAY_BUFFER, glAlphaBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, glAlphaData, gl.STATIC_DRAW);
    }
  }

  // ─────────────────────────────────────────────────────────────
  // 3. Resize & Viewport Alignment
  // ─────────────────────────────────────────────────────────────
  function handleResize() {
    if (!canvas || !imgElement) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    cssWidth = rect.width;
    cssHeight = rect.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);

    renderWidth = Math.round(cssWidth * dpr);
    renderHeight = Math.round(cssHeight * dpr);

    if (canvas.width !== renderWidth || canvas.height !== renderHeight) {
      canvas.width = renderWidth;
      canvas.height = renderHeight;
    }

    if (isUsingWebGL && gl) {
      gl.viewport(0, 0, renderWidth, renderHeight);
    }

    // Calculate aspect-ratio dimensions based on fitMode
    const imgAspect = imgNaturalW / imgNaturalH;
    const boxAspect = renderWidth / renderHeight;
    const fitMode = config.fitMode || 'cover';

    if (fitMode === 'cover') {
      if (boxAspect > imgAspect) {
        fitWidth = renderWidth;
        fitHeight = fitWidth / imgAspect;
        fitOffsetX = 0;
        fitOffsetY = (renderHeight - fitHeight) / 2;
      } else {
        fitHeight = renderHeight;
        fitWidth = fitHeight * imgAspect;
        fitOffsetX = (renderWidth - fitWidth) / 2;
        fitOffsetY = 0;
      }
    } else if (fitMode === 'fill-width') {
      const overscanX = 4 * dpr;
      fitWidth = renderWidth + overscanX * 2;
      fitHeight = fitWidth / imgAspect;
      fitOffsetX = -overscanX;
      fitOffsetY = (renderHeight - fitHeight) / 2;
    } else {
      // contain
      if (boxAspect > imgAspect) {
        fitHeight = renderHeight;
        fitWidth = fitHeight * imgAspect;
        fitOffsetX = (renderWidth - fitWidth) / 2;
        fitOffsetY = 0;
      } else {
        fitWidth = renderWidth;
        fitHeight = fitWidth / imgAspect;
        fitOffsetX = 0;
        fitOffsetY = (renderHeight - fitHeight) / 2;
      }
    }

    // Apply configurable vertical shift (e.g. -0.08 shifts upward for breathing room above text)
    if (config.verticalShift) {
      fitOffsetY += config.verticalShift * renderHeight;
    }

    // Fine, sharp particle size scaled with high-resolution sampling
    const baseParticleSize = Math.max(1.8, (fitWidth / 1024) * 2.1) * dpr;

    for (let i = 0; i < particleCount; i++) {
      const hx = fitOffsetX + normX[i] * fitWidth;
      const hy = fitOffsetY + normY[i] * fitHeight;
      homeX[i] = hx;
      homeY[i] = hy;
      pSize[i] = baseParticleSize;

      if (!activeFlags[i]) {
        posX[i] = hx;
        posY[i] = hy;
        velX[i] = 0;
        velY[i] = 0;
        glPosData[i * 2] = hx;
        glPosData[i * 2 + 1] = hy;
      }
    }

    // Update WebGL resting quad geometry [x, y, u, v] in pixel coords
    if (isUsingWebGL && gl) {
      const x0 = fitOffsetX;
      const y0 = fitOffsetY;
      const x1 = fitOffsetX + fitWidth;
      const y1 = fitOffsetY + fitHeight;

      const quadVertices = new Float32Array([
        x0, y0, 0, 0,
        x1, y0, 1, 0,
        x0, y1, 0, 1,
        x0, y1, 0, 1,
        x1, y0, 1, 0,
        x1, y1, 1, 1,
      ]);

      gl.bindBuffer(gl.ARRAY_BUFFER, glQuadBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, quadVertices, gl.STATIC_DRAW);

      gl.bindBuffer(gl.ARRAY_BUFFER, glSizeBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, pSize, gl.DYNAMIC_DRAW);
    }

    wake();
  }

  // ─────────────────────────────────────────────────────────────
  // 4. Pointer Interaction & Precision Physics
  // ─────────────────────────────────────────────────────────────
  function updatePointer(clientX, clientY) {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const px = (clientX - rect.left) * dpr;
    const py = (clientY - rect.top) * dpr;

    const inside =
      clientX >= rect.left &&
      clientX <= rect.right &&
      clientY >= rect.top &&
      clientY <= rect.bottom;

    if (inside) {
      cursor.active = true;
      if (cursor.lastX !== -9999) {
        cursor.vx = (px - cursor.x) * 0.45 + cursor.vx * 0.55;
        cursor.vy = (py - cursor.y) * 0.45 + cursor.vy * 0.55;
      } else {
        cursor.vx = 0;
        cursor.vy = 0;
      }
      cursor.x = px;
      cursor.y = py;
      cursor.lastX = px;
      cursor.lastY = py;
      wake();
    } else {
      onPointerLeave();
    }
  }

  function onPointerMove(e) {
    updatePointer(e.clientX, e.clientY);
  }

  function onPointerDown(e) {
    updatePointer(e.clientX, e.clientY);
  }

  function onPointerLeave() {
    cursor.active = false;
    cursor.x = -9999;
    cursor.y = -9999;
    cursor.lastX = -9999;
    cursor.lastY = -9999;
    cursor.vx = 0;
    cursor.vy = 0;
  }

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerdown', onPointerDown, { passive: true });
  window.addEventListener('pointerup', onPointerLeave, { passive: true });
  window.addEventListener('pointercancel', onPointerLeave, { passive: true });
  window.addEventListener('blur', onPointerLeave);

  const resizeObserver = new ResizeObserver(() => {
    handleResize();
  });
  resizeObserver.observe(canvas);

  // ─────────────────────────────────────────────────────────────
  // 5. Physics Simulation Loop
  // ─────────────────────────────────────────────────────────────
  function wake() {
    if (!rafId && !isDestroyed) {
      rafId = requestAnimationFrame(tick);
    }
  }

  function tick() {
    rafId = null;
    if (isDestroyed || renderWidth === 0 || particleCount === 0) return;

    const interactionRadiusPx = config.interactionRadius * dpr;
    const radiusSq = interactionRadiusPx * interactionRadiusPx;
    const scatterForce = config.scatterStrength * dpr;
    const returnForce = config.returnSpeed;

    // Step A: Cursor interaction
    if (cursor.active && cursor.x !== -9999) {
      const cx = cursor.x;
      const cy = cursor.y;
      const cvx = cursor.vx * config.cursorVelocityFactor;
      const cvy = cursor.vy * config.cursorVelocityFactor;

      for (let i = 0; i < particleCount; i++) {
        let dx = posX[i] - cx;
        let dy = posY[i] - cy;
        let distSq = dx * dx + dy * dy;

        if (distSq < radiusSq) {
          let dist = Math.sqrt(distSq);

          // Zero division safe, safe handling at cursor center
          if (dist < 0.001) {
            const angle = seedAngle[i];
            dx = Math.cos(angle);
            dy = Math.sin(angle);
            dist = 1;
          }

          // Smooth falloff
          const t = 1 - dist / interactionRadiusPx;

          // CENTER DIFFUSION:
          // Eliminate hollow center completely. Particles near the center
          // diffuse across all angles rather than purely radial outward.
          const centerDiffusion = Math.max(0, 1 - dist / (24 * dpr));
          const baseAngle = Math.atan2(dy, dx);
          const angle =
            baseAngle * (1 - centerDiffusion * 0.8) +
            seedAngle[i] * (centerDiffusion * 0.8) +
            angleJitter[i] * (1 - centerDiffusion * 0.5);

          const impulse = (t * t * scatterForce + 0.45) * (speedMult[i] / mass[i]);

          velX[i] += Math.cos(angle) * impulse + cvx * t;
          velY[i] += Math.sin(angle) * impulse + cvy * t;

          if (!activeFlags[i]) {
            activeFlags[i] = 1;
            activeIndices[activeCount++] = i;
          }
        }
      }
    }

    cursor.vx *= 0.85;
    cursor.vy *= 0.85;

    // Step B: Update displaced particles with air damping and return spring
    let nextActiveCount = 0;

    for (let a = 0; a < activeCount; a++) {
      const i = activeIndices[a];

      const hdx = homeX[i] - posX[i];
      const hdy = homeY[i] - posY[i];

      velX[i] += hdx * returnForce;
      velY[i] += hdy * returnForce;

      const pDrag = drag[i];
      velX[i] *= pDrag;
      velY[i] *= pDrag;

      posX[i] += velX[i];
      posY[i] += velY[i];

      const distToHomeSq = hdx * hdx + hdy * hdy;
      const speedSq = velX[i] * velX[i] + velY[i] * velY[i];

      if (distToHomeSq < 0.08 && speedSq < 0.004) {
        posX[i] = homeX[i];
        posY[i] = homeY[i];
        velX[i] = 0;
        velY[i] = 0;
        activeFlags[i] = 0;
      } else {
        activeIndices[nextActiveCount++] = i;
      }
    }

    activeCount = nextActiveCount;

    // Step C: Render Frame
    renderFrame();

    // Loop continues until every single particle has settled home
    if (activeCount > 0 || cursor.active) {
      rafId = requestAnimationFrame(tick);
    }
  }

  // ─────────────────────────────────────────────────────────────
  // 6. Rendering (WebGL / 2D Canvas)
  // ─────────────────────────────────────────────────────────────
  function renderFrame() {
    if (isUsingWebGL && gl) {
      renderWebGL();
    } else if (ctx2d) {
      render2D();
    }
  }

  function renderWebGL() {
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    // If completely idle and all particles are at home, render the native crisp quad
    if (activeCount === 0 && !cursor.active) {
      gl.useProgram(glProgram);
      gl.uniform2f(uResolutionLoc, renderWidth, renderHeight);
      gl.uniform1f(uIsQuadLoc, 1.0);

      gl.bindBuffer(gl.ARRAY_BUFFER, glQuadBuffer);
      const posLoc = gl.getAttribLocation(glProgram, 'a_position');
      const uvLoc = gl.getAttribLocation(glProgram, 'a_uv');

      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 16, 0);

      gl.enableVertexAttribArray(uvLoc);
      gl.vertexAttribPointer(uvLoc, 2, gl.FLOAT, false, 16, 8);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, glTexture);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
      return;
    }

    // Active particle scattering
    gl.useProgram(glProgram);
    gl.uniform2f(uResolutionLoc, renderWidth, renderHeight);
    gl.uniform1f(uIsQuadLoc, 0.0);

    const baseParticleSize = pSize[0] || 4.0;
    gl.uniform2f(uUvSpanLoc, baseParticleSize / fitWidth, baseParticleSize / fitHeight);

    // Copy current particle positions into preallocated buffer
    for (let i = 0; i < particleCount; i++) {
      glPosData[i * 2] = posX[i];
      glPosData[i * 2 + 1] = posY[i];
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, glPositionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, glPosData, gl.DYNAMIC_DRAW);

    const posLoc = gl.getAttribLocation(glProgram, 'a_position');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, glSizeBuffer);
    const sizeLoc = gl.getAttribLocation(glProgram, 'a_size');
    gl.enableVertexAttribArray(sizeLoc);
    gl.vertexAttribPointer(sizeLoc, 1, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, glUvBuffer);
    const uvLoc = gl.getAttribLocation(glProgram, 'a_uv');
    gl.enableVertexAttribArray(uvLoc);
    gl.vertexAttribPointer(uvLoc, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, glAlphaBuffer);
    const alphaLoc = gl.getAttribLocation(glProgram, 'a_alpha');
    gl.enableVertexAttribArray(alphaLoc);
    gl.vertexAttribPointer(alphaLoc, 1, gl.FLOAT, false, 0, 0);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, glTexture);

    gl.drawArrays(gl.POINTS, 0, particleCount);
  }

  function render2D() {
    ctx2d.clearRect(0, 0, renderWidth, renderHeight);
    ctx2d.imageSmoothingEnabled = true;
    ctx2d.imageSmoothingQuality = 'high';

    // If completely idle, draw the crisp native image
    if (activeCount === 0 && !cursor.active && imgElement) {
      ctx2d.drawImage(imgElement, fitOffsetX, fitOffsetY, fitWidth, fitHeight);
      return;
    }

    // Active particle rendering in 2D
    for (let i = 0; i < particleCount; i++) {
      const cIdx = i * 4;
      const r = pColors[cIdx];
      const g = pColors[cIdx + 1];
      const b = pColors[cIdx + 2];
      const a = pColors[cIdx + 3] / 255;
      const size = pSize[i];

      ctx2d.fillStyle = `rgba(${r},${g},${b},${a})`;
      ctx2d.fillRect(posX[i] - size / 2, posY[i] - size / 2, size, size);
    }
  }

  function renderStaticFallback(cnv, src) {
    const ctx = cnv.getContext('2d');
    if (!ctx) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const rect = cnv.getBoundingClientRect();
      const w = (cnv.width = Math.round(rect.width * (window.devicePixelRatio || 1)));
      const h = (cnv.height = Math.round(rect.height * (window.devicePixelRatio || 1)));
      const imgAspect = img.naturalWidth / img.naturalHeight;
      const boxAspect = w / h;
      let dw, dh, ox, oy;
      if (boxAspect > imgAspect) {
        dh = h;
        dw = dh * imgAspect;
        ox = (w - dw) / 2;
        oy = 0;
      } else {
        dw = w;
        dh = dw / imgAspect;
        ox = 0;
        oy = (h - dh) / 2;
      }
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(img, ox, oy, dw, dh);
    };
    img.src = typeof src === 'string' ? src : src.src;
  }

  loadImage(imageSource);

  return function destroy() {
    isDestroyed = true;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }

    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointerup', onPointerLeave);
    window.removeEventListener('pointercancel', onPointerLeave);
    window.removeEventListener('blur', onPointerLeave);

    resizeObserver.disconnect();

    if (gl) {
      if (glTexture) gl.deleteTexture(glTexture);
      if (glPositionBuffer) gl.deleteBuffer(glPositionBuffer);
      if (glUvBuffer) gl.deleteBuffer(glUvBuffer);
      if (glSizeBuffer) gl.deleteBuffer(glSizeBuffer);
      if (glAlphaBuffer) gl.deleteBuffer(glAlphaBuffer);
      if (glQuadBuffer) gl.deleteBuffer(glQuadBuffer);
      if (glProgram) gl.deleteProgram(glProgram);
    }
  };
}
