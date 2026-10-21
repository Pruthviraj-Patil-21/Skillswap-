import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Brain,
  MessageSquare,
  Users,
  Repeat,
  CheckCircle,
  Star,
  Search,
  Zap,
  Lock,
  Layers,
  Award,
  BookOpen,
  ChevronRight,
  Compass,
  CheckCircle2,
  Code2,
  Palette,
} from 'lucide-react';
import { Button } from '../../components/common/Button.jsx';
import { Badge } from '../../components/common/Badge.jsx';
import { LiquidMetalButton } from '../../components/ui/LiquidMetalButton.jsx';
import { RollingText } from '../../components/ui/RollingText.jsx';
import { AnimatedBackground } from '../../components/ui/AnimatedBackground.jsx';
import { HorizontalSkillShowcase } from '../../components/landing/HorizontalSkillShowcase.jsx';
import { ImageTrail } from '../../components/ui/ImageTrail.jsx';
import { api } from '../../services/api.js';
import { getMediaUrl } from '../../utils/media.js';

export function Landing() {
  const [realDiscoveredSkills, setRealDiscoveredSkills] = useState([]);
  const [catalogSearch, setCatalogSearch] = useState('');

  // Hero cursor-reactive parallax state
  const heroVisualRef = useRef(null);
  const [mouseOffset, setMouseOffset] = useState({ x: 0, y: 0 });
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    setIsTouchDevice('ontouchstart' in window || navigator.maxTouchPoints > 0);
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);
    const handler = (e) => setPrefersReducedMotion(e.matches);
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  const handleHeroMouseMove = (e) => {
    if (isTouchDevice || prefersReducedMotion || !heroVisualRef.current) return;
    const rect = heroVisualRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setMouseOffset({ x, y });
  };

  const handleHeroMouseLeave = () => {
    setMouseOffset({ x: 0, y: 0 });
  };

  // Fetch real discoverable skills for showcase if available
  useEffect(() => {
    api.get('/skills/discover?limit=8')
      .then((res) => {
        if (res.data?.items) {
          setRealDiscoveredSkills(res.data.items);
        }
      })
      .catch(() => {});
  }, []);

  const POPULAR_SKILLS = [
    { name: 'React 19', category: 'Frontend' },
    { name: 'Python', category: 'Data Science' },
    { name: 'Figma Systems', category: 'Design & UI' },
    { name: 'Docker & Kubernetes', category: 'DevOps' },
    { name: 'Data Structures & Algorithms', category: 'Engineering' },
    { name: 'PyTorch & Machine Learning', category: 'AI' },
    { name: 'Flutter', category: 'Mobile App' },
    { name: 'PostgreSQL', category: 'Backend' },
  ];

  const filteredCatalog = POPULAR_SKILLS.filter(
    (s) =>
      s.name.toLowerCase().includes(catalogSearch.toLowerCase()) ||
      s.category.toLowerCase().includes(catalogSearch.toLowerCase())
  );

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 dark:bg-[#080c16] text-slate-900 dark:text-slate-100 selection:bg-brand-500 selection:text-white transition-colors duration-200">
      
      {/* ======================================================== */}
      {/* PHASE 3: STUNNING NEW ASYMMETRIC HERO SECTION            */}
      {/* ======================================================== */}
      <AnimatedBackground className="pt-8 pb-16 lg:pt-14 lg:pb-24 border-b border-slate-200/80 dark:border-white/10 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            
            {/* Left Column (7 cols): Editorial Typography, Kinetic Words, CTAs & Value Props */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-7 space-y-6 text-center lg:text-left"
            >
              {/* College Exclusive Badge */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-indigo-500/30 shadow-xs dark:shadow-lg dark:shadow-indigo-500/10 backdrop-blur-xl">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                </span>
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 tracking-wide">
                  Exclusively for Apex Institute of Technology
                </span>
                <span className="hidden sm:inline-block text-[10px] font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-500/20 px-2 py-0.5 rounded-full border border-indigo-200 dark:border-indigo-500/30 uppercase tracking-wider">
                  Verified Campus
                </span>
              </div>

              {/* Bold Headline */}
              <h1 className="text-3xl sm:text-5xl xl:text-6xl font-black font-display tracking-tight leading-[1.1] text-slate-950 dark:text-white">
                Exchange Real Skills.{' '}
                <span className="block mt-1 bg-gradient-to-r from-indigo-600 via-brand-500 to-cyan-500 dark:from-indigo-400 dark:via-violet-300 dark:to-cyan-400 bg-clip-text text-transparent">
                  Learn Together. Grow Together.
                </span>
              </h1>

              {/* Friendly Supporting Paragraph with Kinetic Words */}
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed font-normal mx-auto lg:mx-0">
                Trade your mastery in{' '}
                <RollingText
                  words={[
                    'React & Next.js',
                    'Python & PyTorch',
                    'Figma & UI Systems',
                    'Flutter Mobile',
                    'Docker & Cloud',
                    'Algorithms & DSA',
                  ]}
                  className="font-bold text-brand-600 dark:text-cyan-300 underline decoration-indigo-400/50 decoration-2 underline-offset-4"
                />{' '}
                directly with verified college peers. No tutoring fees, no commercial paywalls — just pure reciprocal student learning.
              </p>

              {/* Primary & Secondary Actions */}
              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-1">
                <Link to="/discover" className="w-full sm:w-auto">
                  <LiquidMetalButton
                    size="lg"
                    icon={<ArrowRight className="w-4 h-4" />}
                    className="w-full sm:w-auto shadow-md shadow-brand-500/20"
                  >
                    Explore Campus Skills
                  </LiquidMetalButton>
                </Link>

                <Link to="/register" className="w-full sm:w-auto">
                  <Button
                    variant="secondary"
                    size="lg"
                    className="w-full sm:w-auto text-sm sm:text-base rounded-2xl"
                  >
                    Join SkillSwap Free
                  </Button>
                </Link>
              </div>

              {/* Trust Markers */}
              <div className="pt-6 border-t border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-center lg:justify-start gap-6 text-xs text-slate-600 dark:text-slate-400 font-medium">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
                  <span>College Email Required</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-brand-600 dark:text-indigo-400" />
                  <span>100% Free Peer Barter</span>
                </div>
                <div className="flex items-center gap-2">
                  <Brain className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                  <span>Two-Way AI Matching</span>
                </div>
              </div>
            </motion.div>

            {/* Right Column (5 cols): Layered Interactive Student Exchange Artwork with Cursor-Reactive Skill Pop */}
            <motion.div
              ref={heroVisualRef}
              onMouseMove={handleHeroMouseMove}
              onMouseLeave={handleHeroMouseLeave}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-5 relative w-full max-w-lg mx-auto py-4 select-none"
            >
              {/* Soft Ambient Radial Blur behind the cards */}
              <div className="absolute -inset-4 bg-gradient-to-tr from-brand-500/20 via-violet-500/15 to-cyan-500/20 rounded-[32px] blur-2xl -z-10 pointer-events-none" />

              {/* Cursor-Reactive Skill Pop Layer (Pops authentic technology skills as cursor moves) */}
              <ImageTrail threshold={45} className="w-full relative">
                {/* Top Card: Peer Match #1 (Developer / Systems) */}
                <motion.div
                  animate={{
                    x: mouseOffset.x * 12,
                    y: mouseOffset.y * 12,
                  }}
                  transition={{ type: 'spring', damping: 25, stiffness: 180 }}
                  whileHover={{
                    scale: 1.025,
                    y: -5,
                    transition: { type: 'spring', stiffness: 350, damping: 20 },
                  }}
                  className="relative z-10 p-5 rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900/95 border border-slate-200/90 dark:border-indigo-500/30 shadow-md dark:shadow-2xl space-y-3.5 backdrop-blur-2xl ring-1 ring-black/5 dark:ring-white/10 cursor-pointer"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-indigo-600 via-brand-600 to-cyan-500 text-white flex items-center justify-center shadow-md shadow-brand-500/20 shrink-0">
                        <Code2 className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white">Peer Match • Coding Mentor</h4>
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">Computer Science & Engineering • 3rd Year</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 text-xs font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/15 px-2 py-0.5 rounded-lg border border-amber-200 dark:border-amber-500/30">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" /> 4.9
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs pt-0.5">
                    <div className="p-2.5 rounded-xl bg-indigo-50/70 dark:bg-slate-800/80 border border-indigo-100 dark:border-white/5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-brand-600 dark:text-indigo-300 block mb-1">
                        Can Teach
                      </span>
                      <div className="flex flex-wrap gap-1">
                        <motion.span
                          whileHover={{ scale: 1.08, y: -1 }}
                          className="px-2 py-0.5 rounded-md bg-white dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-200 text-[10px] font-bold border border-indigo-200 dark:border-indigo-500/30 shadow-2xs"
                        >
                          React 19
                        </motion.span>
                        <motion.span
                          whileHover={{ scale: 1.08, y: -1 }}
                          className="px-2 py-0.5 rounded-md bg-white dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-200 text-[10px] font-bold border border-indigo-200 dark:border-indigo-500/30 shadow-2xs"
                        >
                          Next.js Fullstack
                        </motion.span>
                      </div>
                    </div>

                    <div className="p-2.5 rounded-xl bg-violet-50/70 dark:bg-slate-800/80 border border-violet-100 dark:border-white/5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-violet-600 dark:text-violet-300 block mb-1">
                        Wants To Learn
                      </span>
                      <motion.span
                        whileHover={{ scale: 1.08, y: -1 }}
                        className="px-2 py-0.5 rounded-md bg-white dark:bg-violet-500/20 text-violet-700 dark:text-violet-200 text-[10px] font-bold border border-violet-200 dark:border-violet-500/30 inline-block shadow-2xs"
                      >
                        Figma UI/UX
                      </motion.span>
                    </div>
                  </div>
                </motion.div>

                {/* Central Reciprocal Exchange Connector Node */}
                <div className="relative py-2 flex items-center justify-center my-[-10px] z-20 pointer-events-none">
                  <div className="absolute inset-x-12 h-0.5 bg-gradient-to-r from-transparent via-brand-500/40 dark:via-indigo-500/60 to-transparent" />
                  <motion.div
                    animate={{
                      scale: [1, 1.06, 1],
                      rotate: [0, 180, 360],
                    }}
                    transition={{ repeat: Infinity, duration: 10, ease: 'linear' }}
                    className="w-9 h-9 rounded-full bg-gradient-to-tr from-brand-600 via-indigo-600 to-cyan-500 text-white flex items-center justify-center shadow-lg shadow-indigo-500/30 border-2 border-white dark:border-slate-900"
                  >
                    <Repeat className="w-4 h-4" />
                  </motion.div>
                  <div className="absolute -bottom-1 text-[10px] font-bold tracking-wider uppercase px-2.5 py-0.5 rounded-full bg-slate-900 text-white border border-white/20 shadow-xs">
                    Direct Peer Barter
                  </div>
                </div>

                {/* Bottom Card: Peer Match #2 (Designer / Product) */}
                <motion.div
                  animate={{
                    x: mouseOffset.x * 20,
                    y: mouseOffset.y * 20,
                  }}
                  transition={{ type: 'spring', damping: 25, stiffness: 180 }}
                  whileHover={{
                    scale: 1.025,
                    y: -5,
                    transition: { type: 'spring', stiffness: 350, damping: 20 },
                  }}
                  className="relative z-10 p-5 rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900/95 border border-slate-200/90 dark:border-violet-500/30 shadow-md dark:shadow-2xl space-y-3.5 backdrop-blur-2xl ring-1 ring-black/5 dark:ring-white/10 cursor-pointer ml-3 sm:ml-6"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-violet-600 via-fuchsia-600 to-pink-500 text-white flex items-center justify-center shadow-md shadow-violet-500/20 shrink-0">
                        <Palette className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white">Peer Match • Design Mentor</h4>
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">Interaction & Product Design • 2nd Year</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 text-xs font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/15 px-2 py-0.5 rounded-lg border border-amber-200 dark:border-amber-500/30">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" /> 5.0
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs pt-0.5">
                    <div className="p-2.5 rounded-xl bg-violet-50/70 dark:bg-slate-800/80 border border-violet-100 dark:border-white/5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-violet-600 dark:text-violet-300 block mb-1">
                        Can Teach
                      </span>
                      <div className="flex flex-wrap gap-1">
                        <motion.span
                          whileHover={{ scale: 1.08, y: -1 }}
                          className="px-2 py-0.5 rounded-md bg-white dark:bg-violet-500/20 text-violet-700 dark:text-violet-200 text-[10px] font-bold border border-violet-200 dark:border-violet-500/30 shadow-2xs"
                        >
                          Design Systems
                        </motion.span>
                        <motion.span
                          whileHover={{ scale: 1.08, y: -1 }}
                          className="px-2 py-0.5 rounded-md bg-white dark:bg-violet-500/20 text-violet-700 dark:text-violet-200 text-[10px] font-bold border border-violet-200 dark:border-violet-500/30 shadow-2xs"
                        >
                          UI Prototyping
                        </motion.span>
                      </div>
                    </div>

                    <div className="p-2.5 rounded-xl bg-indigo-50/70 dark:bg-slate-800/80 border border-indigo-100 dark:border-white/5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-brand-600 dark:text-indigo-300 block mb-1">
                        Wants To Learn
                      </span>
                      <motion.span
                        whileHover={{ scale: 1.08, y: -1 }}
                        className="px-2 py-0.5 rounded-md bg-white dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-200 text-[10px] font-bold border border-indigo-200 dark:border-indigo-500/30 inline-block shadow-2xs"
                      >
                        React Frontend
                      </motion.span>
                    </div>
                  </div>
                </motion.div>
              </ImageTrail>

              {/* Floating Decorative Skill Tags that respond subtly to pointer */}
              <motion.div
                animate={{
                  x: mouseOffset.x * -10,
                  y: mouseOffset.y * -10,
                }}
                transition={{ type: 'spring', damping: 25, stiffness: 180 }}
                className="hidden sm:flex absolute -top-3 -right-2 px-2.5 py-1 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 shadow-md text-[11px] font-bold text-indigo-600 dark:text-indigo-300 items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5 text-brand-500" />
                <span>98% Complementary</span>
              </motion.div>

              <motion.div
                animate={{
                  x: mouseOffset.x * -16,
                  y: mouseOffset.y * -16,
                }}
                transition={{ type: 'spring', damping: 25, stiffness: 180 }}
                className="hidden sm:flex absolute -bottom-2 -left-2 px-2.5 py-1 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 shadow-md text-[11px] font-bold text-emerald-600 dark:text-emerald-400 items-center gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                <span>Zero Tuition Exchange</span>
              </motion.div>

              {/* Interactive Cursor Pop Helper */}
              <p className="text-[11px] text-center text-slate-400 dark:text-slate-500 pt-2 font-medium">
                ✨ Move cursor over cards to pop interactive campus skills
              </p>
            </motion.div>

          </div>
        </div>
      </AnimatedBackground>

      {/* ======================================================== */}
      {/* PHASE 4: HORIZONTAL SCROLLING SHOWCASE                   */}
      {/* ======================================================== */}
      <HorizontalSkillShowcase realItems={realDiscoveredSkills} />

      {/* ======================================================== */}
      {/* PHASE 5: HOW SKILLSWAP WORKS (3-STEP VISUAL NARRATIVE)   */}
      {/* ======================================================== */}
      <section id="how-it-works" className="py-20 bg-white dark:bg-[#090e18] border-b border-slate-200/80 dark:border-white/5 transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center max-w-2xl mx-auto space-y-3 mb-14">
            <Badge variant="violet">Simple 3-Step Process</Badge>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              How SkillSwap Campus Works
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
              Start trading knowledge with fellow students in under three minutes.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Step 1 */}
            <div className="p-6 rounded-2xl sm:rounded-3xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-white/10 shadow-xs dark:shadow-xl space-y-4 hover:-translate-y-1 transition-all duration-200">
              <div className="w-12 h-12 rounded-2xl bg-brand-600 text-white font-black text-lg flex items-center justify-center shadow-md shadow-brand-500/20">
                1
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">List Your Skills</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Add skills you can teach and skills you want to learn, along with your proficiency level and campus availability.
              </p>
            </div>

            {/* Step 2 */}
            <div className="p-6 rounded-2xl sm:rounded-3xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-white/10 shadow-xs dark:shadow-xl space-y-4 hover:-translate-y-1 transition-all duration-200">
              <div className="w-12 h-12 rounded-2xl bg-violet-600 text-white font-black text-lg flex items-center justify-center shadow-md shadow-violet-500/20">
                2
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Match & Request</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Discover matching peers through AI recommendations or skill search. Send an exchange request with a friendly note.
              </p>
            </div>

            {/* Step 3 */}
            <div className="p-6 rounded-2xl sm:rounded-3xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-white/10 shadow-xs dark:shadow-xl space-y-4 hover:-translate-y-1 transition-all duration-200">
              <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white font-black text-lg flex items-center justify-center shadow-md shadow-emerald-500/20">
                3
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Chat & Coordinate</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Once accepted, chat privately to decide meeting details (library, lab, or video link). Confirm sessions and leave reviews!
              </p>
            </div>
          </div>

        </div>
      </section>

      {/* ======================================================== */}
      {/* CAMPUS FEATURES SECTION                                   */}
      {/* ======================================================== */}
      <section id="features" className="py-20 bg-slate-50/50 dark:bg-[#070b14] border-b border-slate-200/80 dark:border-white/5 transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center max-w-3xl mx-auto space-y-3 mb-14">
            <Badge variant="indigo">Campus Features</Badge>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Engineered Exclusively for Student Collaboration
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
              No generic tutors, no expensive paywalls. Peer learning is direct, reciprocal, and verified.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="p-6 rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900/80 border border-slate-200/80 dark:border-white/10 shadow-xs dark:shadow-xl space-y-3 hover:border-brand-400 dark:hover:border-brand-500/40 transition-colors">
              <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-500/15 text-brand-600 dark:text-brand-300 flex items-center justify-center">
                <Brain className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">AI Peer Recommendations</h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Enter what you want to learn. Semantic embeddings find peers offering complementary match explanations.
              </p>
            </div>

            <div className="p-6 rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900/80 border border-slate-200/80 dark:border-white/10 shadow-xs dark:shadow-xl space-y-3 hover:border-violet-400 dark:hover:border-violet-500/40 transition-colors">
              <div className="w-10 h-10 rounded-xl bg-violet-50 dark:bg-violet-500/15 text-violet-600 dark:text-violet-300 flex items-center justify-center">
                <Repeat className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Direct Skill Exchanges</h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Send structured requests specifying reciprocal skills so both students gain valuable knowledge.
              </p>
            </div>

            <div className="p-6 rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900/80 border border-slate-200/80 dark:border-white/10 shadow-xs dark:shadow-xl space-y-3 hover:border-emerald-400 dark:hover:border-emerald-500/40 transition-colors">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 flex items-center justify-center">
                <MessageSquare className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Private Real-Time Chat</h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Unlocked only after an exchange request is accepted. Coordinate meeting times, swap notes, and share resources.
              </p>
            </div>

            <div className="p-6 rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900/80 border border-slate-200/80 dark:border-white/10 shadow-xs dark:shadow-xl space-y-3 hover:border-amber-400 dark:hover:border-amber-500/40 transition-colors">
              <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-300 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Verified Campus Community</h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Every student account is tied to your college domain. Administrator moderation and student ratings protect the honor code.
              </p>
            </div>
          </div>

        </div>
      </section>

      {/* ======================================================== */}
      {/* FINAL CALL TO ACTION                                      */}
      {/* ======================================================== */}
      <section className="py-20 bg-gradient-to-tr from-brand-700 via-indigo-700 to-violet-800 text-white relative overflow-hidden">
        {/* Subtle decorative circles */}
        <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-cyan-400/20 blur-3xl" />

        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6 relative z-10">
          <Badge variant="indigo" className="bg-white/15 text-white border-white/20">
            Join The Campus Exchange
          </Badge>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight font-display">
            Ready to expand your skills this semester?
          </h2>
          <p className="text-base sm:text-lg text-brand-100 max-w-xl mx-auto leading-relaxed">
            Join verified Apex Institute of Technology students who are already sharing knowledge and leveling up together.
          </p>
          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/register" className="w-full sm:w-auto">
              <LiquidMetalButton size="lg" className="w-full sm:w-auto shadow-2xl">
                Create Your Free Account
              </LiquidMetalButton>
            </Link>
            <Link to="/discover" className="w-full sm:w-auto">
              <Button
                variant="secondary"
                size="lg"
                className="w-full sm:w-auto bg-white/10 hover:bg-white/20 text-white border-white/30 rounded-2xl"
              >
                Browse Public Skill Catalog
              </Button>
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
}

export default Landing;

