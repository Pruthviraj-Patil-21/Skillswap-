import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Sparkles,
  Repeat,
  ShieldCheck,
  CheckCircle2,
  Users,
  Star,
  BookOpen,
  Laptop,
  Palette,
  Camera,
  Music,
  GraduationCap,
  MessageSquare,
  Lock,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

// Authentic campus skill exchange listings matching the editorial aesthetic
const SHOWCASE_STUDENTS = [
  {
    id: 'aarav',
    name: 'Aarav Sharma',
    department: 'Computer Science',
    year: '3rd Year',
    initials: 'AS',
    avatarBg: 'bg-neutral-900 text-white',
    rating: '4.9',
    swapsCount: 39,
    category: 'TECH',
    teaches: 'Docker & Kubernetes',
    teachesDesc: 'Container orchestration, Dockerfile optimization, and cloud deployment pipelines.',
    wants: 'Figma UI/UX Systems',
    status: 'Verified Match',
  },
  {
    id: 'priya',
    name: 'Priya Patel',
    department: 'Interaction Design',
    year: '4th Year',
    initials: 'PP',
    avatarBg: 'bg-[#dedad1] text-neutral-900 border border-black/10',
    rating: '5.0',
    swapsCount: 44,
    category: 'DESIGN',
    teaches: 'Figma Design Systems',
    teachesDesc: 'Auto-layout, design tokens, micro-interactions, and high-fidelity mobile prototypes.',
    wants: 'React & Node.js',
    status: 'Verified Match',
  },
  {
    id: 'rohan',
    name: 'Rohan Mehra',
    department: 'AI & Data Science',
    year: '3rd Year',
    initials: 'RM',
    avatarBg: 'bg-neutral-900 text-white',
    rating: '4.8',
    swapsCount: 28,
    category: 'TECH',
    teaches: 'Python & PyTorch',
    teachesDesc: 'Neural networks, computer vision models, and data pipeline fundamentals.',
    wants: 'Docker & Cloud Infra',
    status: 'Verified Match',
  },
  {
    id: 'sneha',
    name: 'Sneha Rao',
    department: 'Media & Film',
    year: '3rd Year',
    initials: 'SR',
    avatarBg: 'bg-[#dedad1] text-neutral-900 border border-black/10',
    rating: '4.9',
    swapsCount: 32,
    category: 'MEDIA',
    teaches: 'DaVinci Color Grading',
    teachesDesc: 'Node-based color wheels, LUT calibration, and cinema look development.',
    wants: 'Ableton Sound Mixing',
    status: 'Verified Match',
  },
  {
    id: 'vikram',
    name: 'Vikram Reddy',
    department: 'Software Engineering',
    year: '2nd Year',
    initials: 'VR',
    avatarBg: 'bg-neutral-900 text-white',
    rating: '4.7',
    swapsCount: 21,
    category: 'ENGINEERING',
    teaches: 'Data Structures & Algorithms',
    teachesDesc: 'Graph theory, tree traversals, dynamic programming, and interview problem solving.',
    wants: 'Flutter Mobile Dev',
    status: 'Verified Match',
  },
  {
    id: 'kavya',
    name: 'Kavya Nair',
    department: 'Digital Arts',
    year: '3rd Year',
    initials: 'KN',
    avatarBg: 'bg-[#dedad1] text-neutral-900 border border-black/10',
    rating: '5.0',
    swapsCount: 36,
    category: 'AUDIO',
    teaches: 'Audio Production & DAW',
    teachesDesc: 'Ableton Live MIDI arrangements, vocal compression, and stereo spatial mixing.',
    wants: 'Design Prototyping',
    status: 'Verified Match',
  },
  {
    id: 'ananya',
    name: 'Ananya Desai',
    department: 'Cybersecurity',
    year: '4th Year',
    initials: 'AD',
    avatarBg: 'bg-neutral-900 text-white',
    rating: '4.9',
    swapsCount: 31,
    category: 'TECH',
    teaches: 'Ethical Hacking & Kali',
    teachesDesc: 'Web application pen-testing, Wireshark packet analysis, and OWASP top 10.',
    wants: 'Fullstack Next.js',
    status: 'Verified Match',
  },
  {
    id: 'tara',
    name: 'Tara Sen',
    department: 'Architecture & Visual Arts',
    year: '3rd Year',
    initials: 'TS',
    avatarBg: 'bg-[#dedad1] text-neutral-900 border border-black/10',
    rating: '5.0',
    swapsCount: 26,
    category: 'DESIGN',
    teaches: 'Blender 3D & Spatial Design',
    teachesDesc: 'Photorealistic cycles rendering, hard-surface modeling, and spatial architectural layout.',
    wants: 'Unreal Engine 5 Dev',
    status: 'Verified Match',
  },
  {
    id: 'arjun',
    name: 'Arjun Kapoor',
    department: 'Robotics & Mechatronics',
    year: '4th Year',
    initials: 'AK',
    avatarBg: 'bg-neutral-900 text-white',
    rating: '4.8',
    swapsCount: 29,
    category: 'ENGINEERING',
    teaches: 'Embedded C & Microcontrollers',
    teachesDesc: 'Arduino, ESP32 RTOS programming, PID motor control, and hardware sensor integration.',
    wants: 'PyTorch Deep Learning',
    status: 'Verified Match',
  },
];

const CATEGORIES = [
  { id: 'ALL', label: 'All Disciplines' },
  { id: 'TECH', label: 'Tech & Cloud' },
  { id: 'DESIGN', label: 'UI/UX Design' },
  { id: 'ENGINEERING', label: 'Engineering' },
  { id: 'MEDIA', label: 'Film & Media' },
  { id: 'AUDIO', label: 'Sound & Audio' },
];

export function EditorialShowcase() {
  const [activeCategory, setActiveCategory] = useState('ALL');
  const { isAuthenticated, isAdmin } = useAuth();
  const portalPath = isAdmin ? '/admin' : '/student';

  const scrollContainerRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [isMouseDown, setIsMouseDown] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);
  const [draggedDistance, setDraggedDistance] = useState(0);

  const filteredStudents =
    activeCategory === 'ALL'
      ? SHOWCASE_STUDENTS
      : SHOWCASE_STUDENTS.filter((s) => s.category === activeCategory);

  const checkScrollBounds = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 15);
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 15);
  };

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    checkScrollBounds();
    el.addEventListener('scroll', checkScrollBounds, { passive: true });
    window.addEventListener('resize', checkScrollBounds);
    return () => {
      el.removeEventListener('scroll', checkScrollBounds);
      window.removeEventListener('resize', checkScrollBounds);
    };
  }, [filteredStudents]);

  const scrollHorizontally = (direction) => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distance = Math.min(el.clientWidth * 0.8, 380);
    el.scrollBy({
      left: direction === 'left' ? -distance : distance,
      behavior: 'smooth',
    });
  };

  const handleMouseDown = (e) => {
    const el = scrollContainerRef.current;
    if (!el) return;
    setIsMouseDown(true);
    setStartX(e.pageX - el.offsetLeft);
    setScrollLeft(el.scrollLeft);
    setDraggedDistance(0);
  };

  const handleMouseMove = (e) => {
    if (!isMouseDown) return;
    const el = scrollContainerRef.current;
    if (!el) return;
    e.preventDefault();
    const x = e.pageX - el.offsetLeft;
    const walk = (x - startX) * 1.35;
    setDraggedDistance(Math.abs(walk));
    el.scrollLeft = scrollLeft - walk;
  };

  const handleMouseUpOrLeave = () => {
    setIsMouseDown(false);
  };

  return (
    <div className="w-full text-neutral-950">
      {/* Visual Pull / Sheet Handle Tab */}
      <div className="flex flex-col items-center justify-center pt-2 pb-6 select-none">
        <span className="w-16 h-1.5 rounded-full bg-black/20 mb-3" />
        <span className="text-[10px] font-bold tracking-[0.2em] uppercase text-neutral-500">
          Campus Exchange Architecture
        </span>
      </div>

      {/* ======================================================== */}
      {/* 1. EDITORIAL HEADER & METADATA                           */}
      {/* ======================================================== */}
      <div
        id="learn-together"
        className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-12 border-b border-black/[0.08] scroll-mt-28"
      >
        <div className="max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-black text-white text-[11px] font-semibold tracking-wider uppercase">
            <Sparkles className="w-3.5 h-3.5 text-blue-400" />
            <span>Direct Student Reciprocity</span>
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-[-0.03em] uppercase leading-tight font-display text-neutral-950">
            Learn Together.
            <br />
            Level Up Together.
          </h2>
          <p className="text-sm sm:text-base text-neutral-700 leading-relaxed font-medium">
            Exchange your skills with verified peers in your university. No subscriptions, no tutors, and zero monetary transactions. Pure student collaboration.
          </p>
        </div>

        {/* Live Metrics Spec Block */}
        <div className="grid grid-cols-2 sm:flex sm:items-center gap-3 shrink-0">
          <div className="p-4 sm:p-5 rounded-2xl bg-[#dedad1]/70 backdrop-blur-md border border-black/[0.06] shadow-xs min-w-[140px] text-left">
            <span className="text-2xl sm:text-3xl font-black text-neutral-950 font-display block">
              100%
            </span>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-600 block mt-1">
              Fee-Free Swaps
            </span>
          </div>
          <div className="p-4 sm:p-5 rounded-2xl bg-[#dedad1]/70 backdrop-blur-md border border-black/[0.06] shadow-xs min-w-[140px] text-left">
            <span className="text-2xl sm:text-3xl font-black text-neutral-950 font-display block">
              .EDU
            </span>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-600 block mt-1">
              Verified Campus
            </span>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* 2. THREE-STEP PROCESS (Matching Hero Stat Cards Style)   */}
      {/* ======================================================== */}
      <div className="py-12 border-b border-black/[0.08]">
        <div className="text-left mb-8 space-y-1">
          <span className="text-[10px] font-bold tracking-[0.18em] uppercase text-neutral-500 block">
            Execution Blueprint
          </span>
          <h3 className="text-xl sm:text-2xl font-black uppercase font-display text-neutral-950 tracking-tight">
            How Knowledge Swapping Works
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
          {/* Step 1 */}
          <div className="p-6 sm:p-7 rounded-[26px] bg-[#dedad1]/70 hover:bg-[#dedad1]/85 backdrop-blur-md border border-black/[0.06] shadow-xs flex flex-col justify-between transition-all duration-200 group text-left">
            <div>
              <div className="flex items-center justify-between mb-6">
                <span className="text-xs font-black tracking-widest text-neutral-950 font-display px-2.5 py-1 rounded-full bg-white/70 border border-black/5">
                  01
                </span>
                <span className="text-[10px] font-bold tracking-wider uppercase text-neutral-600">
                  Profile Listing
                </span>
              </div>
              <h4 className="text-lg sm:text-xl font-bold text-neutral-950 font-display mb-2">
                List What You Excel At
              </h4>
              <p className="text-xs sm:text-sm text-neutral-700 leading-relaxed font-medium">
                Add skills you can teach and skills you want to learn. Set your proficiency level, availability, and preferred learning goals.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-black/10 flex items-center justify-between text-[11px] font-semibold text-neutral-800">
              <span>Verified Campus Roster</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
          </div>

          {/* Step 2 */}
          <div className="p-6 sm:p-7 rounded-[26px] bg-[#dedad1]/70 hover:bg-[#dedad1]/85 backdrop-blur-md border border-black/[0.06] shadow-xs flex flex-col justify-between transition-all duration-200 group text-left">
            <div>
              <div className="flex items-center justify-between mb-6">
                <span className="text-xs font-black tracking-widest text-neutral-950 font-display px-2.5 py-1 rounded-full bg-white/70 border border-black/5">
                  02
                </span>
                <span className="text-[10px] font-bold tracking-wider uppercase text-neutral-600">
                  AI Matchmaking
                </span>
              </div>
              <h4 className="text-lg sm:text-xl font-bold text-neutral-950 font-display mb-2">
                AI Semantic Discovery
              </h4>
              <p className="text-xs sm:text-sm text-neutral-700 leading-relaxed font-medium">
                Our recommendation engine uses dense semantic embeddings to pair you with classmates who want what you teach and can teach what you need.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-black/10 flex items-center justify-between text-[11px] font-semibold text-neutral-800">
              <span>Reciprocal Similarity</span>
              <Repeat className="w-4 h-4 text-blue-600" />
            </div>
          </div>

          {/* Step 3 */}
          <div className="p-6 sm:p-7 rounded-[26px] bg-[#dedad1]/70 hover:bg-[#dedad1]/85 backdrop-blur-md border border-black/[0.06] shadow-xs flex flex-col justify-between transition-all duration-200 group text-left">
            <div>
              <div className="flex items-center justify-between mb-6">
                <span className="text-xs font-black tracking-widest text-neutral-950 font-display px-2.5 py-1 rounded-full bg-white/70 border border-black/5">
                  03
                </span>
                <span className="text-[10px] font-bold tracking-wider uppercase text-neutral-600">
                  Execution & Karma
                </span>
              </div>
              <h4 className="text-lg sm:text-xl font-bold text-neutral-950 font-display mb-2">
                Chat, Meet & Level Up
              </h4>
              <p className="text-xs sm:text-sm text-neutral-700 leading-relaxed font-medium">
                Coordinate in campus libraries, labs, or via video calls. Confirm completed sessions and earn verified peer reviews and karma points.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-black/10 flex items-center justify-between text-[11px] font-semibold text-neutral-800">
              <span>Reputation & Badges</span>
              <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
            </div>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* 3. VERIFIED PEER EXCHANGE SHOWCASE (HORIZONTAL SCROLL)   */}
      {/* ======================================================== */}
      <div id="partnerships" className="py-12 border-b border-black/[0.08]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 text-left">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold tracking-[0.18em] uppercase text-neutral-500 block">
                Active Campus Listings
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-neutral-900 text-white">
                {filteredStudents.length} Available
              </span>
            </div>
            <h3 className="text-xl sm:text-2xl font-black uppercase font-display text-neutral-950 tracking-tight">
              Featured Skill Partnerships
            </h3>
          </div>

          {/* Category Filter Pills & Left/Right Arrows */}
          <div className="flex items-center gap-3">
            {/* Category Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full no-scrollbar">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setActiveCategory(cat.id);
                    if (scrollContainerRef.current) {
                      scrollContainerRef.current.scrollTo({ left: 0, behavior: 'smooth' });
                    }
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold tracking-wide whitespace-nowrap transition-all duration-200 ${
                    activeCategory === cat.id
                      ? 'bg-black text-white shadow-xs'
                      : 'bg-[#dedad1]/80 backdrop-blur-sm text-neutral-800 hover:bg-[#d8d3c9] border border-black/5'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Navigation Arrows */}
            <div className="hidden sm:flex items-center gap-1.5 shrink-0 pl-2 border-l border-black/10">
              <button
                type="button"
                onClick={() => scrollHorizontally('left')}
                disabled={!canScrollLeft}
                aria-label="Scroll listings left"
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                  canScrollLeft
                    ? 'bg-black text-white hover:bg-neutral-800 shadow-xs cursor-pointer active:scale-95'
                    : 'bg-black/10 text-neutral-400 border border-black/5 cursor-not-allowed opacity-40'
                }`}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollHorizontally('right')}
                disabled={!canScrollRight}
                aria-label="Scroll listings right"
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                  canScrollRight
                    ? 'bg-black text-white hover:bg-neutral-800 shadow-xs cursor-pointer active:scale-95'
                    : 'bg-black/10 text-neutral-400 border border-black/5 cursor-not-allowed opacity-40'
                }`}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Horizontal Scroll Track Wrapper with soft fade masks */}
        <div className="relative">
          {/* Left Fade Mask */}
          {canScrollLeft && (
            <div className="pointer-events-none absolute left-0 top-0 bottom-4 w-12 bg-gradient-to-r from-[#ebe8e2] to-transparent z-10 transition-opacity duration-300" />
          )}

          {/* Right Fade Mask */}
          {canScrollRight && (
            <div className="pointer-events-none absolute right-0 top-0 bottom-4 w-12 bg-gradient-to-l from-[#ebe8e2] to-transparent z-10 transition-opacity duration-300" />
          )}

          {/* Horizontal Scroll Container */}
          <div
            ref={scrollContainerRef}
            onMouseDown={handleMouseDown}
            onMouseLeave={handleMouseUpOrLeave}
            onMouseUp={handleMouseUpOrLeave}
            onMouseMove={handleMouseMove}
            className={`flex items-stretch gap-4 sm:gap-5 overflow-x-auto pb-4 pt-1 snap-x snap-mandatory no-scrollbar select-none ${
              isMouseDown ? 'cursor-grabbing' : 'cursor-grab'
            }`}
            style={{
              WebkitOverflowScrolling: 'touch',
              scrollbarWidth: 'none',
            }}
          >
            {filteredStudents.map((item) => (
              <div
                key={item.id}
                className="w-[300px] sm:w-[340px] md:w-[360px] shrink-0 snap-start p-5 sm:p-6 rounded-[24px] bg-[#dedad1]/85 backdrop-blur-md hover:bg-[#dedad1]/95 border border-black/[0.06] shadow-xs flex flex-col justify-between transition-all duration-200 text-left group"
              >
                <div>
                  {/* Student Bio Row */}
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold ${item.avatarBg}`}
                      >
                        {item.initials}
                      </div>
                      <div>
                        <div className="text-xs font-bold text-neutral-950 leading-tight">
                          {item.name}
                        </div>
                        <div className="text-[10px] text-neutral-600 font-medium">
                          {item.department} • {item.year}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 text-[11px] font-bold text-neutral-900 bg-white/90 px-2 py-0.5 rounded-full border border-black/5 shadow-2xs">
                      <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                      <span>{item.rating}</span>
                    </div>
                  </div>

                  {/* Discipline / Category Spec Tag matching Hero */}
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-blue-600 mb-2">
                    <Sparkles className="w-3 h-3 text-blue-600" />
                    <span>{item.category} Exchange</span>
                  </div>

                  {/* Reciprocal Exchange Spec (uses exact hero surface color #ebe8e2 with blur) */}
                  <div className="space-y-2.5 my-2 p-3.5 rounded-2xl bg-[#ebe8e2]/80 backdrop-blur-sm border border-black/[0.06] shadow-2xs">
                    <div>
                      <span className="text-[9px] font-bold uppercase tracking-wider text-neutral-500 block">
                        Offers To Teach
                      </span>
                      <span className="text-xs font-bold text-neutral-950 block mt-0.5">
                        {item.teaches}
                      </span>
                      <p className="text-[11px] text-neutral-600 leading-snug mt-1 font-medium">
                        {item.teachesDesc}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-black/[0.08] flex items-center justify-between">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-neutral-500">
                        Looking To Learn
                      </span>
                      <span className="text-[11px] font-bold text-neutral-900 bg-white/80 px-2 py-0.5 rounded border border-black/5">
                        {item.wants}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Bottom Action */}
                <div className="pt-3 border-t border-black/10 flex items-center justify-between">
                  <span className="text-[10px] font-bold text-emerald-600 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{item.status}</span>
                  </span>
                  <Link
                    to={isAuthenticated ? '/student/requests/new' : '/login'}
                    onClick={(e) => {
                      if (draggedDistance > 8) e.preventDefault();
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-black text-white hover:bg-neutral-800 text-[11px] font-semibold transition-all group-hover:scale-105 shadow-2xs"
                  >
                    <span>Propose Swap</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Scroll helper hint & mobile arrows */}
        <div className="flex items-center justify-between mt-3 text-[11px] text-neutral-500">
          <span className="hidden sm:inline">
            Drag or scroll horizontally to browse partnerships
          </span>
          <span className="sm:hidden">
            Swipe left/right to browse listings
          </span>
          <div className="sm:hidden flex items-center gap-1">
            <button
              type="button"
              onClick={() => scrollHorizontally('left')}
              disabled={!canScrollLeft}
              className={`p-1.5 rounded-full ${
                canScrollLeft ? 'bg-black text-white' : 'bg-black/10 text-neutral-400 opacity-40'
              }`}
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => scrollHorizontally('right')}
              disabled={!canScrollRight}
              className={`p-1.5 rounded-full ${
                canScrollRight ? 'bg-black text-white' : 'bg-black/10 text-neutral-400 opacity-40'
              }`}
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* View All Skills Link */}
        <div className="mt-8 text-center">
          <Link
            to="/discover"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-neutral-900/30 text-neutral-900 text-xs font-semibold hover:border-black hover:bg-black/5 transition-all duration-200"
          >
            <span>Browse Full Campus Catalog (50+ Skills)</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* ======================================================== */}
      {/* 4. CAMPUS TRUST & INSTITUTIONAL GOVERNANCE               */}
      {/* ======================================================== */}
      <div className="py-12 border-b border-black/[0.08]">
        <div className="text-left mb-8 space-y-1">
          <span className="text-[10px] font-bold tracking-[0.18em] uppercase text-neutral-500 block">
            Security & Governance
          </span>
          <h3 className="text-xl sm:text-2xl font-black uppercase font-display text-neutral-950 tracking-tight">
            Built Strictly For Verified Campuses
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-[#dedad1]/70 backdrop-blur-md border border-black/[0.05] text-left space-y-2">
            <div className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <h5 className="text-sm font-bold text-neutral-950">.EDU Domain Verification</h5>
            <p className="text-xs text-neutral-600 leading-relaxed font-medium">
              Only verified university emails can register, ensuring a safe, familiar community.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-[#dedad1]/70 backdrop-blur-md border border-black/[0.05] text-left space-y-2">
            <div className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center">
              <Repeat className="w-4 h-4" />
            </div>
            <h5 className="text-sm font-bold text-neutral-950">Zero Commission</h5>
            <p className="text-xs text-neutral-600 leading-relaxed font-medium">
              No paid listings or paywalls. Every swap is 100% reciprocal student-to-student.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-[#dedad1]/70 backdrop-blur-md border border-black/[0.05] text-left space-y-2">
            <div className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center">
              <Lock className="w-4 h-4" />
            </div>
            <h5 className="text-sm font-bold text-neutral-950">Private Real-Time Chat</h5>
            <p className="text-xs text-neutral-600 leading-relaxed font-medium">
              Socket.IO chat unlocks strictly after mutual swap acceptance for safety.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-[#dedad1]/70 backdrop-blur-md border border-black/[0.05] text-left space-y-2">
            <div className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center">
              <GraduationCap className="w-4 h-4" />
            </div>
            <h5 className="text-sm font-bold text-neutral-950">Karma & Honor Code</h5>
            <p className="text-xs text-neutral-600 leading-relaxed font-medium">
              Disciplinary moderation, feedback reviews, and karma scores protect campus trust.
            </p>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* 5. CALL TO ACTION BLOCK (Matching Hero Style)            */}
      {/* ======================================================== */}
      <div className="my-12 p-8 sm:p-12 lg:p-16 rounded-[32px] sm:rounded-[38px] bg-[#dedad1]/75 backdrop-blur-md border border-black/[0.06] shadow-sm flex flex-col items-center text-center space-y-6">
        <span className="px-3.5 py-1 rounded-full bg-black text-white text-[10px] font-bold tracking-[0.16em] uppercase">
          Apex Institute of Technology
        </span>

        <h3 className="text-2xl sm:text-4xl lg:text-5xl font-black uppercase tracking-tight font-display text-neutral-950 max-w-3xl leading-tight">
          Ready to swap knowledge with your classmates?
        </h3>

        <p className="text-sm sm:text-base text-neutral-700 max-w-xl font-medium leading-relaxed">
          Create your verified profile in 60 seconds, list your strongest skills, and start collaborating today.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            to={isAuthenticated ? portalPath : '/register'}
            className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-black text-white text-xs sm:text-sm font-semibold hover:bg-neutral-800 transition-all duration-200 shadow-sm hover:shadow-md hover:-translate-y-0.5"
          >
            <span>{isAuthenticated ? 'Go to Your Dashboard' : 'Join SkillSwap Free'}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/discover"
            className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full border border-neutral-900/40 text-neutral-950 text-xs sm:text-sm font-semibold hover:border-black hover:bg-black/5 transition-all duration-200"
          >
            <span>Explore Skills</span>
          </Link>
        </div>
      </div>

      {/* ======================================================== */}
      {/* 6. MINIMAL EDITORIAL FOOTER                              */}
      {/* ======================================================== */}
      <footer className="pt-6 pb-4 border-t border-black/[0.08] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-semibold text-neutral-600">
        <div className="flex items-center gap-2 text-neutral-950 font-display font-bold">
          <span className="text-base">skillswap</span>
          <span className="text-neutral-950 font-black">.</span>
          <span className="text-[10px] uppercase tracking-wider text-neutral-500 font-sans ml-1">
            Campus Edition
          </span>
        </div>

        <div className="flex items-center gap-6 text-[11px] uppercase tracking-wider">
          <Link to="/discover" className="hover:text-black transition-colors">
            Discover
          </Link>
          <Link to="/community" className="hover:text-black transition-colors">
            Campus Feed
          </Link>
          <Link to="/login" className="hover:text-black transition-colors">
            Sign In
          </Link>
          <Link to="/register" className="hover:text-black transition-colors">
            Register
          </Link>
        </div>

        <div className="text-[10px] text-neutral-500">
          © 2026 SkillSwap • Peer-to-Peer Knowledge Exchange
        </div>
      </footer>
    </div>
  );
}

export default EditorialShowcase;
