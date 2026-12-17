import React, { useState } from 'react';
import { Check, ChevronRight, Layers, CreditCard, Shield, Database, Smartphone, Globe, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge, Button, Card } from '../ui';

const FEATURES = [
  { id: 'auth', name: 'User Authentication', icon: Shield, time: '+1 week', cost: '$$' },
  { id: 'payments', name: 'Stripe / UPI Payments', icon: CreditCard, time: '+1 week', cost: '$$$' },
  { id: 'db', name: 'Custom Database', icon: Database, time: '+2 weeks', cost: '$$$' },
  { id: 'mobile', name: 'Responsive Mobile UI', icon: Smartphone, time: 'Included', cost: 'Free' },
  { id: 'admin', name: 'Admin Dashboard', icon: Layers, time: '+1.5 weeks', cost: '$$' },
  { id: 'seo', name: 'SEO Optimization', icon: Globe, time: '+3 days', cost: '$' },
];

export default function RoadmapBuilder() {
  const [selectedFeatures, setSelectedFeatures] = useState(['mobile']);

  const toggleFeature = (id) => {
    if (id === 'mobile') return;
    setSelectedFeatures((prev) =>
      prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]
    );
  };

  const getEstimatedWeeks = () => {
    let weeks = 2;
    if (selectedFeatures.includes('auth')) weeks += 1;
    if (selectedFeatures.includes('payments')) weeks += 1;
    if (selectedFeatures.includes('db')) weeks += 2;
    if (selectedFeatures.includes('admin')) weeks += 1.5;
    if (selectedFeatures.includes('seo')) weeks += 0.5;
    return weeks;
  };

  const estimatedWeeks = getEstimatedWeeks();
  const selectedLabels = FEATURES.filter((f) => selectedFeatures.includes(f.id)).map((f) => f.name);
  const contactHref = `/contact?timeline=${encodeURIComponent(`~${estimatedWeeks} Weeks (MVP Roadmap)`)}&scopeSummary=${encodeURIComponent(`MVP Roadmap Scope: ${selectedLabels.join(', ')} (~${estimatedWeeks} weeks estimated).`)}`;

  return (
    <Card variant="elevated" className="p-6 sm:p-10">
      <div className="text-center max-w-2xl mx-auto mb-9">
        <Badge variant="emerald" mono size="md" icon={<Clock className="w-3.5 h-3.5" />} className="mb-3">
          MVP Sprint Planner
        </Badge>
        <h3 className="text-2xl sm:text-3xl font-display font-bold text-ink tracking-tight mb-2.5">
          Build Your Project Roadmap
        </h3>
        <p className="text-sm text-ink-muted font-sans leading-relaxed">
          Select the core capabilities you need. We&apos;ll instantly compute an MVP delivery window and prepare your sprint brief.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Feature Selector */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            const isSelected = selectedFeatures.includes(feature.id);
            const isLocked = feature.id === 'mobile';
            return (
              <button
                key={feature.id}
                type="button"
                aria-pressed={isSelected}
                disabled={isLocked}
                onClick={() => toggleFeature(feature.id)}
                className={`flex items-center justify-between p-4 rounded-xl border text-left transition-all ${
                  isSelected
                    ? 'bg-emerald-50/80 border-emerald-400 text-ink shadow-sm ring-1 ring-emerald-200 dark:bg-[#E8A33D]/10 dark:border-[#E8A33D]/50 dark:ring-[#E8A33D]/25'
                    : 'bg-canvas-subtle/60 border-border hover:border-border-strong hover:bg-surface text-ink'
                } ${isLocked ? 'cursor-default' : 'cursor-pointer active:scale-[0.99]'}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                      isSelected
                        ? 'bg-emerald-700 text-white dark:bg-[#E8A33D] dark:text-[#0B0F14]'
                        : 'bg-surface border border-border text-ink-muted'
                    }`}
                  >
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-ink truncate">{feature.name}</div>
                    <div className="text-[11px] font-mono text-ink-muted">{feature.time}</div>
                  </div>
                </div>
                <div
                  className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                    isSelected
                      ? 'bg-emerald-700 border-emerald-700 text-white dark:bg-[#E8A33D] dark:border-[#E8A33D] dark:text-[#0B0F14]'
                      : 'border-border-strong bg-surface text-transparent'
                  }`}
                >
                  {isSelected && <Check className="w-3 h-3" aria-hidden="true" />}
                </div>
              </button>
            );
          })}
        </div>

        {/* Timeline Result */}
        <div className="lg:col-span-5 flex flex-col h-full">
          <div className="flex-1 bg-canvas-subtle border border-border rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <h4 className="text-xs font-mono text-ink-muted uppercase tracking-wider mb-5 text-center font-semibold">
                Estimated MVP Timeline
              </h4>

              <div className="text-center mb-7">
                <div className="text-5xl font-display font-bold text-ink mb-1.5 flex items-baseline justify-center gap-2 tabular-nums">
                  ~{estimatedWeeks}
                  <span className="text-xl text-emerald-700 font-mono font-semibold">Weeks</span>
                </div>
                <p className="text-xs text-ink-muted font-sans">For a production-ready MVP delivery</p>
              </div>

              <div className="space-y-3 mb-7">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-ink-muted">Selected Capabilities:</span>
                  <span className="text-ink font-semibold tabular-nums">
                    {selectedFeatures.length} / {FEATURES.length}
                  </span>
                </div>
                <div className="h-2 bg-surface border border-border rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 dark:bg-[#E8A33D] transition-all duration-500 ease-out rounded-full"
                    style={{ width: `${(selectedFeatures.length / FEATURES.length) * 100}%` }}
                  />
                </div>
              </div>
            </div>

            <Button
              as={Link}
              to={contactHref}
              variant="primary"
              size="lg"
              fullWidth
              rightIcon={<ChevronRight className="w-4 h-4" />}
            >
              Lock in this Roadmap
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}
