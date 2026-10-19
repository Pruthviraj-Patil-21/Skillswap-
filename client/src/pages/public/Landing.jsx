import React, { useState } from 'react';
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
  CheckCircle2,
  GraduationCap,
  Calendar,
  Star,
  Search,
  Zap,
  Lock,
  Layers,
  Award,
} from 'lucide-react';
import { Button } from '../../components/common/Button.jsx';
import { Badge } from '../../components/common/Badge.jsx';
import { Card } from '../../components/common/Card.jsx';
import { LiquidMetalButton } from '../../components/ui/LiquidMetalButton.jsx';
import { RollingText } from '../../components/ui/RollingText.jsx';
import { ImageTrail } from '../../components/ui/ImageTrail.jsx';
import { LightswindGlowCard } from '../../components/ui/LightswindGlowCard.jsx';
import { AnimatedBackground } from '../../components/ui/AnimatedBackground.jsx';
import { MarqueeTicker } from '../../components/ui/MarqueeTicker.jsx';

const POPULAR_SKILLS = [
  { name: 'React', category: 'Frontend Development' },
  { name: 'Python', category: 'Programming Languages' },
  { name: 'TypeScript', category: 'Programming Languages' },
  { name: 'Next.js', category: 'Frontend Development' },
  { name: 'Figma', category: 'Design & Creative' },
  { name: 'Node.js', category: 'Backend Development' },
  { name: 'Flutter', category: 'Mobile Development' },
  { name: 'Docker', category: 'Cloud & DevOps' },
  { name: 'Data Structures and Algorithms', category: 'Academic & Engineering' },
  { name: 'Machine Learning', category: 'AI & Machine Learning' },
  { name: 'AWS', category: 'Cloud & DevOps' },
  { name: 'PostgreSQL', category: 'Data & Analytics' },
  { name: 'Cybersecurity', category: 'Cybersecurity' },
  { name: 'Git', category: 'Cloud & DevOps' },
];

export function Landing() {
  const [activeTab, setActiveTab] = useState('match');

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 selection:bg-brand-500 selection:text-white">
      {/* Hero Section with AnimatedBackground & ImageTrail */}
      <AnimatedBackground className="pt-12 pb-20 lg:pt-20 lg:pb-28 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            
            {/* Left Column: Headline, Supporting copy & CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-7 space-y-6 text-center lg:text-left"
            >
              {/* College exclusive banner */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/80 border border-brand-200/90 shadow-2xs backdrop-blur-md">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-brand-600"></span>
                </span>
                <span className="text-xs font-semibold text-brand-800 tracking-wide">
                  Exclusively for Apex Institute of Technology
                </span>
                <Badge variant="indigo" size="xs" className="hidden sm:inline-flex">
                  Campus Verified
                </Badge>
              </div>

              {/* Main Headline with Rolling Animation */}
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 tracking-tight leading-[1.15]">
                Learn Together. <br />
                <span className="bg-gradient-to-r from-brand-600 via-violet-600 to-indigo-600 bg-clip-text text-transparent">
                  Grow Together.
                </span>
              </h1>

              {/* Subtitle with dynamic kinetic rolling topics */}
              <p className="text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
                Connect with verified college peers to swap knowledge one-on-one. Master{' '}
                <RollingText
                  words={['React.js & Next', 'Python & Machine Learning', 'Figma & Product Design', 'Flutter Mobile', 'Cloud Architecture']}
                  className="font-bold text-slate-800"
                />{' '}
                with zero fees, zero paid listings, and zero subscriptions.
              </p>

              {/* Call to Actions featuring Vengeance-inspired LiquidMetalButton */}
              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-2">
                <Link to="/register" className="w-full sm:w-auto">
                  <LiquidMetalButton
                    size="lg"
                    icon={<ArrowRight className="w-4 h-4" />}
                    className="w-full sm:w-auto"
                  >
                    Get Started Free
                  </LiquidMetalButton>
                </Link>
                <a href="#how-it-works" className="w-full sm:w-auto">
                  <Button
                    variant="secondary"
                    size="lg"
                    className="w-full sm:w-auto text-base rounded-2xl border-slate-300 hover:border-slate-400 hover:bg-slate-100/80 shadow-xs"
                  >
                    Explore How It Works
                  </Button>
                </a>
              </div>

              {/* Trust Markers */}
              <div className="pt-6 border-t border-slate-200/80 flex flex-wrap items-center justify-center lg:justify-start gap-6 text-xs text-slate-500 font-medium">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>College Verified Students Only</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle className="w-4 h-4 text-brand-600" />
                  <span>Zero Fees or Paid Listings</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Brain className="w-4 h-4 text-violet-600" />
                  <span>AI Semantic Skill Matching</span>
                </div>
              </div>
            </motion.div>

            {/* Right Column: Hero Interactive Composition with Fancy Components ImageTrail */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-5 relative"
            >
              <ImageTrail
                threshold={50}
                className="relative mx-auto max-w-md p-3 rounded-3xl bg-gradient-to-b from-brand-100/40 via-violet-50/30 to-white/60 border border-brand-200/60 shadow-xl backdrop-blur-xs"
              >
                {/* Floating Skill Swap Card 1 (Priya Patel) */}
                <motion.div
                  whileHover={{ y: -4, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                  className="rounded-2xl border border-brand-100 bg-white p-5 shadow-card transform -rotate-1 transition-all"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-brand-600 to-indigo-500 text-white font-bold flex items-center justify-center shadow-xs">
                        P
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h4 className="text-sm font-bold text-slate-900">Priya Patel</h4>
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                        </div>
                        <p className="text-xs text-slate-500">IT • 4th Year • Apex Institute of Technology</p>
                      </div>
                    </div>
                    <Badge variant="emerald" size="xs">
                      <Star className="w-3 h-3 fill-emerald-600 mr-0.5 inline" /> 5.0 Rating
                    </Badge>
                  </div>

                  <div className="mt-4 space-y-2">
                    <div>
                      <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                        Can Teach
                      </span>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        <Badge variant="indigo" size="xs">Flutter</Badge>
                        <Badge variant="indigo" size="xs">Android (Kotlin)</Badge>
                      </div>
                    </div>
                    <div>
                      <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                        Wants to Learn
                      </span>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        <Badge variant="violet" size="xs">React.js</Badge>
                        <Badge variant="sky" size="xs">AWS Cloud</Badge>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span className="text-brand-600 font-semibold flex items-center gap-1">
                      <Brain className="w-3.5 h-3.5 text-violet-600" /> 94% Semantic Match
                    </span>
                    <span className="font-semibold text-brand-600 flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                      Swap Skills →
                    </span>
                  </div>
                </motion.div>

                {/* Floating Skill Swap Card 2 (Rohit Verma) */}
                <motion.div
                  whileHover={{ y: -4, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                  className="mt-3.5 rounded-2xl border border-slate-200/90 bg-white/95 p-5 shadow-card transform rotate-2 transition-all backdrop-blur-md"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-violet-600 to-purple-500 text-white font-bold flex items-center justify-center shadow-xs">
                        R
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h4 className="text-sm font-bold text-slate-900">Rohit Verma</h4>
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                        </div>
                        <p className="text-xs text-slate-500">Design & Media • 2nd Year</p>
                      </div>
                    </div>
                    <Badge variant="emerald" size="xs">
                      <Star className="w-3 h-3 fill-emerald-600 mr-0.5 inline" /> 4.8 Rating
                    </Badge>
                  </div>

                  <div className="mt-3 space-y-2">
                    <div>
                      <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                        Can Teach
                      </span>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        <Badge variant="violet" size="xs">Figma UI/UX</Badge>
                        <Badge variant="violet" size="xs">Wireframing</Badge>
                      </div>
                    </div>
                    <div>
                      <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                        Wants to Learn
                      </span>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        <Badge variant="indigo" size="xs">Frontend Web Dev</Badge>
                      </div>
                    </div>
                  </div>
                </motion.div>

                {/* Subtle Interactive Instruction */}
                <div className="mt-2 text-center">
                  <span className="text-[11px] font-medium text-slate-400 tracking-wide">
                    ✨ Hover across canvas to reveal live skill badges
                  </span>
                </div>
              </ImageTrail>
            </motion.div>
          </div>
        </div>
      </AnimatedBackground>

      {/* Marquee Ticker Section (Lightswind / Magic UI) */}
      <section className="py-4 bg-white border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <span className="hidden sm:inline-block text-xs font-bold text-slate-400 uppercase tracking-wider whitespace-nowrap">
              Trending on Campus:
            </span>
            <MarqueeTicker items={POPULAR_SKILLS} speed="normal" />
          </div>
        </div>
      </section>

      {/* How SkillSwap Works Section with Staggered Cards */}
      <section id="how-it-works" className="py-20 sm:py-28 bg-slate-50 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <Badge variant="violet">Simple 3-Step Process</Badge>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              How SkillSwap Campus Works
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Start trading knowledge with verified students in under three minutes.
            </p>
          </div>

          <div className="mt-14 grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Step 1 */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              <LightswindGlowCard className="text-center h-full">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-600 text-white font-black text-lg flex items-center justify-center mx-auto shadow-md shadow-brand-500/25 mb-4">
                  1
                </div>
                <h3 className="text-lg font-bold text-slate-900">List Your Skills</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Add skills you can teach and skills you want to learn, along with your proficiency level and campus availability.
                </p>
              </LightswindGlowCard>
            </motion.div>

            {/* Step 2 */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <LightswindGlowCard className="text-center h-full">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-violet-600 to-purple-600 text-white font-black text-lg flex items-center justify-center mx-auto shadow-md shadow-violet-500/25 mb-4">
                  2
                </div>
                <h3 className="text-lg font-bold text-slate-900">Match & Request</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Discover matching peers through AI semantic recommendations or category filters. Send a tailored swap request.
                </p>
              </LightswindGlowCard>
            </motion.div>

            {/* Step 3 */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.3 }}
            >
              <LightswindGlowCard className="text-center h-full">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-600 text-white font-black text-lg flex items-center justify-center mx-auto shadow-md shadow-emerald-500/25 mb-4">
                  3
                </div>
                <h3 className="text-lg font-bold text-slate-900">Chat & Coordinate</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Once accepted, chat unlocks privately. Coordinate meeting times (campus library or link), complete the session, and confirm reciprocal reviews.
                </p>
              </LightswindGlowCard>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Core Features Section (Lightswind-inspired spotlight cards) */}
      <section id="features" className="py-20 sm:py-28 bg-white border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto space-y-4">
            <Badge variant="indigo">Campus Features</Badge>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              Built specifically for how college students learn
            </h2>
            <p className="text-base text-slate-600">
              No generic tutors or expensive paywalls. Peer learning is direct, reciprocal, and verified.
            </p>
          </div>

          <div className="mt-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: 0.1 }}
            >
              <LightswindGlowCard className="h-full">
                <div className="w-11 h-11 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center mb-4">
                  <Brain className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-slate-900">AI Peer Recommendations</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Enter what you want to learn. Dense semantic vector embeddings find peers offering relevant skills with complementary match explanations.
                </p>
              </LightswindGlowCard>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: 0.2 }}
            >
              <LightswindGlowCard className="h-full">
                <div className="w-11 h-11 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center mb-4">
                  <Repeat className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-slate-900">Direct Skill Exchanges</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Structured lifecycle (Pending, Accepted, Completed). Reciprocal swaps ensure both students gain knowledge without financial barriers.
                </p>
              </LightswindGlowCard>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: 0.3 }}
            >
              <LightswindGlowCard className="h-full">
                <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
                  <MessageSquare className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-slate-900">Private Real-time Chat</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Unlocked strictly after an exchange request is accepted. Coordinate meeting times, swap notes, and share resources securely via Socket.IO.
                </p>
              </LightswindGlowCard>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: 0.4 }}
            >
              <LightswindGlowCard className="h-full">
                <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-4">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-slate-900">Verified Campus Community</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Every account is authenticated with college credentials. Administrative moderation and audit logs protect the campus honor code.
                </p>
              </LightswindGlowCard>
            </motion.div>
          </div>
        </div>
      </section>

      {/* AI Semantic Matching Deep Dive */}
      <section className="py-20 bg-slate-900 text-white relative overflow-hidden">
        {/* Glow ambient background */}
        <div className="pointer-events-none absolute -top-40 right-10 w-96 h-96 bg-brand-500/20 rounded-full blur-[120px]" />
        <div className="pointer-events-none absolute -bottom-40 left-10 w-96 h-96 bg-violet-500/20 rounded-full blur-[120px]" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-5">
              <Badge variant="indigo" className="bg-brand-950 text-brand-300 border-brand-700">
                <Sparkles className="w-3.5 h-3.5 mr-1 text-brand-400 inline" />
                Semantic AI Architecture
              </Badge>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight">
                Peer recommendations that understand context, not just keywords
              </h2>
              <p className="text-slate-300 text-base leading-relaxed">
                Whether you search for <em>"build mobile apps with state management"</em> or <em>"deploy docker microservices"</em>, our multi-factor scoring formula evaluates two-way complementarity, karma reviews, and department affinity.
              </p>
              <ul className="space-y-3 pt-2 text-sm text-slate-300">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Two-Way Complementarity: Priority for peers who want what you teach</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Privacy-First: Automatic PII & token sanitization before vectorization</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Configurable Engine: Google Gemini, OpenAI, or zero-cost local vectorizer</span>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-2xl border border-slate-700/80 bg-slate-800/80 p-6 backdrop-blur-md shadow-2xl space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-700 text-xs text-slate-400 font-mono">
                  <span>Recommendation Pipeline</span>
                  <span className="text-emerald-400 flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                    Formula: Active
                  </span>
                </div>
                <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-700 font-mono text-xs text-slate-300 space-y-2">
                  <p className="text-brand-300 font-bold">// Multi-Factor Candidate Ranking</p>
                  <p className="text-slate-400">Score = (Relevance × 0.50 + TwoWayReciprocity × 0.25 + Karma × 0.12 + Activity × 0.05 + Dept × 0.05) × ProficiencyMultiplier</p>
                </div>
                <div className="grid grid-cols-2 gap-3 text-center">
                  <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-700/70">
                    <span className="text-xl font-bold text-brand-400">128-D</span>
                    <p className="text-xs text-slate-400 mt-1">Normalized Vector Space</p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-700/70">
                    <span className="text-xl font-bold text-violet-400">100% Free</span>
                    <p className="text-xs text-slate-400 mt-1">Student Community Driven</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Final Call to Action Section with LiquidMetal CTA */}
      <section className="py-20 bg-gradient-to-tr from-brand-700 via-brand-600 to-indigo-800 text-white relative overflow-hidden">
        {/* Subtle decorative circles */}
        <div className="pointer-events-none absolute -top-20 -left-20 w-80 h-80 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-20 -right-20 w-80 h-80 rounded-full bg-violet-400/20 blur-2xl" />

        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6 relative z-10">
          <Badge variant="indigo" className="bg-white/10 text-white border-white/20">
            Join The Campus Exchange
          </Badge>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
            Ready to expand your skills this semester?
          </h2>
          <p className="text-base sm:text-lg text-brand-100 max-w-xl mx-auto leading-relaxed">
            Join verified Apex Institute of Technology students who are already sharing knowledge and leveling up together.
          </p>
          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/register">
              <LiquidMetalButton size="lg" className="w-full sm:w-auto shadow-2xl">
                Create Your Free Account
              </LiquidMetalButton>
            </Link>
            <Link to="/discover">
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
