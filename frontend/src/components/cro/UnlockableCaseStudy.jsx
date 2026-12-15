import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, ChevronRight, CheckCircle2, TrendingUp, ExternalLink, AlertCircle } from 'lucide-react';
import { tabPanelVariants } from '../../motion/variants';
import { SpotlightCard } from '../MotionPrimitives';
import { unlockBlueprintApi } from '../../api/client';
import { SafeExternalLink } from '../../utils/security';
import { blueprintEmailSchema } from '../../utils/validationSchemas';

export default function UnlockableCaseStudy({ settings = null }) {
  const cfg = settings?.unlockableCaseStudy || {};
  if (cfg.enabled === false) {
    return null;
  }

  const [unlocked, setUnlocked] = useState(false);
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [unlockedPayload, setUnlockedPayload] = useState(null);

  const badge = cfg.badge || 'Premium Case Study';
  const headline = cfg.headline || 'How we scaled a SaaS platform to 100k+ active users in 3 months.';
  const description =
    cfg.description ||
    'A deep dive into the architecture, database optimizations, and the exact strategies we used to reduce cloud costs by 60% while handling 10x the traffic.';
  const highlights =
    Array.isArray(cfg.highlights) && cfg.highlights.length > 0
      ? cfg.highlights
      : [
          'Full PostgreSQL & Firestore Schema Breakdown',
          'React Rendering Optimization Techniques',
          'Zero-Downtime CI/CD Deployment Pipeline'
        ];
  const ctaText = cfg.ctaText || 'Reveal Case Study';
  const unlockedTitle = unlockedPayload?.unlockedTitle || cfg.unlockedTitle || 'Blueprint Unlocked';
  const blueprintUrl = unlockedPayload?.blueprintUrl || cfg.blueprintUrl || '';

  const handleUnlock = async (e) => {
    e.preventDefault();
    if (submitting) return;
    const parsed = blueprintEmailSchema.safeParse({ email });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Please enter a valid email address.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const data = await unlockBlueprintApi(parsed.data.email);
      setUnlockedPayload(data || {});
      setUnlocked(true);
    } catch (err) {
      setError(err.message || 'Please enter a valid email address.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SpotlightCard accent="cyan" className="rounded-2xl bento-card overflow-hidden relative shadow-xl">
      <div className="grid grid-cols-1 md:grid-cols-2">
        {/* Left Side: Summary / Teaser */}
        <div className="p-8 sm:p-10 border-r border-border/50">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-cyan/10 text-cyan text-[10px] uppercase tracking-wider font-mono font-bold mb-6 border border-cyan/20">
            <TrendingUp size={12} />
            {badge}
          </div>
          <h3 className="text-3xl font-display font-bold text-text mb-4 leading-tight">
            {headline}
          </h3>
          <p className="text-sm text-muted font-sans mb-6">
            {description}
          </p>

          <div className="space-y-3 mb-8">
            {highlights.map((item, idx) => (
              <div key={idx} className="flex items-center gap-2 text-sm text-text">
                <CheckCircle2 size={16} className="text-cyan shrink-0" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right Side: The Content / Lock Screen */}
        <div className="relative bg-surface2/50 p-8 sm:p-10">
          <AnimatePresence mode="wait">
          {unlocked ? (
            <motion.div
              key="unlocked"
              variants={tabPanelVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="h-full flex flex-col justify-center"
            >
              <h4 className="text-xl font-bold text-cyan mb-4 font-display">{unlockedTitle}</h4>
              <p className="text-sm text-muted mb-4 font-sans leading-relaxed">
                {cfg.unlockedDescription || (
                  <>
                    Thank you! Your request for <strong>{email}</strong> has been registered with our engineering team.
                  </>
                )}
              </p>
              <p className="text-sm text-muted font-sans leading-relaxed">
                Want to implement these exact strategies in your project? Let's talk.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                {blueprintUrl && (
                  <SafeExternalLink
                    href={blueprintUrl}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-amber text-ink rounded-lg text-sm font-mono font-bold hover:bg-amber/90 transition-colors"
                  >
                    <span>Download Blueprint</span>
                    <ExternalLink size={15} />
                  </SafeExternalLink>
                )}
                <a
                  href="/contact"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-cyan/10 border border-cyan text-cyan rounded-lg text-sm font-mono hover:bg-cyan/20 transition-colors"
                >
                  Book a Strategy Call <ChevronRight size={16} />
                </a>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="locked"
              variants={tabPanelVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="h-full relative flex flex-col justify-center"
            >
              {/* Blurred text background */}
              <div className="absolute inset-0 select-none pointer-events-none opacity-40 mix-blend-overlay">
                <div className="space-y-3 blur-[6px]">
                  <div className="h-4 bg-text/20 rounded w-3/4"></div>
                  <div className="h-4 bg-text/20 rounded w-full"></div>
                  <div className="h-4 bg-text/20 rounded w-5/6"></div>
                  <div className="h-4 bg-text/20 rounded w-full"></div>
                  <div className="h-4 bg-text/20 rounded w-2/3 mt-6"></div>
                  <div className="h-4 bg-text/20 rounded w-full"></div>
                  <div className="h-4 bg-text/20 rounded w-4/5"></div>
                </div>
              </div>

              {/* The Lock Box */}
              <div className="relative z-10 bg-surface/90 backdrop-blur-xl border border-cyan/30 rounded-xl p-6 text-center shadow-2xl">
                <div className="w-12 h-12 rounded-full bg-cyan/10 flex items-center justify-center mx-auto mb-4 border border-cyan/20">
                  <Lock size={20} className="text-cyan" />
                </div>
                <h4 className="text-lg font-bold text-text mb-2">Unlock the Blueprint</h4>
                <p className="text-xs text-muted font-sans mb-6">
                  Enter your email to reveal the full technical architecture and cost-saving strategies.
                </p>

                <form onSubmit={handleUnlock} className="flex flex-col gap-3">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="founder@startup.com"
                    className="w-full bg-surface2 border border-border rounded-lg px-4 py-2.5 text-sm text-text focus:outline-none focus:border-cyan focus:ring-1 focus:ring-cyan transition-all placeholder:text-muted/50"
                  />
                  {error && (
                    <p className="text-[11px] font-mono text-red flex items-center justify-center gap-1">
                      <AlertCircle size={12} /> {error}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full bg-cyan text-ink font-mono font-bold text-sm py-2.5 rounded-lg hover:bg-cyan/90 disabled:opacity-60 transition-all btn-micro flex items-center justify-center gap-2"
                  >
                    {submitting ? 'Unlocking...' : ctaText} <ChevronRight size={16} />
                  </button>
                </form>
                <p className="text-xs text-muted mt-4 text-center">
                  We respect your inbox. No spam, just pure engineering value.
                </p>
              </div>
            </motion.div>
          )}
          </AnimatePresence>
        </div>
      </div>
    </SpotlightCard>
  );
}
