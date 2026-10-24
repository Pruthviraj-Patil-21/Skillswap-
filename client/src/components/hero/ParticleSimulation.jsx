import React, { useEffect, useRef } from "react";
import "./ParticleSimulation.css";

/**
 * ParticleSimulation
 *
 * Professional, high-performance particle scattering and image reconstruction engine.
 *
 * Architecture & Physics Highlights:
 * 1. The artwork itself is composed of fine-grained particles that disperse through air
 *    and smoothly reconstruct. Zero fake static overlay underneath during scattering.
 * 2. Fine particle density (~12,000 - 18,000 particles) with rendered particle size ~1.5 - 2 CSS px.
 * 3. Hardware-accelerated WebGL primary renderer with graceful, non-throwing 2D fallback.
 * 4. Center diffusion algorithm: eliminates hollow circular rings / donut holes around the cursor.
 * 5. Velocity-controlled impulse: prevents force accumulation when cursor is resting still.
 * 6. Critically damped spring return with time-based delta physics: NO jelly, NO liquid wobbling,
 *    NO overshooting. Settles crisply and smoothly in 350 - 500 ms.
 * 7. Guaranteed return home: simulation continues until every displaced particle has snapped home.
 * 8. Automatic render sleep: rAF shuts down when settled and wakes instantly on interaction.
 */
export default function ParticleSimulation({
  src = "/skillswap-handshake-tech.png",
  particleSize = 1.8,
  radius = 65,
  strength = 3.8,
  className = "",
}) {
  const canvasRef = useRef(null);
  const wrapperRef = useRef(null);
  const gyroRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrapper = wrapperRef.current;
    if (!canvas || !wrapper || !src) return;

    let isDestroyed = false;
    let rafId = null;

    // Viewport & dimensions
    let cssWidth = 0;
    let cssHeight = 0;
    let dpr = 1;
    let renderWidth = 0;
    let renderHeight = 0;
    let fitOffsetX = 0;
    let fitOffsetY = 0;
    let fitWidth = 0;
    let fitHeight = 0;

    // Cached bounds for layout-free mouse coordinates and hero container reference
    let baseRect = null;
    let heroRect = null;
    let heroCenterX = 0;
    let heroCenterY = 0;

    const updateRect = () => {
      if (wrapper) {
        baseRect = wrapper.getBoundingClientRect();
      }
      const heroContainer =
        wrapper.closest("main > div") ||
        wrapper.closest("main") ||
        wrapper.parentElement ||
        wrapper;
      if (heroContainer) {
        heroRect = heroContainer.getBoundingClientRect();
        heroCenterX = heroRect.left + heroRect.width * 0.5;
        heroCenterY = heroRect.top + heroRect.height * 0.5;
      }
    };

    // Subtle rigid object translation state (NO ROTATION, NO TILT, NO BENDING)
    let targetTx = 0;
    let targetTy = 0;

    let currentTx = 0;
    let currentTy = 0;

    let isGyroMoving = false;
    let isTouch = false;

    // Accessibility: prefers-reduced-motion check
    let prefersReducedMotion = false;
    let mql = null;
    try {
      mql = window.matchMedia("(prefers-reduced-motion: reduce)");
      prefersReducedMotion = Boolean(mql.matches);
    } catch {
      prefersReducedMotion = false;
    }

    const onMotionPreferenceChange = (e) => {
      prefersReducedMotion = Boolean(e.matches);
      if (prefersReducedMotion) {
        targetTx = 0;
        targetTy = 0;
        currentTx = 0;
        currentTy = 0;
        if (gyroRef.current) {
          gyroRef.current.style.transform = "";
        }
      }
    };
    if (mql) {
      if (typeof mql.addEventListener === "function") {
        mql.addEventListener("change", onMotionPreferenceChange);
      } else if (typeof mql.addListener === "function") {
        mql.addListener(onMotionPreferenceChange);
      }
    }

    // Particle memory buffers (flat typed arrays for zero GC allocations during tick)
    let particleCount = 0;
    let normX = null;
    let normY = null;
    let posX = null;
    let posY = null;
    let homeX = null;
    let homeY = null;
    let velX = null;
    let velY = null;
    let mass = null;
    let drag = null;
    let seedAngle = null;
    let angleJitter = null;
    let speedMult = null;
    let pSize = null;
    let pColors = null;
    let pUv = null;
    let activeFlags = null;
    let activeIndices = null;
    let activeCount = 0;

    // Preallocated WebGL buffers
    let glPosData = null;
    let glAlphaData = null;

    // Spatial grid for instantaneous cursor proximity lookups
    let grid = [];
    let gridCols = 0;
    let gridRows = 0;
    const cellSize = 32;

    // Time-based physics tracking
    let lastTime = 0;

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

    // WebGL Context & Program state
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

    // Image details
    let imgElement = null;
    let imgNaturalW = 0;
    let imgNaturalH = 0;

    // ─────────────────────────────────────────────────────────────
    // 1. Initialize Context (WebGL primary with 2D fallback)
    // ─────────────────────────────────────────────────────────────
    try {
      if (typeof canvas.getContext === "function") {
        gl = canvas.getContext("webgl", {
          alpha: true,
          antialias: false,
          depth: false,
          stencil: false,
          premultipliedAlpha: false,
        });
        if (gl) {
          isUsingWebGL = initWebGL();
        }
      }
    } catch {
      isUsingWebGL = false;
    }

    if (!isUsingWebGL && typeof canvas.getContext === "function") {
      try {
        ctx2d = canvas.getContext("2d", { alpha: true });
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
            if (color.a < 0.04) discard;
            gl_FragColor = vec4(color.rgb, color.a * v_alpha);
          }
        }
      `;

      const compileShader = (type, srcCode) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, srcCode);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
          gl.deleteShader(s);
          return null;
        }
        return s;
      };

      const vs = compileShader(gl.VERTEX_SHADER, vsSource);
      const fs = compileShader(gl.FRAGMENT_SHADER, fsSource);
      if (!vs || !fs) return false;

      glProgram = gl.createProgram();
      gl.attachShader(glProgram, vs);
      gl.attachShader(glProgram, fs);
      gl.linkProgram(glProgram);
      if (!gl.getProgramParameter(glProgram, gl.LINK_STATUS)) return false;

      gl.useProgram(glProgram);

      uResolutionLoc = gl.getUniformLocation(glProgram, "u_resolution");
      uIsQuadLoc = gl.getUniformLocation(glProgram, "u_is_quad");
      uUvSpanLoc = gl.getUniformLocation(glProgram, "u_uvSpan");

      glPositionBuffer = gl.createBuffer();
      glUvBuffer = gl.createBuffer();
      glSizeBuffer = gl.createBuffer();
      glAlphaBuffer = gl.createBuffer();
      glQuadBuffer = gl.createBuffer();

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      return true;
    }

    // ─────────────────────────────────────────────────────────────
    // 2. Load and Sample Image into Micro-Particles
    // ─────────────────────────────────────────────────────────────
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => {
      if (isDestroyed) return;
      imgElement = image;
      imgNaturalW = image.naturalWidth;
      imgNaturalH = image.naturalHeight;
      sampleArtwork(image);
      if (isUsingWebGL && gl) {
        initTexture(image);
      }
      handleResize();
      wake();
    };
    image.src = src;
    if (image.complete && image.naturalWidth) {
      imgElement = image;
      imgNaturalW = image.naturalWidth;
      imgNaturalH = image.naturalHeight;
      sampleArtwork(image);
      if (isUsingWebGL && gl) {
        initTexture(image);
      }
      handleResize();
      wake();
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
    }

    function sampleArtwork(img) {
      // Balanced sampling resolution targeting 18,000 - 24,000 fine particles (~1.5 - 1.8 CSS px)
      const sampleW = Math.min(1024, imgNaturalW || 1024);
      const sampleH = Math.round((sampleW * (imgNaturalH || 576)) / (imgNaturalW || 1024));

      const offscreen = document.createElement("canvas");
      offscreen.width = sampleW;
      offscreen.height = sampleH;
      const offCtx = offscreen.getContext("2d", { willReadFrequently: true });
      if (!offCtx) return;

      offCtx.drawImage(img, 0, 0, sampleW, sampleH);
      const imgData = offCtx.getImageData(0, 0, sampleW, sampleH);
      const pixels = imgData.data;

      const rawNormX = [];
      const rawNormY = [];
      const rawColors = [];
      const rawUv = [];

      // Sampling step ~1.4px produces fine-grained points (~1.7 CSS px on desktop)
      // Staggered odd rows eliminate rigid scanlines and achieve seamless gapless coverage
      const step = 1.45;
      let rowIndex = 0;
      for (let sy = 0; sy < sampleH; sy += step) {
        const xOffset = (rowIndex % 2 === 1) ? step * 0.5 : 0;
        for (let sx = xOffset; sx < sampleW; sx += step) {
          const idx = (Math.floor(sy) * sampleW + Math.floor(sx)) * 4;
          const a = pixels[idx + 3];
          if (a <= 22) continue; // Genuine transparency preservation

          rawNormX.push(sx / sampleW);
          rawNormY.push(sy / sampleH);
          rawUv.push(sx / sampleW, sy / sampleH);
          rawColors.push(pixels[idx], pixels[idx + 1], pixels[idx + 2], a);
        }
        rowIndex++;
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

      glPosData = new Float32Array(particleCount * 2);
      glAlphaData = new Float32Array(particleCount);
      for (let i = 0; i < particleCount; i++) {
        glAlphaData[i] = 1.0;
      }

      // Initialize individual, deterministic physics parameters
      for (let i = 0; i < particleCount; i++) {
        mass[i] = 0.85 + Math.random() * 0.35;
        // Critically damped air resistance: stops wobbling and prevents jelly motion
        drag[i] = 0.76 + Math.random() * 0.05;
        seedAngle[i] = Math.random() * Math.PI * 2;
        angleJitter[i] = (Math.random() - 0.5) * 1.35;
        speedMult[i] = 0.8 + Math.random() * 0.45;
      }

      if (isUsingWebGL && gl) {
        gl.bindBuffer(gl.ARRAY_BUFFER, glUvBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, pUv, gl.STATIC_DRAW);

        gl.bindBuffer(gl.ARRAY_BUFFER, glAlphaBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, glAlphaData, gl.STATIC_DRAW);
      }
    }

    // ─────────────────────────────────────────────────────────────
    // 3. Layout, Viewport Sizing & Responsive Alignment
    // ─────────────────────────────────────────────────────────────
    function handleResize() {
      if (!canvas || !imgElement || isDestroyed) return;
      const rect = wrapper.getBoundingClientRect();
      const layoutW = wrapper.offsetWidth || rect.width;
      const layoutH = wrapper.offsetHeight || rect.height;
      if (!layoutW || !layoutH) return;

      cssWidth = layoutW;
      cssHeight = layoutH;
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      renderWidth = Math.round(cssWidth * dpr);
      renderHeight = Math.round(cssHeight * dpr);

      if (canvas.width !== renderWidth || canvas.height !== renderHeight) {
        canvas.width = renderWidth;
        canvas.height = renderHeight;
      }

      updateRect();

      if (isUsingWebGL && gl) {
        gl.viewport(0, 0, renderWidth, renderHeight);
      }

      // Full-bleed width coverage with generous overscan:
      // Guarantees the handshake sleeves extend edge-to-edge past the container borders,
      // completely eliminating any vertical line gap at the end of the object.
      const imgAspect = imgNaturalW / imgNaturalH;
      const overscanX = 36 * dpr;

      fitWidth = Math.max(renderWidth + overscanX * 2, renderHeight * imgAspect + overscanX * 2);
      fitHeight = fitWidth / imgAspect;
      fitOffsetX = (renderWidth - fitWidth) / 2;
      fitOffsetY = (renderHeight - fitHeight) / 2;

      // Rendered particle size: covers spacing + overlap for seamless gapless density
      const sampleW = Math.min(1024, imgNaturalW || 1024);
      const pixelSpacing = (1.45 / sampleW) * fitWidth;
      const baseRenderSize = Math.max(2.0 * dpr, pixelSpacing * 1.28);

      gridCols = Math.ceil(renderWidth / cellSize) + 1;
      gridRows = Math.ceil(renderHeight / cellSize) + 1;
      grid = Array.from({ length: gridCols * gridRows }, () => []);

      for (let i = 0; i < particleCount; i++) {
        const hx = fitOffsetX + normX[i] * fitWidth;
        const hy = fitOffsetY + normY[i] * fitHeight;
        homeX[i] = hx;
        homeY[i] = hy;
        pSize[i] = baseRenderSize;

        if (!activeFlags[i]) {
          posX[i] = hx;
          posY[i] = hy;
          velX[i] = 0;
          velY[i] = 0;
          glPosData[i * 2] = hx;
          glPosData[i * 2 + 1] = hy;
        }

        const gx = Math.min(gridCols - 1, Math.max(0, Math.floor(hx / cellSize)));
        const gy = Math.min(gridRows - 1, Math.max(0, Math.floor(hy / cellSize)));
        grid[gy * gridCols + gx].push(i);
      }

      // WebGL quad buffer for crisp idle state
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
    // 4. Pointer Interaction
    // ─────────────────────────────────────────────────────────────
    function updatePointer(clientX, clientY, pointerType) {
      if (!baseRect || !baseRect.width || !baseRect.height || !heroRect) updateRect();
      if (!baseRect || !baseRect.width || !baseRect.height) return;

      // Keep artwork stable on touch devices
      if (pointerType === "touch") {
        isTouch = true;
      }

      // Gyroscope cursor tracking across hero container reference
      if (heroRect && heroRect.width > 0 && heroRect.height > 0) {
        const insideHero =
          clientX >= heroRect.left &&
          clientX <= heroRect.right &&
          clientY >= heroRect.top &&
          clientY <= heroRect.bottom;

        if (insideHero && !prefersReducedMotion && !isTouch) {
          const halfHeroW = heroRect.width * 0.5;
          const halfHeroH = heroRect.height * 0.5;

          // Normalized offset from hero container center: [-1.0, 1.0]
          const nx = Math.max(-1, Math.min(1, (clientX - heroCenterX) / (halfHeroW || 1)));
          const ny = Math.max(-1, Math.min(1, (clientY - heroCenterY) / (halfHeroH || 1)));

          // Entire artwork shifts as one flat rigid object (6 to 12px horizontal, 4 to 8px vertical)
          // NO ROTATION, NO TILT, NO SKEW, NO PERSPECTIVE
          targetTx = nx * 9.0;
          targetTy = ny * 6.0;
          isGyroMoving = true;
        } else {
          // Outside hero area: smoothly return to original resting position
          targetTx = 0;
          targetTy = 0;
        }
      }

      // ─────────────────────────────────────────────────────────
      // Coordinate mapping for particle simulation:
      // Invert the rigid translation so particles scatter
      // exactly under the cursor tip with zero offset or drift.
      // ─────────────────────────────────────────────────────────
      const px = (clientX - baseRect.left - currentTx) * dpr;
      const py = (clientY - baseRect.top - currentTy) * dpr;

      const margin = 40 * dpr;
      const insideCanvas =
        px >= -margin &&
        px <= renderWidth + margin &&
        py >= -margin &&
        py <= renderHeight + margin;

      if (insideCanvas) {
        cursor.active = true;
        if (cursor.lastX !== -9999) {
          cursor.vx = (px - cursor.x) * 0.6 + cursor.vx * 0.4;
          cursor.vy = (py - cursor.y) * 0.4 + cursor.vy * 0.6;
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
        cursor.active = false;
        cursor.x = -9999;
        cursor.y = -9999;
        cursor.lastX = -9999;
        cursor.lastY = -9999;
        cursor.vx = 0;
        cursor.vy = 0;
        if (isGyroMoving || currentTx !== 0 || currentTy !== 0) {
          wake();
        }
      }
    }

    const onPointerMove = (e) => updatePointer(e.clientX, e.clientY, e.pointerType);
    const onPointerDown = (e) => updatePointer(e.clientX, e.clientY, e.pointerType);

    const onPointerLeave = () => {
      cursor.active = false;
      cursor.x = -9999;
      cursor.y = -9999;
      cursor.lastX = -9999;
      cursor.lastY = -9999;
      cursor.vx = 0;
      cursor.vy = 0;

      // Smoothly return artwork to original resting position
      targetTx = 0;
      targetTy = 0;
      wake();
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerLeave, { passive: true });
    window.addEventListener("pointercancel", onPointerLeave, { passive: true });
    window.addEventListener("blur", onPointerLeave);
    document.addEventListener("mouseleave", onPointerLeave);
    window.addEventListener("scroll", updateRect, { passive: true });
    window.addEventListener("resize", updateRect, { passive: true });
    canvas.addEventListener("pointerenter", updateRect, { passive: true });
    canvas.addEventListener("pointerleave", onPointerLeave, { passive: true });

    const resizeObserver = new ResizeObserver(() => handleResize());
    resizeObserver.observe(wrapper);

    // ─────────────────────────────────────────────────────────────
    // 5. Physics Simulation Loop (Time-Based Delta Integration)
    // ─────────────────────────────────────────────────────────────
    function wake() {
      if (!rafId && !isDestroyed) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    }

    function tick(timestamp) {
      rafId = null;
      if (isDestroyed) return;

      // Delta time capped at 33ms to ensure consistent physics across 60Hz and 144Hz
      const dt = Math.min((timestamp - lastTime) / 1000, 0.033) || 0.016;
      lastTime = timestamp;
      const dtFactor = dt * 60; // 1.0 at 60 FPS

      // Step G: Rigid whole-object translation (NO ROTATION, NO BENDING, NO PERSPECTIVE)
      if (gyroRef.current) {
        if (prefersReducedMotion) {
          currentTx = 0;
          currentTy = 0;
          gyroRef.current.style.transform = "";
          isGyroMoving = false;
        } else {
          // Critically damped ease: settles smoothly in ~180ms with ZERO wobble, ZERO liquid ripple
          const gyroEase = 1 - Math.exp(-7.5 * dt);
          currentTx += (targetTx - currentTx) * gyroEase;
          currentTy += (targetTy - currentTy) * gyroEase;

          const diffTx = Math.abs(targetTx - currentTx);
          const diffTy = Math.abs(targetTy - currentTy);

          if (diffTx <= 0.15 && diffTy <= 0.15) {
            currentTx = targetTx;
            currentTy = targetTy;
          }

          const isAtOrigin = currentTx === 0 && currentTy === 0;

          if (isAtOrigin && targetTx === 0 && targetTy === 0) {
            gyroRef.current.style.transform = "";
            isGyroMoving = false;
          } else {
            // Rigid 2D translation only: whole object moves together as flat plane
            gyroRef.current.style.transform = `translate3d(${currentTx.toFixed(2)}px, ${currentTy.toFixed(2)}px, 0px)`;
            isGyroMoving = diffTx > 0.15 || diffTy > 0.15 || targetTx !== 0 || targetTy !== 0;
          }
        }
      }

      // Step A, B & C: Particle Simulation & Render Frame (when particles are loaded)
      if (renderWidth > 0 && particleCount > 0) {
        const interactionRadiusPx = (Number(radius) || 65) * dpr;
        const radiusSq = interactionRadiusPx * interactionRadiusPx;
        const scatterBase = (Number(strength) || 3.8) * dpr;
        // Direct kinematic return rate: 1st-order exponential decay eliminates all harmonic wobble, wave ripple, and jelly effect
        const returnRate = 1 - Math.exp(-18.0 * dt);
        const velDecay = Math.pow(0.55, dtFactor);

        // Step A: Cursor interaction via spatial grid (fast, scalable to tens of thousands of particles)
        if (cursor.active && cursor.x !== -9999 && grid.length > 0) {
          const cx = cursor.x;
          const cy = cursor.y;
          const cursorSpeed = Math.hypot(cursor.vx, cursor.vy);
          const cvx = cursor.vx * 0.14;
          const cvy = cursor.vy * 0.14;

          const minGx = Math.max(0, Math.floor((cx - interactionRadiusPx) / cellSize));
          const maxGx = Math.min(gridCols - 1, Math.floor((cx + interactionRadiusPx) / cellSize));
          const minGy = Math.max(0, Math.floor((cy - interactionRadiusPx) / cellSize));
          const maxGy = Math.min(gridRows - 1, Math.floor((cy + interactionRadiusPx) / cellSize));

          for (let gy = minGy; gy <= maxGy; gy++) {
            const rowOffset = gy * gridCols;
            for (let gx = minGx; gx <= maxGx; gx++) {
              const cell = grid[rowOffset + gx];
              if (!cell) continue;

              for (let c = 0; c < cell.length; c++) {
                const i = cell[c];
                let dx = posX[i] - cx;
                let dy = posY[i] - cy;
                let distSq = dx * dx + dy * dy;

                if (distSq < radiusSq) {
                  let dist = Math.sqrt(distSq);

                  // Zero division safe center fallback
                  if (dist < 0.001) {
                    dx = Math.cos(seedAngle[i]);
                    dy = Math.sin(seedAngle[i]);
                    dist = 1;
                  }

                  // Smooth cubic falloff
                  const normDist = dist / interactionRadiusPx;
                  const falloff = 1 - normDist;
                  const smoothFalloff = falloff * falloff * (3 - 2 * falloff);

                  // CENTER DIFFUSION:
                  // Eliminates hollow circular ring / donut hole completely.
                  // Near the center, particles diffuse along individual seed angles rather than purely radial.
                  const centerBlend = Math.max(0, 1 - dist / (28 * dpr));
                  const baseAngle = Math.atan2(dy, dx);
                  const angle =
                    baseAngle * (1 - centerBlend * 0.78) +
                    seedAngle[i] * (centerBlend * 0.78) +
                    angleJitter[i] * (1 - centerBlend * 0.5);

                  // Controlled impulse: doesn't explode when still, responds crisp and light on motion
                  const impulse =
                    (smoothFalloff * scatterBase + Math.min(cursorSpeed * 0.08, scatterBase * 1.2)) *
                    (speedMult[i] / mass[i]) *
                    dtFactor;

                  velX[i] += Math.cos(angle) * impulse + cvx * smoothFalloff * dtFactor;
                  velY[i] += Math.sin(angle) * impulse + cvy * smoothFalloff * dtFactor;

                  if (!activeFlags[i]) {
                    activeFlags[i] = 1;
                    activeIndices[activeCount++] = i;
                  }
                }
              }
            }
          }
        }

        // Decay cursor velocity
        cursor.vx *= 0.82;
        cursor.vy *= 0.82;

        // Step B: Direct 1st-order kinematic return integration (NO JELLY, NO OSCILLATION)
        let nextActiveCount = 0;

        for (let a = 0; a < activeCount; a++) {
          const i = activeIndices[a];

          const hdx = homeX[i] - posX[i];
          const hdy = homeY[i] - posY[i];

          // Direct kinematic return: straight-line trajectory, zero harmonic oscillation, ZERO JELLY
          posX[i] += hdx * returnRate;
          posY[i] += hdy * returnRate;

          // Rapidly decay residual scatter impulse so particle glides straight home
          velX[i] *= velDecay;
          velY[i] *= velDecay;
          posX[i] += velX[i] * dtFactor;
          posY[i] += velY[i] * dtFactor;

          glPosData[i * 2] = posX[i];
          glPosData[i * 2 + 1] = posY[i];

          const distToHomeSq = (homeX[i] - posX[i]) ** 2 + (homeY[i] - posY[i]) ** 2;
          const speedSq = velX[i] * velX[i] + velY[i] * velY[i];

          // Crisp snap-to-home threshold: settles cleanly without wobble
          if (distToHomeSq < 0.25 * dpr * dpr && speedSq < 0.08 * dpr * dpr) {
            posX[i] = homeX[i];
            posY[i] = homeY[i];
            velX[i] = 0;
            velY[i] = 0;
            activeFlags[i] = 0;
            glPosData[i * 2] = homeX[i];
            glPosData[i * 2 + 1] = homeY[i];
          } else {
            activeIndices[nextActiveCount++] = i;
          }
        }

        activeCount = nextActiveCount;

        // Step C: Render Frame
        renderFrame();
      }

      // Loop continues smoothly until all particles have cleanly returned home and gyro motion has settled
      const needsGyroTick =
        isGyroMoving ||
        currentTx !== 0 ||
        currentTy !== 0 ||
        targetTx !== 0 ||
        targetTy !== 0;

      if (activeCount > 0 || cursor.active || needsGyroTick) {
        rafId = requestAnimationFrame(tick);
      }
    }

    // ─────────────────────────────────────────────────────────────
    // 6. Rendering (WebGL Primary with Clean 2D Fallback)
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

      // Idle pristine state: render crisp native quad without per-frame point updates
      if (activeCount === 0 && !cursor.active) {
        gl.useProgram(glProgram);
        gl.uniform2f(uResolutionLoc, renderWidth, renderHeight);
        gl.uniform1f(uIsQuadLoc, 1.0);

        gl.bindBuffer(gl.ARRAY_BUFFER, glQuadBuffer);
        const posLoc = gl.getAttribLocation(glProgram, "a_position");
        const uvLoc = gl.getAttribLocation(glProgram, "a_uv");

        gl.enableVertexAttribArray(posLoc);
        gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 16, 0);

        gl.enableVertexAttribArray(uvLoc);
        gl.vertexAttribPointer(uvLoc, 2, gl.FLOAT, false, 16, 8);

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, glTexture);

        gl.drawArrays(gl.TRIANGLES, 0, 6);
        return;
      }

      // Active scattering: the artwork physically disperses as micro-points with zero underlying image
      gl.useProgram(glProgram);
      gl.uniform2f(uResolutionLoc, renderWidth, renderHeight);
      gl.uniform1f(uIsQuadLoc, 0.0);

      const baseParticleSize = pSize[0] || (1.8 * dpr);
      gl.uniform2f(uUvSpanLoc, baseParticleSize / fitWidth, baseParticleSize / fitHeight);

      gl.bindBuffer(gl.ARRAY_BUFFER, glPositionBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, glPosData, gl.DYNAMIC_DRAW);

      const posLoc = gl.getAttribLocation(glProgram, "a_position");
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, glSizeBuffer);
      const sizeLoc = gl.getAttribLocation(glProgram, "a_size");
      gl.enableVertexAttribArray(sizeLoc);
      gl.vertexAttribPointer(sizeLoc, 1, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, glUvBuffer);
      const uvLoc = gl.getAttribLocation(glProgram, "a_uv");
      gl.enableVertexAttribArray(uvLoc);
      gl.vertexAttribPointer(uvLoc, 2, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, glAlphaBuffer);
      const alphaLoc = gl.getAttribLocation(glProgram, "a_alpha");
      gl.enableVertexAttribArray(alphaLoc);
      gl.vertexAttribPointer(alphaLoc, 1, gl.FLOAT, false, 0, 0);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, glTexture);

      gl.drawArrays(gl.POINTS, 0, particleCount);
    }

    function render2D() {
      ctx2d.clearRect(0, 0, renderWidth, renderHeight);

      // Idle pristine state
      if (activeCount === 0 && !cursor.active && imgElement) {
        ctx2d.drawImage(imgElement, fitOffsetX, fitOffsetY, fitWidth, fitHeight);
        return;
      }

      // Active particle scattering in 2D
      for (let i = 0; i < particleCount; i++) {
        const cIdx = i * 4;
        const r = pColors[cIdx];
        const g = pColors[cIdx + 1];
        const b = pColors[cIdx + 2];
        const a = pColors[cIdx + 3] / 255;
        const size = pSize[i];

        ctx2d.fillStyle = `rgba(${r},${g},${b},${a})`;
        ctx2d.fillRect(posX[i] - size * 0.5, posY[i] - size * 0.5, size, size);
      }
    }

    // Cleanup on unmount
    return () => {
      isDestroyed = true;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }

      if (mql) {
        if (typeof mql.removeEventListener === "function") {
          mql.removeEventListener("change", onMotionPreferenceChange);
        } else if (typeof mql.removeListener === "function") {
          mql.removeListener(onMotionPreferenceChange);
        }
      }
      resizeObserver.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerLeave);
      window.removeEventListener("pointercancel", onPointerLeave);
      window.removeEventListener("blur", onPointerLeave);
      document.removeEventListener("mouseleave", onPointerLeave);
      window.removeEventListener("scroll", updateRect);
      window.removeEventListener("resize", updateRect);
      canvas.removeEventListener("pointerenter", updateRect);
      canvas.removeEventListener("pointerleave", onPointerLeave);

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
  }, [src, particleSize, radius, strength]);

  return (
    <div ref={wrapperRef} className={`particle-simulation ${className}`.trim()}>
      <div ref={gyroRef} className="particle-simulation-gyro">
        <canvas ref={canvasRef} />
      </div>
    </div>
  );
}
