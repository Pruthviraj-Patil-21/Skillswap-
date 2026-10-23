import React, { useEffect, useRef } from 'react';
import { createHeroScatter } from './HeroScatterEngine';
import './SkillSwapParticleHero.css';

/**
 * SkillSwapParticleHero
 *
 * Clean, high-performance hero handshake animation component.
 * - Displays the new SkillSwap handshake image directly as a reactive particle field.
 * - Zero underlying static <img> elements: the artwork itself scatters.
 * - Small, precise interaction radius with natural air-borne dispersion.
 * - Center diffusion eliminating any hollow cursor rings or gaps.
 * - Smooth critically damped reconstruction: no liquid, jelly, or wobbling.
 * - Guaranteed return home: no particles stuck in background.
 * - Preserves authentic original colors, proportions, and genuine transparency.
 */
export default function SkillSwapParticleHero({
  src = '/skillswap-hero-transparent.png',
  alt = 'SkillSwap handshake exchanging knowledge through an infinity loop',
  className = '',
  config,
}) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let destroyFn = () => {};
    let isCancelled = false;

    try {
      destroyFn = createHeroScatter(canvas, src, config);
    } catch (err) {
      console.error('Failed to initialize HeroScatterEngine:', err);
    }

    return () => {
      isCancelled = true;
      if (typeof destroyFn === 'function') {
        destroyFn();
      }
    };
  }, [src, config]);

  return (
    <div
      ref={containerRef}
      className={`skillswap-hero-container ${className}`.trim()}
      role="img"
      aria-label={alt}
    >
      <canvas
        ref={canvasRef}
        className="skillswap-hero-canvas"
        aria-hidden="true"
      />
    </div>
  );
}
