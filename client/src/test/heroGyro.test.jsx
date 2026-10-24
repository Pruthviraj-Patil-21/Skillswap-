import React from 'react';
import { render, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import ParticleSimulation from '../components/hero/ParticleSimulation';

describe('SkillSwap Hero Rigid Translation Motion Tests', () => {
  let originalRaf;
  let rafCallbacks = [];
  let rectSpy;

  beforeEach(() => {
    rafCallbacks = [];
    originalRaf = window.requestAnimationFrame;
    window.requestAnimationFrame = vi.fn((cb) => {
      rafCallbacks.push(cb);
      return rafCallbacks.length;
    });

    // Mock getBoundingClientRect on all elements
    rectSpy = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function () {
      if (this.classList && this.classList.contains('particle-simulation')) {
        return {
          left: 100,
          top: 100,
          width: 800,
          height: 600,
          right: 900,
          bottom: 700,
        };
      }
      return {
        left: 0,
        top: 0,
        width: 1000,
        height: 800,
        right: 1000,
        bottom: 800,
      };
    });
  });

  afterEach(() => {
    window.requestAnimationFrame = originalRaf;
    rectSpy.mockRestore();
    vi.restoreAllMocks();
  });

  it('renders ParticleSimulation with dedicated motion container and single canvas', () => {
    const { container } = render(
      <main>
        <div>
          <ParticleSimulation />
        </div>
      </main>
    );

    const simulation = container.querySelector('.particle-simulation');
    expect(simulation).toBeInTheDocument();

    const motionStage = container.querySelector('.particle-simulation-gyro');
    expect(motionStage).toBeInTheDocument();

    const canvas = motionStage.querySelector('canvas');
    expect(canvas).toBeInTheDocument();
  });

  it('moves the entire object as a rigid flat image with translate3d only (no rotation, tilt, or perspective)', () => {
    const { container } = render(
      <main>
        <div style={{ width: '1000px', height: '800px' }}>
          <ParticleSimulation />
        </div>
      </main>
    );

    const motionStage = container.querySelector('.particle-simulation-gyro');

    // Move pointer to the right (x: 800, y: 400), where center is x: 500, y: 400
    // Relative X is positive -> should shift entire object slightly right
    act(() => {
      const event = new MouseEvent('pointermove', { bubbles: true });
      Object.defineProperty(event, 'clientX', { value: 800 });
      Object.defineProperty(event, 'clientY', { value: 400 });
      Object.defineProperty(event, 'pointerType', { value: 'mouse' });
      window.dispatchEvent(event);
    });

    // Run animation frames to step physics
    act(() => {
      for (let i = 0; i < 20; i++) {
        const cbs = [...rafCallbacks];
        rafCallbacks = [];
        cbs.forEach((cb) => cb(performance.now() + i * 16));
      }
    });

    // Translation only
    expect(motionStage.style.transform).toContain('translate3d');

    // Explicitly verify NO bending, rotation, tilt, or perspective
    expect(motionStage.style.transform).not.toContain('rotate');
    expect(motionStage.style.transform).not.toContain('perspective');
    expect(motionStage.style.transform).not.toContain('skew');

    // Verify positive X translation (subtle shift right)
    const matchTx = motionStage.style.transform.match(/translate3d\(([-0-9.]+)px,\s*([-0-9.]+)px/);
    expect(matchTx).not.toBeNull();
    const tx = parseFloat(matchTx[1]);
    expect(tx).toBeGreaterThan(0);
    expect(tx).toBeLessThanOrEqual(12);
  });

  it('shifts the entire object left when pointer moves left', () => {
    const { container } = render(
      <main>
        <div style={{ width: '1000px', height: '800px' }}>
          <ParticleSimulation />
        </div>
      </main>
    );

    const motionStage = container.querySelector('.particle-simulation-gyro');

    // Move pointer to the left (x: 200, y: 400), where center is x: 500
    act(() => {
      const event = new MouseEvent('pointermove', { bubbles: true });
      Object.defineProperty(event, 'clientX', { value: 200 });
      Object.defineProperty(event, 'clientY', { value: 400 });
      Object.defineProperty(event, 'pointerType', { value: 'mouse' });
      window.dispatchEvent(event);
    });

    // Step physics
    act(() => {
      for (let i = 0; i < 20; i++) {
        const cbs = [...rafCallbacks];
        rafCallbacks = [];
        cbs.forEach((cb) => cb(performance.now() + i * 16));
      }
    });

    const matchTx = motionStage.style.transform.match(/translate3d\(([-0-9.]+)px,\s*([-0-9.]+)px/);
    expect(matchTx).not.toBeNull();
    const tx = parseFloat(matchTx[1]);
    expect(tx).toBeLessThan(0);
    expect(tx).toBeGreaterThanOrEqual(-12);

    // No rotation or bending
    expect(motionStage.style.transform).not.toContain('rotate');
    expect(motionStage.style.transform).not.toContain('perspective');
  });

  it('smoothly returns the entire object to resting position (0, 0) when pointer leaves', () => {
    const { container } = render(
      <main>
        <div style={{ width: '1000px', height: '800px' }}>
          <ParticleSimulation />
        </div>
      </main>
    );

    const motionStage = container.querySelector('.particle-simulation-gyro');

    // First move right
    act(() => {
      const event = new MouseEvent('pointermove', { bubbles: true });
      Object.defineProperty(event, 'clientX', { value: 900 });
      Object.defineProperty(event, 'clientY', { value: 400 });
      Object.defineProperty(event, 'pointerType', { value: 'mouse' });
      window.dispatchEvent(event);
    });

    act(() => {
      for (let i = 0; i < 15; i++) {
        const cbs = [...rafCallbacks];
        rafCallbacks = [];
        cbs.forEach((cb) => cb(performance.now() + i * 16));
      }
    });

    expect(motionStage.style.transform).not.toBe('');

    // Pointer leaves window
    act(() => {
      document.dispatchEvent(new Event('mouseleave'));
    });

    // Step physics to let critically damped spring settle back to origin
    act(() => {
      for (let i = 0; i < 60; i++) {
        const cbs = [...rafCallbacks];
        rafCallbacks = [];
        cbs.forEach((cb) => cb(performance.now() + i * 16));
      }
    });

    // Settled back to rest
    expect(motionStage.style.transform).toBe('');
  });

  it('keeps artwork stable on touch devices (pointerType: touch)', () => {
    const { container } = render(
      <main>
        <div style={{ width: '1000px', height: '800px' }}>
          <ParticleSimulation />
        </div>
      </main>
    );

    const motionStage = container.querySelector('.particle-simulation-gyro');

    act(() => {
      const event = new MouseEvent('pointermove', { bubbles: true });
      Object.defineProperty(event, 'clientX', { value: 900 });
      Object.defineProperty(event, 'clientY', { value: 400 });
      Object.defineProperty(event, 'pointerType', { value: 'touch' });
      window.dispatchEvent(event);
    });

    act(() => {
      for (let i = 0; i < 15; i++) {
        const cbs = [...rafCallbacks];
        rafCallbacks = [];
        cbs.forEach((cb) => cb(performance.now() + i * 16));
      }
    });

    // No transform applied on touch
    expect(motionStage.style.transform).toBe('');
  });
});
