import React, { useEffect } from 'react';
import { HeroSection } from '../../components/landing/HeroSection.jsx';
import { EditorialShowcase } from '../../components/landing/EditorialShowcase.jsx';

export function Landing() {
  useEffect(() => {
    if (window.location.hash) {
      const target = document.querySelector(window.location.hash);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, []);
  return (
    <div className="relative w-full bg-[#0d1017] min-h-screen selection:bg-black selection:text-white">
      {/* 1. Hero Section - Sticky pinned at viewport top */}
      <div className="sticky top-0 z-0 w-full h-screen overflow-hidden flex flex-col justify-center">
        <HeroSection />
      </div>

      {/* 2. Overlapping Page - Smoothly overlaps the hero page from the bottom with transparent blur */}
      <section
        id="overview"
        className="relative z-10 w-full px-2 sm:px-4 lg:px-6 pt-0 pb-16 pointer-events-auto"
      >
        <div className="w-full max-w-[1520px] mx-auto rounded-t-[36px] sm:rounded-t-[48px] lg:rounded-t-[56px] rounded-b-[24px] sm:rounded-b-[36px] bg-[#ebe8e2]/65 backdrop-blur-2xl backdrop-saturate-150 border-t border-x border-b border-black/[0.08] shadow-[0_-30px_70px_rgba(0,0,0,0.5)] p-6 sm:p-10 lg:p-14 transition-colors">
          <EditorialShowcase />
        </div>
      </section>
    </div>
  );
}

export default Landing;
