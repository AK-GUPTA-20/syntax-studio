import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, ArrowLeft, Lock, Eye, Database, Mail } from 'lucide-react';
import { getSettings } from '../api/client';
import SEO from '../components/SEO';
import { Breadcrumbs, Button, Card } from '../components/ui';

export default function PrivacyPolicyPage() {
  const [settings, setSettings] = useState(null);

  useEffect(() => {
    getSettings()
      .then((res) => setSettings(res))
      .catch(() => null);
  }, []);

  const contactEmail = settings?.contactEmail || 'contact@syntaxstudio.dev';
  const companyName = settings?.companyName || 'Syntax Studio';

  const sections = [
    {
      icon: Database,
      title: '1. Information We Collect',
      body:
        'When you submit a project inquiry, scope estimate, or case study unlock request on this website, we collect only the details you voluntarily provide—such as your name, work email address, company name, optional phone number, and project scope notes. We do not collect sensitive payment card credentials or government IDs through web forms.',
    },
    {
      icon: ShieldCheck,
      title: '2. Contact Verification & Abuse Prevention',
      body:
        'To prevent automated spam and verify genuine client inquiries, we use one-time email verification links/codes delivered via Resend and optional SMS phone verification via Firebase Authentication (protected by Google reCAPTCHA). Verification records and hashed OTP metadata are used solely to validate your submission.',
    },
    {
      icon: Eye,
      title: '3. Privacy-Respecting Analytics',
      body:
        'We use Google Analytics 4 (GA4) strictly to measure aggregate site performance, page visits, and conversion flow completion on public pages. Private administrative routes (/admin) are excluded from analytics tracking, and we never transmit form fields such as your name, email address, phone number, or inquiry text to Google Analytics.',
    },
    {
      icon: Lock,
      title: '4. Storage, Retention & Security',
      body:
        'Inquiries and studio records are stored securely in Google Cloud Firestore and accessible only through authenticated backend APIs protected by strict role-based access control, TLS encryption in transit, rate limiting, and audit logging. Public media assets are served via ImageKit CDN.',
    },
    {
      icon: Mail,
      title: '5. Your Rights & Contact',
      body: `We never sell, rent, or trade your personal information with third-party marketers. You may request access to, correction of, or deletion of your inquiry data at any time by emailing us at ${contactEmail}.`,
    },
  ];

  return (
    <div className="relative pt-[116px] sm:pt-28 pb-24 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 overflow-x-clip">
      <SEO
        title="Privacy Policy"
        description={`Learn how ${companyName} collects, verifies, protects, and retains project inquiry and analytics data.`}
        path="/privacy"
        imageAlt="Syntax Studio Privacy Policy"
      />

      <Breadcrumbs
        className="mb-8"
        items={[
          { label: 'Home', to: '/' },
          { label: 'Contact', to: '/contact' },
          { label: 'Privacy Policy' },
        ]}
      />

      <div className="mb-10">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
          </div>
          <h1 className="text-3xl sm:text-5xl font-display font-bold text-ink tracking-tight">
            Privacy Policy
          </h1>
        </div>
        <p className="text-sm sm:text-base text-ink-muted max-w-2xl leading-relaxed">
          Clear, transparent data handling practices for {companyName} visitors, prospective clients, and partners.
        </p>
      </div>

      <div className="space-y-4">
        {sections.map((section) => {
          const Icon = section.icon;
          return (
            <Card as="section" key={section.title} padding="lg" className="space-y-2.5">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </div>
                <h2 className="font-display text-lg sm:text-xl font-bold text-ink">
                  {section.title}
                </h2>
              </div>
              <p className="text-sm text-ink-muted leading-relaxed max-w-prose">
                {section.body}
              </p>
            </Card>
          );
        })}
      </div>

      <div className="mt-8 rounded-2xl border border-border bg-canvas-subtle p-5 flex flex-wrap items-center justify-between gap-4 text-xs font-mono text-ink-muted">
        <span>
          Questions about data handling? Email{' '}
          <a href={`mailto:${contactEmail}`} className="text-emerald-700 hover:text-emerald-800 underline font-semibold">
            {contactEmail}
          </a>
        </span>
        <div className="flex items-center gap-3">
          <Button as={Link} to="/contact" variant="outline" size="xs" leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}>
            Contact
          </Button>
          <Link to="/terms" className="text-emerald-700 hover:underline font-semibold">
            View Terms &amp; Conditions →
          </Link>
        </div>
      </div>
    </div>
  );
}
