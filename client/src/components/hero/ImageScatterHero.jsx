import React, { useEffect, useRef } from "react";
import "./ImageScatterHero.css";

/**
 * ImageScatterHero
 * Reconstructs the source image from fine image-textured small points on a transparent canvas.
 * Features a silky-smooth interpolated cursor and a delicate, very small scattering circle
 * that creates a localized stardust shimmer with zero rings and smooth, snappy reconstruction.
 *
 * Usage:
 * <ImageScatterHero src="/skillswap-handshake-tech.png" alt="Students sharing skills" />
 */
export default function ImageScatterHero({
  src,
  alt = "SkillSwap Hero Animation",
  className = "",
  particleSize = 0.8,
  influenceRadius = 100,
  scatterStrength = 45,
  returnStrength = 18,
  airDamping = 0.92,
  maxDevicePixelRatio = 2.0,
  fitMode = "fill-width",
}) {
  const canvasRef = useRef(null);
  const wrapperRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrapper = wrapperRef.current;
    if (!canvas || !wrapper || !src) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const image = new Image();
    image.crossOrigin = "anonymous";
    image.decoding = "async";
    image.src = src;

    let raf = 0;
    let resizeObserver;
    let particles = [];
    let width = 0;
    let height = 0;
    let dpr = 1;
    let lastTime = 0;
    let isDirty = true;
    let disposed = false;
    let anyParticleDisplaced = false;

    // Smoothed cursor state using lerp interpolation
    let targetPointer = { x: -9999, y: -9999, active: false };
    let smoothPointer = { x: -9999, y: -9999, vx: 0, vy: 0, active: false };

    let offsetX = 0;
    let offsetY = 0;
    let drawW = 0;
    let drawH = 0;

    const sourceCanvas = document.createElement("canvas");
    const sourceCtx = sourceCanvas.getContext("2d", { willReadFrequently: true });

    const rebuild = () => {
      if (!image.complete || !image.naturalWidth || disposed) return;
      const rect = wrapper.getBoundingClientRect();
      width = Math.max(1, rect.width);
      const naturalRatio = image.naturalWidth / image.naturalHeight;
      height = Math.max(1, rect.height || width / naturalRatio);
      dpr = Math.min(window.devicePixelRatio || 1, maxDevicePixelRatio);

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      sourceCanvas.width = image.naturalWidth;
      sourceCanvas.height = image.naturalHeight;
      sourceCtx.clearRect(0, 0, sourceCanvas.width, sourceCanvas.height);
      sourceCtx.drawImage(image, 0, 0);

      // Sample source pixels once. Transparent pixels are omitted entirely.
      const pixels = sourceCtx.getImageData(0, 0, sourceCanvas.width, sourceCanvas.height);
      const step = Math.max(2, Math.round(particleSize));

      let scale;
      if (fitMode === "fill-width") {
        const overscan = 8;
        scale = (width + overscan) / image.naturalWidth;
        drawW = image.naturalWidth * scale;
        drawH = image.naturalHeight * scale;
        offsetX = -overscan / 2;
        offsetY = (height - drawH) / 2;
      } else {
        scale = Math.min(width / image.naturalWidth, height / image.naturalHeight);
        drawW = image.naturalWidth * scale;
        drawH = image.naturalHeight * scale;
        offsetX = (width - drawW) / 2;
        offsetY = (height - drawH) / 2;
      }

      particles = [];
      const imgW = image.naturalWidth;
      const imgH = image.naturalHeight;
      const data = pixels.data;
      const pDotSize = Math.max(1.8, Math.min(3.0, step * scale * 1.05));

      for (let sy = 0; sy < imgH; sy += step) {
        for (let sx = 0; sx < imgW; sx += step) {
          const idx = (sy * imgW + sx) * 4;
          const a = data[idx + 3];
          if (a < 14) continue;

          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];

          const x = offsetX + sx * scale;
          const y = offsetY + sy * scale;
          const seed = ((sx * 73856093) ^ (sy * 19349663)) >>> 0;

          // Individual physics traits to eliminate artificial concentric rings
          const mass = 0.75 + ((seed % 100) / 100) * 0.5;
          const forceJitter = 0.8 + (((seed >> 8) % 100) / 100) * 0.4;
          const angleJitter = (((seed >> 16) % 200) - 100) / 100 * 0.9;

          particles.push({
            x, y,
            ox: x, oy: y,
            vx: 0, vy: 0,
            r, g, b,
            a: a / 255,
            colorStr: `rgb(${r},${g},${b})`,
            size: pDotSize,
            mass,
            forceJitter,
            angleJitter,
            seed,
          });
        }
      }

      anyParticleDisplaced = false;
      isDirty = true;
      draw(0);
    };

    const draw = (time) => {
      if (disposed) return;
      const dt = lastTime ? Math.min(2, (time - lastTime) / 16.67) : 1;
      lastTime = time;

      ctx.clearRect(0, 0, width, height);

      // CURSOR SMOOTHING (Lerp interpolation):
      // Interpolates smoothly towards target pointer to avoid jerky mouse discrete jumps
      if (targetPointer.active) {
        if (smoothPointer.x === -9999) {
          smoothPointer.x = targetPointer.x;
          smoothPointer.y = targetPointer.y;
        } else {
          const lerp = Math.min(1, 0.32 * dt);
          smoothPointer.vx = (targetPointer.x - smoothPointer.x) * lerp;
          smoothPointer.vy = (targetPointer.y - smoothPointer.y) * lerp;
          smoothPointer.x += smoothPointer.vx;
          smoothPointer.y += smoothPointer.vy;
        }
        smoothPointer.active = true;
      } else {
        smoothPointer.active = false;
        smoothPointer.x = -9999;
        smoothPointer.y = -9999;
      }

      let moving = false;
      const pCount = particles.length;
      const maxSpeed = 10;
      const returnK = returnStrength * 0.0042 * dt;

      // When fully settled at rest, render the crisp native source image
      if (!smoothPointer.active && !anyParticleDisplaced && !isDirty && drawW > 0) {
        ctx.drawImage(sourceCanvas, offsetX, offsetY, drawW, drawH);
        raf = 0;
        return;
      }

      let displacedCount = 0;
      const pointerActive = smoothPointer.active && smoothPointer.x !== -9999;
      const px = smoothPointer.x;
      const py = smoothPointer.y;

      for (let i = 0; i < pCount; i++) {
        const p = particles[i];

        if (pointerActive) {
          const dx = p.x - px;
          const dy = p.y - py;
          const dist = Math.hypot(dx, dy);

          // VERY SMALL INTERACTION CIRCLE (delicate, localized stardust shimmer)
          if (dist < influenceRadius) {
            const centerRatio = Math.max(0, 1 - dist / (influenceRadius * 0.55));
            const baseAngle = Math.atan2(dy, dx);
            const seedAngle = ((p.seed % 6283) / 1000);

            const angle = (dist < 1.0)
              ? seedAngle
              : baseAngle * (1 - centerRatio * 0.75) +
              seedAngle * (centerRatio * 0.75) +
              p.angleJitter * (1 - centerRatio * 0.5);

            const ux = Math.cos(angle);
            const uy = Math.sin(angle);

            // Smooth cubic smoothstep falloff for butter-smooth displacement
            const t = 1 - dist / influenceRadius;
            const smoothFalloff = t * t * (3 - 2 * t);
            const impulse = scatterStrength * smoothFalloff * (p.forceJitter / p.mass) * 0.038 * dt;

            p.vx += ux * impulse;
            p.vy += uy * impulse;

            // Delicate airy micro-flutter
            p.vx += Math.sin((p.seed % 97) + time * 0.006) * 0.022 * t;
            p.vy += Math.cos((p.seed % 89) + time * 0.006) * 0.022 * t;
          }
        }

        // Return force pulling back to home
        p.vx += (p.ox - p.x) * returnK;
        p.vy += (p.oy - p.y) * returnK;

        // Air damping for silky flight
        const damping = Math.pow(airDamping, dt);
        p.vx *= damping;
        p.vy *= damping;

        // Cap speed
        const spd = Math.hypot(p.vx, p.vy);
        if (spd > maxSpeed) {
          p.vx = (p.vx / spd) * maxSpeed;
          p.vy = (p.vy / spd) * maxSpeed;
        }

        p.x += p.vx * dt;
        p.y += p.vy * dt;

        // When pointer is inactive, add direct homing assist for clean reconstruction
        const dxHome = p.ox - p.x;
        const dyHome = p.oy - p.y;
        const distFromHome = Math.hypot(dxHome, dyHome);

        if (!pointerActive && distFromHome > 0.01) {
          const assist = Math.min(distFromHome, Math.max(0.7, distFromHome * 0.16)) * dt;
          p.x += (dxHome / distFromHome) * assist;
          p.y += (dyHome / distFromHome) * assist;
        }

        const finalDist = Math.hypot(p.ox - p.x, p.oy - p.y);
        const currentSpeed = Math.hypot(p.vx, p.vy);

        if (finalDist > 0.6 || currentSpeed > 0.22) {
          moving = true;
          displacedCount++;
        } else {
          p.x = p.ox;
          p.y = p.oy;
          p.vx = 0;
          p.vy = 0;
        }

        // Render as fine small points (dots) with exact sampled colors
        ctx.fillStyle = p.colorStr;
        const sz = p.size;
        ctx.fillRect(p.x - sz * 0.5, p.y - sz * 0.5, sz, sz);
      }

      anyParticleDisplaced = displacedCount > 0;

      if (smoothPointer.active || moving || isDirty) {
        isDirty = false;
        raf = requestAnimationFrame(draw);
      } else {
        raf = 0;
      }
    };

    const ensureFrame = () => {
      if (!raf && !disposed) raf = requestAnimationFrame(draw);
    };

    const updatePointer = (event) => {
      const rect = canvas.getBoundingClientRect();
      targetPointer.x = event.clientX - rect.left;
      targetPointer.y = event.clientY - rect.top;
      targetPointer.active = true;
      ensureFrame();
    };

    const leavePointer = () => {
      targetPointer.active = false;
      targetPointer.x = -9999;
      targetPointer.y = -9999;
      ensureFrame();
    };

    image.onload = rebuild;
    image.onerror = () => {
      console.error("ImageScatterHero: could not load source image:", src);
    };

    canvas.addEventListener("pointermove", updatePointer, { passive: true });
    canvas.addEventListener("pointerdown", updatePointer, { passive: true });
    canvas.addEventListener("pointerleave", leavePointer, { passive: true });
    window.addEventListener("pointerup", leavePointer, { passive: true });
    window.addEventListener("blur", leavePointer);

    if ("ResizeObserver" in window) {
      resizeObserver = new ResizeObserver(rebuild);
      resizeObserver.observe(wrapper);
    } else {
      window.addEventListener("resize", rebuild);
    }

    if (image.complete && image.naturalWidth) rebuild();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      canvas.removeEventListener("pointermove", updatePointer);
      canvas.removeEventListener("pointerdown", updatePointer);
      canvas.removeEventListener("pointerleave", leavePointer);
      window.removeEventListener("pointerup", leavePointer);
      window.removeEventListener("blur", leavePointer);
      window.removeEventListener("resize", rebuild);
      resizeObserver?.disconnect();
      image.onload = null;
      image.onerror = null;
    };
  }, [
    src,
    particleSize,
    influenceRadius,
    scatterStrength,
    returnStrength,
    airDamping,
    maxDevicePixelRatio,
    fitMode,
  ]);

  return (
    <div ref={wrapperRef} className={`image-scatter-hero ${className}`}>
      <canvas
        ref={canvasRef}
        className="image-scatter-hero__canvas"
        role="img"
        aria-label={alt}
      />
    </div>
  );
}
