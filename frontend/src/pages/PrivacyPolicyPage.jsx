import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, ArrowLeft, Lock, Eye, Database, Mail } from 'lucide-react';
import { getSettings } from '../api/client';
import SEO from '../components/SEO';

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
        'When you submit a project inquiry, scope estimate, or case study unlock request on this website, we collect only the details you voluntarily provide—such as your name, work email address, company name, optional phone number, and project scope notes. We do not collect sensitive payment card credentials or government IDs through web forms.'
    },
    {
      icon: ShieldCheck,
      title: '2. Contact Verification & Abuse Prevention',
      body:
        'To prevent automated spam and verify genuine client inquiries, we use one-time email verification links/codes delivered via Resend and optional SMS phone verification via Firebase Authentication (protected by Google reCAPTCHA). Verification records and hashed OTP metadata are used solely to validate your submission.'
    },
    {
      icon: Eye,
      title: '3. Privacy-Respecting Analytics',
      body:
        'We use Google Analytics 4 (GA4) strictly to measure aggregate site performance, page visits, and conversion flow completion on public pages. Private administrative routes (/admin) are excluded from analytics tracking, and we never transmit form fields such as your name, email address, phone number, or inquiry text to Google Analytics.'
    },
    {
      icon: Lock,
      title: '4. Storage, Retention & Security',
      body:
        'Inquiries and studio records are stored securely in Google Cloud Firestore and accessible only through authenticated backend APIs protected by strict role-based access control, TLS encryption in transit, rate limiting, and audit logging. Public media assets are served via ImageKit CDN.'
    },
    {
      icon: Mail,
      title: '5. Your Rights & Contact',
      body: `We never sell, rent, or trade your personal information with third-party marketers. You may request access to, correction of, or deletion of your inquiry data at any time by emailing us at ${contactEmail}.`
    }
  ];

  return (
    <div className="relative pt-[116px] sm:pt-28 pb-24 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 overflow-x-clip">
      <SEO
        title="Privacy Policy"
        description={`Learn how ${companyName} collects, verifies, protects, and retains project inquiry and analytics data.`}
        path="/privacy"
        imageAlt="Syntax Studio Privacy Policy"
      />

      <div className="mb-10">
        <Link
          to="/contact"
          className="inline-flex items-center gap-2 text-muted hover:text-text font-mono text-xs sm:text-sm mb-6 transition-colors"
        >
          <ArrowLeft size={15} />
          <span>back_to_contact()</span>
        </Link>

        <div className="flex items-center gap-3 mb-3">
          <ShieldCheck className="w-8 h-8 text-cyan shrink-0" />
          <h1 className="text-3xl sm:text-5xl font-display font-bold text-text">
            Privacy Policy
          </h1>
        </div>
        <p className="text-sm text-muted max-w-2xl leading-relaxed">
          Clear, transparent data handling practices for {companyName} visitors, prospective clients, and partners.
        </p>
      </div>

      <div className="space-y-5">
        {sections.map((section) => {
          const Icon = section.icon;
          return (
            <section
              key={section.title}
              className="rounded-xl studio-card p-6 sm:p-8 space-y-2.5"
            >
              <div className="flex items-center gap-2.5">
                <Icon size={18} strokeWidth={1.75} aria-hidden="true" className="text-amber shrink-0" />
                <h2 className="font-display text-lg sm:text-xl font-bold text-text">
                  {section.title}
                </h2>
              </div>
              <p className="text-sm text-muted leading-relaxed">
                {section.body}
              </p>
            </section>
          );
        })}
      </div>

      <div className="mt-8 rounded-xl border border-border bg-surface2/40 p-5 flex flex-wrap items-center justify-between gap-4 text-xs font-mono text-muted">
        <span>
          Questions about data handling? Email{' '}
          <a href={`mailto:${contactEmail}`} className="text-cyan hover:text-amber underline">
            {contactEmail}
          </a>
        </span>
        <Link to="/terms" className="text-amber hover:underline">
          View Terms & Conditions →
        </Link>
      </div>
    </div>
  );
}
