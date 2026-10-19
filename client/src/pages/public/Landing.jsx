import React from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Brain,
  MessageSquare,
  Users,
  Repeat,
  CheckCircle,
  GraduationCap,
  Calendar,
  Star,
} from 'lucide-react';
import { Button } from '../../components/common/Button.jsx';
import { Badge } from '../../components/common/Badge.jsx';
import { Card } from '../../components/common/Card.jsx';

export function Landing() {
  return (
    <div className="flex flex-col min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 lg:pt-20 lg:pb-28 bg-gradient-to-b from-brand-50/50 via-white to-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Column */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-50 border border-brand-200 text-brand-700 text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5 text-brand-600" />
                <span>Exclusively for Apex Institute of Technology</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 tracking-tight leading-tight">
                Learn Together. <br />
                <span className="text-brand-600">Grow Together.</span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
                Connect with fellow campus students to swap skills one-on-one. Teach what you excel at, learn what you're passionate about, and build real peer relationships—completely free.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 pt-2">
                <Link to="/register" className="w-full sm:w-auto">
                  <Button variant="primary" size="lg" className="w-full sm:w-auto gap-2 text-base px-6">
                    Get Started Free
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
                <a href="#how-it-works" className="w-full sm:w-auto">
                  <Button variant="secondary" size="lg" className="w-full sm:w-auto text-base">
                    Explore How It Works
                  </Button>
                </a>
              </div>

              {/* Trust markers */}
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
            </div>

            {/* Right Column: Interactive Card Showcase */}
            <div className="lg:col-span-5 relative">
              <div className="relative mx-auto max-w-md space-y-4">
                {/* Floating Skill Swap Card 1 */}
                <Card className="shadow-card border-brand-100 bg-white p-5 transform -rotate-1 hover:rotate-0 transition-transform">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-brand-100 text-brand-700 font-bold flex items-center justify-center">
                        P
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900">Priya Patel</h4>
                        <p className="text-xs text-slate-500">IT • 4th Year</p>
                      </div>
                    </div>
                    <Badge variant="emerald" size="xs">
                      ★ 5.0 Rating
                    </Badge>
                  </div>

                  <div className="mt-4 space-y-2">
                    <div>
                      <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">Can Teach</span>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        <Badge variant="indigo" size="xs">Flutter</Badge>
                        <Badge variant="indigo" size="xs">Android (Kotlin)</Badge>
                      </div>
                    </div>
                    <div>
                      <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">Wants to Learn</span>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        <Badge variant="violet" size="xs">React.js</Badge>
                        <Badge variant="sky" size="xs">AWS Cloud</Badge>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span className="text-brand-600 font-semibold flex items-center gap-1">
                      <Brain className="w-3.5 h-3.5" /> 94% Semantic Match
                    </span>
                    <span className="font-medium text-brand-600">Swap Skills →</span>
                  </div>
                </Card>

                {/* Floating Skill Swap Card 2 */}
                <Card className="shadow-card border-slate-200 bg-white p-5 transform rotate-2 hover:rotate-0 transition-transform">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-violet-100 text-violet-700 font-bold flex items-center justify-center">
                        R
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900">Rohit Verma</h4>
                        <p className="text-xs text-slate-500">Design & Media • 2nd Year</p>
                      </div>
                    </div>
                    <Badge variant="emerald" size="xs">
                      ★ 4.8 Rating
                    </Badge>
                  </div>

                  <div className="mt-4 space-y-2">
                    <div>
                      <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">Can Teach</span>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        <Badge variant="violet" size="xs">Figma UI/UX</Badge>
                        <Badge variant="violet" size="xs">Wireframing</Badge>
                      </div>
                    </div>
                    <div>
                      <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">Wants to Learn</span>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        <Badge variant="indigo" size="xs">Frontend Dev</Badge>
                      </div>
                    </div>
                  </div>
                </Card>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-16 sm:py-24 bg-white border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto space-y-4">
            <Badge variant="indigo">Campus Features</Badge>
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
              Built specifically for how college students learn
            </h2>
            <p className="text-base text-slate-600">
              No generic tutors or expensive paywalls. Peer learning is direct, reciprocal, and verified.
            </p>
          </div>

          <div className="mt-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="hover:border-brand-300">
              <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center mb-4">
                <Brain className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">AI Peer Recommendations</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Enter what you want to learn. Our semantic embedding model finds students offering relevant skills with complementary match explanations.
              </p>
            </Card>

            <Card className="hover:border-brand-300">
              <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center mb-4">
                <Repeat className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Direct Skill Exchanges</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Send structured requests specifying what you want to learn. Reciprocal swaps ensure both students gain valuable knowledge.
              </p>
            </Card>

            <Card className="hover:border-brand-300">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
                <MessageSquare className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Private Real-time Chat</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Unlocked only after an exchange request is accepted. Coordinate meeting times, swap notes, and share resources securely.
              </p>
            </Card>

            <Card className="hover:border-brand-300">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-4">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Verified Campus Community</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Every student account is tied to your college. Administrator moderation, reporting, and blocking protect the campus honor code.
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* How it Works Section */}
      <section id="how-it-works" className="py-16 sm:py-24 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <Badge variant="violet">Simple 3-Step Process</Badge>
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
              How SkillSwap Campus Works
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Start trading knowledge with fellow students in under three minutes.
            </p>
          </div>

          <div className="mt-14 grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-soft text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-brand-600 text-white font-black text-lg flex items-center justify-center mx-auto shadow-md shadow-brand-500/20">
                1
              </div>
              <h3 className="text-lg font-bold text-slate-900">List Your Skills</h3>
              <p className="text-sm text-slate-600">
                Add skills you can teach and skills you want to master, along with your proficiency level and campus availability.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-soft text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-violet-600 text-white font-black text-lg flex items-center justify-center mx-auto shadow-md shadow-violet-500/20">
                2
              </div>
              <h3 className="text-lg font-bold text-slate-900">Match & Request</h3>
              <p className="text-sm text-slate-600">
                Discover matching peers through AI recommendations or search. Send an exchange request with a friendly introduction.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-soft text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white font-black text-lg flex items-center justify-center mx-auto shadow-md shadow-emerald-500/20">
                3
              </div>
              <h3 className="text-lg font-bold text-slate-900">Chat & Coordinate</h3>
              <p className="text-sm text-slate-600">
                Once accepted, chat privately to decide where and when to meet (campus library, lab, or video link). Confirm and leave reviews!
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 bg-brand-700 text-white relative overflow-hidden">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6 relative z-10">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Ready to expand your skills this semester?
          </h2>
          <p className="text-base text-brand-100 max-w-xl mx-auto">
            Join hundreds of Apex Institute of Technology students who are already sharing knowledge and leveling up together.
          </p>
          <div className="pt-2">
            <Link to="/register">
              <Button variant="secondary" size="lg" className="bg-white text-brand-700 hover:bg-brand-50 font-bold px-8">
                Create Your Free Account
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
