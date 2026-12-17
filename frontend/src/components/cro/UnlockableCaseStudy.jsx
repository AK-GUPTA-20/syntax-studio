import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Lock, ChevronRight, CheckCircle2, TrendingUp, ExternalLink, AlertCircle } from 'lucide-react';
import { tabPanelVariants } from '../../motion/variants';
import { unlockBlueprintApi } from '../../api/client';
import { SafeExternalLink } from '../../utils/security';
import { blueprintEmailSchema } from '../../utils/validationSchemas';
import { Badge, Button, Card, Input } from '../ui';

export default function UnlockableCaseStudy({ settings = null }) {
  const cfg = settings?.unlockableCaseStudy || {};
  const shouldReduceMotion = useReducedMotion();

  const [unlocked, setUnlocked] = useState(false);
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [unlockedPayload, setUnlockedPayload] = useState(null);

  // Keep conditional hide below hooks so Rules of Hooks never fail when settings load async
  if (cfg.enabled === false) {
    return null;
  }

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
          'Zero-Downtime CI/CD Deployment Pipeline',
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
    <Card variant="elevated" className="overflow-hidden relative">
      <div className="grid grid-cols-1 md:grid-cols-2">
        {/* Left Side: Summary / Teaser */}
        <div className="p-8 sm:p-10 md:border-r border-b md:border-b-0 border-border bg-surface">
          <Badge
            variant="emerald"
            mono
            size="md"
            icon={<TrendingUp className="w-3.5 h-3.5" />}
            className="mb-6 uppercase tracking-wider"
          >
            {badge}
          </Badge>

          <h3 className="text-2xl sm:text-3xl font-display font-bold text-ink mb-4 leading-tight tracking-tight">
            {headline}
          </h3>
          <p className="text-sm text-ink-muted font-sans mb-6 leading-relaxed">
            {description}
          </p>

          <div className="space-y-3">
            {highlights.map((item, idx) => (
              <div key={idx} className="flex items-start gap-2.5 text-sm text-ink">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right Side: The Content / Lock Screen */}
        <div className="relative bg-canvas-subtle p-8 sm:p-10 flex flex-col justify-center">
          <AnimatePresence mode="wait">
            {unlocked ? (
              <motion.div
                key="unlocked"
                variants={shouldReduceMotion ? undefined : tabPanelVariants}
                initial={shouldReduceMotion ? { opacity: 1 } : 'initial'}
                animate={shouldReduceMotion ? { opacity: 1 } : 'animate'}
                exit={shouldReduceMotion ? { opacity: 0 } : 'exit'}
                className="h-full flex flex-col justify-center"
              >
                <Badge variant="mint" mono size="md" className="w-fit mb-3">
                  Access Granted
                </Badge>
                <h4 className="text-xl font-bold text-emerald-800 mb-3 font-display">{unlockedTitle}</h4>
                <p className="text-sm text-ink-muted mb-3 font-sans leading-relaxed">
                  {cfg.unlockedDescription || (
                    <>
                      Thank you! Your request for <strong className="text-ink">{email}</strong> has been registered with our engineering team.
                    </>
                  )}
                </p>
                <p className="text-sm text-ink-muted font-sans leading-relaxed">
                  Want to implement these exact strategies in your project? Let&apos;s talk.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  {blueprintUrl && (
                    <Button
                      as={SafeExternalLink}
                      href={blueprintUrl}
                      variant="primary"
                      size="md"
                      rightIcon={<ExternalLink className="w-4 h-4" />}
                    >
                      Download Blueprint
                    </Button>
                  )}
                  <Button
                    as={Link}
                    to="/contact"
                    variant="outline"
                    size="md"
                    rightIcon={<ChevronRight className="w-4 h-4" />}
                  >
                    Book a Strategy Call
                  </Button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="locked"
                variants={shouldReduceMotion ? undefined : tabPanelVariants}
                initial={shouldReduceMotion ? { opacity: 1 } : 'initial'}
                animate={shouldReduceMotion ? { opacity: 1 } : 'animate'}
                exit={shouldReduceMotion ? { opacity: 0 } : 'exit'}
                className="h-full relative flex flex-col justify-center"
              >
                {/* Blurred preview placeholder */}
                <div aria-hidden="true" className="absolute inset-0 select-none pointer-events-none opacity-40">
                  <div className="space-y-3 blur-[5px]">
                    <div className="h-4 bg-border-strong/60 rounded w-3/4" />
                    <div className="h-4 bg-border-strong/60 rounded w-full" />
                    <div className="h-4 bg-border-strong/60 rounded w-5/6" />
                    <div className="h-4 bg-border-strong/60 rounded w-full" />
                    <div className="h-4 bg-border-strong/60 rounded w-2/3 mt-6" />
                    <div className="h-4 bg-border-strong/60 rounded w-full" />
                    <div className="h-4 bg-border-strong/60 rounded w-4/5" />
                  </div>
                </div>

                {/* The Lock Box */}
                <div className="relative z-10 bg-surface border border-emerald-200 dark:border-[#5FC8C8]/30 rounded-2xl p-6 text-center shadow-elevated">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto mb-4 text-emerald-700">
                    <Lock className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h4 className="text-lg font-display font-bold text-ink mb-1.5">
                    Unlock the Blueprint
                  </h4>
                  <p className="text-xs text-ink-muted font-sans mb-5 leading-relaxed">
                    Enter your email to reveal the full technical architecture and cost-saving strategies.
                  </p>

                  <form onSubmit={handleUnlock} className="flex flex-col gap-3 text-left">
                    <Input
                      type="email"
                      required
                      aria-label="Work email address to unlock blueprint"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="founder@startup.com"
                      error={error || undefined}
                    />
                    <Button
                      type="submit"
                      variant="primary"
                      size="md"
                      fullWidth
                      loading={submitting}
                      rightIcon={<ChevronRight className="w-4 h-4" />}
                    >
                      {submitting ? 'Unlocking...' : ctaText}
                    </Button>
                  </form>
                  {error && (
                    <span className="sr-only" role="status">
                      <AlertCircle className="w-3 h-3" /> {error}
                    </span>
                  )}
                  <p className="text-xs text-ink-muted mt-4 text-center">
                    We respect your inbox. No spam, just pure engineering value.
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </Card>
  );
}
