import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, useInView } from 'framer-motion';
import {
  RiBrainLine, RiTimeLine, RiUserFollowLine, RiBarChartLine,
  RiTranslate2, RiUploadCloud2Line, RiArrowRightLine, RiPlayCircleLine,
  RiCheckLine, RiStarLine, RiShieldCheckLine, RiRocketLine,
} from 'react-icons/ri';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';

const features = [
  {
    icon: RiBrainLine,
    title: 'AI Meeting Summary',
    description: 'Get intelligent executive summaries, key decisions, and action items generated automatically from your meetings.',
    color: 'from-indigo-500 to-indigo-600',
    glow: 'group-hover:shadow-indigo-500/20',
  },
  {
    icon: RiTimeLine,
    title: 'Timeline Replay',
    description: 'Navigate your meeting by topic. Click any section to jump directly to that moment in the recording.',
    color: 'from-purple-500 to-purple-600',
    glow: 'group-hover:shadow-purple-500/20',
  },
  {
    icon: RiUserFollowLine,
    title: 'Smart Attendance',
    description: 'Automatic attendance tracking with speaking time, participation scores, and engagement analytics.',
    color: 'from-blue-500 to-blue-600',
    glow: 'group-hover:shadow-blue-500/20',
  },
  {
    icon: RiBarChartLine,
    title: 'AI Dashboard',
    description: 'Beautiful charts and analytics showing meeting productivity, topic distribution, and team engagement.',
    color: 'from-teal-500 to-teal-600',
    glow: 'group-hover:shadow-teal-500/20',
  },
  {
    icon: RiTranslate2,
    title: 'Multi-language Translation',
    description: 'Translate meeting summaries and transcripts into Tamil, Hindi, Telugu, Malayalam, Kannada and more.',
    color: 'from-green-500 to-green-600',
    glow: 'group-hover:shadow-green-500/20',
  },
  {
    icon: RiUploadCloud2Line,
    title: 'Upload Existing Recordings',
    description: 'Upload recordings from Zoom, Google Meet, Teams, or Webex and get the same AI-powered insights.',
    color: 'from-orange-500 to-orange-600',
    glow: 'group-hover:shadow-orange-500/20',
  },
];

const stats = [
  { value: '10x', label: 'Faster Meeting Review' },
  { value: '98%', label: 'Transcription Accuracy' },
  { value: '6+', label: 'Languages Supported' },
  { value: '5min', label: 'Average Processing Time' },
];

const testimonials = [
  {
    name: 'Priya Sharma',
    role: 'Product Manager, TechCorp',
    text: 'MeetWise AI has completely transformed how our team handles meeting follow-ups. The summaries are incredibly accurate.',
    avatar: 'PS',
    color: 'bg-indigo-500',
  },
  {
    name: 'Rahul Kumar',
    role: 'Engineering Lead, StartupX',
    text: 'The Timeline Replay feature alone is worth it. I can jump to any discussion topic in seconds instead of scrubbing through hours.',
    avatar: 'RK',
    color: 'bg-purple-500',
  },
  {
    name: 'Meera Nair',
    role: 'CEO, InnovateLabs',
    text: 'We use the multi-language translation daily. Our pan-India team can now access meeting summaries in their preferred language.',
    avatar: 'MN',
    color: 'bg-teal-500',
  },
];

function FadeIn({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-80px' });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 30 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.6, delay, ease: 'easeOut' }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export default function HomePage() {
  return (
    <div className="min-h-screen bg-dark-bg">
      <Navbar />

      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-16">
        {/* Background effects */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl animate-pulse-slow" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse-slow" style={{ animationDelay: '1s' }} />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-indigo-500/3 rounded-full blur-3xl" />
          {/* Grid pattern */}
          <div className="absolute inset-0 opacity-[0.03]" style={{
            backgroundImage: 'linear-gradient(rgba(99,102,241,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.5) 1px, transparent 1px)',
            backgroundSize: '50px 50px',
          }} />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass border border-indigo-500/30 text-indigo-300 text-sm font-medium mb-8"
          >
            <RiRocketLine className="text-indigo-400" />
            Powered by Google Gemini & OpenAI Whisper
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="text-5xl sm:text-6xl lg:text-7xl font-bold text-white mb-6 leading-tight"
          >
            Transform Your
            <br />
            <span className="gradient-text">Meetings with AI</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="text-xl text-gray-400 max-w-2xl mx-auto mb-10 leading-relaxed"
          >
            Automatic summaries, smart attendance tracking, timeline replay, and multi-language translation — all powered by cutting-edge AI.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.3 }}
            className="flex flex-col sm:flex-row gap-4 justify-center items-center"
          >
            <Link
              to="/register"
              className="btn-gradient text-white font-bold px-8 py-4 rounded-2xl text-lg flex items-center gap-2 shadow-lg shadow-indigo-500/20"
            >
              Get Started Free <RiArrowRightLine />
            </Link>
            <a
              href="#features"
              className="flex items-center gap-2 text-gray-300 hover:text-white font-semibold px-6 py-4 rounded-2xl border border-white/10 hover:bg-white/5 transition-all"
            >
              <RiPlayCircleLine className="text-indigo-400 text-xl" /> Watch Demo
            </a>
          </motion.div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.5 }}
            className="grid grid-cols-2 sm:grid-cols-4 gap-6 max-w-3xl mx-auto mt-20"
          >
            {stats.map((stat) => (
              <div key={stat.label} className="glass rounded-2xl p-5 border border-white/5">
                <p className="text-3xl font-bold gradient-text">{stat.value}</p>
                <p className="text-gray-400 text-sm mt-1">{stat.label}</p>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-24 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <FadeIn className="text-center mb-16">
            <span className="text-indigo-400 font-semibold text-sm uppercase tracking-wider">Features</span>
            <h2 className="text-4xl sm:text-5xl font-bold text-white mt-3 mb-4">Everything You Need</h2>
            <p className="text-gray-400 text-lg max-w-xl mx-auto">
              A complete AI-powered meeting intelligence platform built for modern teams.
            </p>
          </FadeIn>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, i) => {
              const Icon = feature.icon;
              return (
                <FadeIn key={feature.title} delay={i * 0.08}>
                  <div className={`group bg-dark-card border border-dark-border rounded-2xl p-6 card-hover h-full ${feature.glow} hover:shadow-xl transition-all duration-300`}>
                    <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${feature.color} flex items-center justify-center mb-4 shadow-lg`}>
                      <Icon className="text-white text-2xl" />
                    </div>
                    <h3 className="text-white font-bold text-lg mb-2">{feature.title}</h3>
                    <p className="text-gray-400 text-sm leading-relaxed">{feature.description}</p>
                  </div>
                </FadeIn>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-24 bg-dark-card/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <FadeIn className="text-center mb-16">
            <span className="text-purple-400 font-semibold text-sm uppercase tracking-wider">Workflow</span>
            <h2 className="text-4xl sm:text-5xl font-bold text-white mt-3 mb-4">How It Works</h2>
            <p className="text-gray-400 text-lg max-w-xl mx-auto">
              From meeting to insights in minutes — fully automated.
            </p>
          </FadeIn>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { step: '01', title: 'Host or Upload', desc: 'Start a new meeting on our platform or upload an existing recording from Zoom, Meet, or Teams.', icon: RiUploadCloud2Line },
              { step: '02', title: 'AI Processing', desc: 'Our multi-agent AI pipeline transcribes, analyzes, and extracts insights using Whisper and Gemini.', icon: RiBrainLine },
              { step: '03', title: 'Get Insights', desc: 'View summaries, timelines, attendance, tasks, and analytics. Download reports in multiple formats.', icon: RiBarChartLine },
            ].map((item, i) => {
              const Icon = item.icon;
              return (
                <FadeIn key={item.step} delay={i * 0.15}>
                  <div className="relative">
                    {i < 2 && (
                      <div className="hidden md:block absolute top-8 left-full w-full h-0.5 bg-gradient-to-r from-indigo-500/50 to-transparent z-0" style={{ width: 'calc(100% - 2rem)' }} />
                    )}
                    <div className="glass rounded-2xl p-8 border border-white/5 relative z-10">
                      <div className="flex items-center gap-4 mb-4">
                        <span className="text-5xl font-black gradient-text opacity-30">{item.step}</span>
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
                          <Icon className="text-white text-2xl" />
                        </div>
                      </div>
                      <h3 className="text-white font-bold text-xl mb-2">{item.title}</h3>
                      <p className="text-gray-400 text-sm leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                </FadeIn>
              );
            })}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <FadeIn className="text-center mb-16">
            <span className="text-green-400 font-semibold text-sm uppercase tracking-wider">Testimonials</span>
            <h2 className="text-4xl sm:text-5xl font-bold text-white mt-3">Loved by Teams</h2>
          </FadeIn>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.map((t, i) => (
              <FadeIn key={t.name} delay={i * 0.1}>
                <div className="bg-dark-card border border-dark-border rounded-2xl p-6 h-full flex flex-col">
                  <div className="flex mb-3">
                    {Array.from({ length: 5 }).map((_, j) => (
                      <RiStarLine key={j} className="text-yellow-400 text-sm" />
                    ))}
                  </div>
                  <p className="text-gray-300 text-sm leading-relaxed flex-1">"{t.text}"</p>
                  <div className="flex items-center gap-3 mt-4 pt-4 border-t border-white/5">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold ${t.color}`}>
                      {t.avatar}
                    </div>
                    <div>
                      <p className="text-white font-semibold text-sm">{t.name}</p>
                      <p className="text-gray-400 text-xs">{t.role}</p>
                    </div>
                  </div>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="py-24 bg-dark-card/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <FadeIn>
              <span className="text-indigo-400 font-semibold text-sm uppercase tracking-wider">About</span>
              <h2 className="text-4xl sm:text-5xl font-bold text-white mt-3 mb-6">Built for the Future of Work</h2>
              <p className="text-gray-400 leading-relaxed mb-6">
                MeetWise AI combines state-of-the-art speech recognition with large language models to give your team unprecedented visibility into every meeting.
              </p>
              <p className="text-gray-400 leading-relaxed mb-8">
                Whether you're a startup or an enterprise, our platform scales with your needs and supports teams across India with multi-language capabilities.
              </p>
              <div className="space-y-3">
                {['Enterprise-grade security', 'Multi-language support (6+ languages)', 'Works with all major meeting platforms', 'Exports to PDF, CSV, and more'].map((item) => (
                  <div key={item} className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-full bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center flex-shrink-0">
                      <RiCheckLine className="text-indigo-400 text-xs" />
                    </div>
                    <span className="text-gray-300 text-sm">{item}</span>
                  </div>
                ))}
              </div>
            </FadeIn>
            <FadeIn delay={0.2}>
              <div className="relative">
                <div className="glass rounded-3xl p-8 border border-indigo-500/20">
                  <div className="flex items-center gap-3 mb-6">
                    <RiShieldCheckLine className="text-indigo-400 text-2xl" />
                    <span className="text-white font-bold text-lg">Our AI Pipeline</span>
                  </div>
                  <div className="space-y-3">
                    {[
                      { label: 'Speech-to-Text (Whisper)', value: 98 },
                      { label: 'Topic Detection', value: 94 },
                      { label: 'Summary Quality', value: 96 },
                      { label: 'Task Extraction', value: 91 },
                    ].map((item) => (
                      <div key={item.label}>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="text-gray-400">{item.label}</span>
                          <span className="text-white font-medium">{item.value}%</span>
                        </div>
                        <div className="h-2 bg-dark-border rounded-full overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            whileInView={{ width: `${item.value}%` }}
                            transition={{ duration: 1, ease: 'easeOut' }}
                            viewport={{ once: true }}
                            className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="absolute -top-4 -right-4 w-20 h-20 bg-indigo-500/20 rounded-full blur-xl" />
                <div className="absolute -bottom-4 -left-4 w-20 h-20 bg-purple-500/20 rounded-full blur-xl" />
              </div>
            </FadeIn>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section id="contact" className="py-24">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <FadeIn>
            <div className="glass rounded-3xl p-12 border border-indigo-500/20 relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 to-purple-500/5" />
              <div className="relative z-10">
                <h2 className="text-4xl sm:text-5xl font-bold text-white mb-4">Ready to Get Started?</h2>
                <p className="text-gray-400 text-lg mb-8 max-w-xl mx-auto">
                  Join thousands of teams who save hours every week with MeetWise AI.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <Link to="/register" className="btn-gradient text-white font-bold px-8 py-4 rounded-2xl text-lg flex items-center justify-center gap-2">
                    Start for Free <RiArrowRightLine />
                  </Link>
                  <Link to="/login" className="border border-white/20 text-white font-semibold px-8 py-4 rounded-2xl hover:bg-white/5 transition-all text-lg">
                    Sign In
                  </Link>
                </div>
              </div>
            </div>
          </FadeIn>
        </div>
      </section>

      <Footer />
    </div>
  );
}
