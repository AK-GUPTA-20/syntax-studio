import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FileText, ArrowLeft, Shield, Clock } from 'lucide-react';
import { getSettings } from '../api/client';
import SEO from '../components/SEO';
import { Badge, Breadcrumbs, Button, Card, EmptyState, SkeletonText } from '../components/ui';

export default function TermsPage() {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getSettings()
      .then(setSettings)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="pt-[116px] sm:pt-28 pb-24 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <SEO
          title="Terms & Conditions"
          description="Service engagement terms, milestone payment schedule, and IP ownership policy for Syntax Studio clients."
          path="/terms"
          imageAlt="Syntax Studio Terms & Conditions"
        />
        <div className="flex items-center gap-3 font-mono text-xs text-ink-muted">
          <div className="w-4 h-4 rounded-full border-2 border-emerald-200 border-t-emerald-700 animate-spin" />
          <span>Loading engagement terms…</span>
        </div>
        <Card padding="lg">
          <SkeletonText lines={8} />
        </Card>
      </div>
    );
  }

  const termsContent = settings?.termsAndConditions;

  if (!termsContent) {
    return (
      <div className="pt-[116px] sm:pt-28 pb-24 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <SEO
          title="Terms & Conditions"
          description="Service engagement terms, milestone payment schedule, and IP ownership policy for Syntax Studio clients."
          path="/terms"
          imageAlt="Syntax Studio Terms & Conditions"
        />
        <EmptyState
          icon={FileText}
          title="No Terms Configured"
          description="The terms and conditions have not been configured yet."
          action={{ label: 'Back to Contact', to: '/contact' }}
        />
      </div>
    );
  }

  return (
    <div className="pt-[116px] sm:pt-28 pb-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 overflow-x-clip">
      <SEO
        title="Terms & Conditions"
        description="Service engagement terms, milestone payment schedule, and IP ownership policy for Syntax Studio clients."
        path="/terms"
        imageAlt="Syntax Studio Terms & Conditions"
      />
      <div className="max-w-4xl mx-auto">
        <Breadcrumbs
          className="mb-8"
          items={[
            { label: 'Home', to: '/' },
            { label: 'Contact', to: '/contact' },
            { label: 'Terms & Conditions' },
          ]}
        />

        {/* Header */}
        <div className="mb-10">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5" aria-hidden="true" />
            </div>
            <h1 className="text-3xl sm:text-5xl font-display font-bold text-ink tracking-tight">
              Terms &amp; Conditions
            </h1>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {settings?.termsLastUpdated && (
              <Badge variant="neutral" mono size="md" icon={<Clock className="w-3.5 h-3.5 text-emerald-700" />}>
                Last Updated: {settings.termsLastUpdated}
              </Badge>
            )}
            {settings?.termsVersion && (
              <Badge variant="emerald" mono size="md" icon={<FileText className="w-3.5 h-3.5" />}>
                Version {settings.termsVersion}
              </Badge>
            )}
          </div>
        </div>

        {/* Content */}
        <Card variant="default" padding="lg">
          <div className="max-w-prose text-ink space-y-4">
            {termsContent.split('\n').map((paragraph, index) =>
              paragraph.trim() ? (
                <p key={index} className="text-sm sm:text-base leading-relaxed text-ink-muted">
                  {paragraph}
                </p>
              ) : (
                <div key={index} className="h-2" />
              )
            )}
          </div>
        </Card>

        {/* Payment & Milestone Schedule Summary */}
        {settings?.paymentDetails?.enabled !== false && settings?.paymentDetails && (
          <Card variant="default" padding="lg" className="mt-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
              <h2 className="font-display text-xl font-bold text-ink">
                Billing &amp; Milestone Payment Schedule
              </h2>
              <Link
                to="/services#payment-details"
                className="font-mono text-xs text-emerald-700 hover:text-emerald-800 hover:underline font-semibold"
              >
                Full Payment Channels →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(settings.paymentDetails.milestoneBreakdown || []).map((ms, idx) => (
                <div key={idx} className="p-4 rounded-xl border border-border bg-canvas-subtle">
                  <div className="font-mono text-lg font-bold text-emerald-700 tabular-nums">{ms.percentage}%</div>
                  <div className="font-display font-semibold text-sm text-ink mt-0.5">{ms.label}</div>
                  {ms.note && <div className="text-xs text-ink-muted mt-1 leading-relaxed">{ms.note}</div>}
                </div>
              ))}
            </div>
            {settings.paymentDetails.paymentNotes && (
              <p className="text-xs font-mono text-ink-muted leading-relaxed">
                {settings.paymentDetails.paymentNotes}
              </p>
            )}
          </Card>
        )}

        <div className="mt-8 flex items-center justify-between flex-wrap gap-3">
          <Button as={Link} to="/contact" variant="outline" size="sm" leftIcon={<ArrowLeft className="w-4 h-4" />}>
            Back to Contact
          </Button>
          <Link to="/privacy" className="text-xs font-mono text-emerald-700 hover:underline">
            View Privacy Policy →
          </Link>
        </div>
      </div>
    </div>
  );
}
