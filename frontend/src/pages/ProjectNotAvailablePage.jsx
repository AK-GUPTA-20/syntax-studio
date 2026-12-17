import React from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { ShieldAlert, ArrowLeft, Layers, Mail } from 'lucide-react';
import SEO from '../components/SEO';
import { Badge, Breadcrumbs, Button, Card } from '../components/ui';

export default function ProjectNotAvailablePage() {
  const [searchParams] = useSearchParams();
  const projectSlug = searchParams.get('project') || '';
  const projectTitle = searchParams.get('title') || 'Requested Project';

  let displayTitle = projectTitle;
  try {
    displayTitle = decodeURIComponent(projectTitle);
  } catch {
    displayTitle = projectTitle;
  }

  return (
    <div className="relative pt-[116px] sm:pt-28 pb-24 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 overflow-x-clip">
      <SEO
        title="Deployment Unavailable"
        description="Live deployment preview unavailable due to client NDA or private hosting."
        path="/not-available"
        noindex
      />

      <Breadcrumbs
        className="mb-8"
        items={[
          { label: 'Projects', to: '/projects' },
          { label: 'Deployment Unavailable' },
        ]}
      />

      <Card variant="elevated" className="overflow-hidden">
        {/* Status Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-border bg-canvas-subtle font-mono text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 shrink-0" aria-hidden="true" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0" aria-hidden="true" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 shrink-0" aria-hidden="true" />
            <span className="text-ink-muted ml-1.5 truncate">
              syntax_edge_router // status_code: 404
            </span>
          </div>
          <Badge variant="red" mono size="sm" className="uppercase tracking-wider">
            DEPLOYMENT_RESTRICTED
          </Badge>
        </div>

        {/* Content */}
        <div className="p-6 sm:p-10 lg:p-12 space-y-8">
          <div className="space-y-4">
            <Badge
              variant="red"
              mono
              size="md"
              icon={<ShieldAlert className="w-3.5 h-3.5" />}
            >
              404 — Public Deployment Not Available
            </Badge>

            <h1 className="font-display text-3xl sm:text-5xl font-bold text-ink leading-tight tracking-tight">
              Deployment Unavailable
            </h1>

            <p className="text-base text-ink-muted max-w-2xl leading-relaxed">
              The public deployment URL for{' '}
              <span className="text-emerald-800 font-semibold">{displayTitle}</span>{' '}
              is currently not accessible on the open web.
            </p>
          </div>

          {/* Diagnostic Details Box */}
          <div className="p-6 rounded-2xl border border-border bg-canvas-subtle space-y-3">
            <div className="font-mono text-xs text-teal-700 font-bold uppercase tracking-wider">
              // Technical Reason
            </div>
            <ul className="space-y-2.5 text-sm text-ink-muted list-disc list-inside leading-relaxed">
              <li>
                <span className="text-ink font-semibold">Private Staging / Client VPC:</span> Built for private internal infrastructure or enterprise intranet.
              </li>
              <li>
                <span className="text-ink font-semibold">Client Confidentiality:</span> Live instances are protected under non-disclosure agreements.
              </li>
              <li>
                <span className="text-ink font-semibold">Scheduled Architecture Maintenance:</span> The deployment instance is undergoing database or security upgrades.
              </li>
            </ul>
          </div>

          {/* Action Links */}
          <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-border">
            {projectSlug && (
              <Button
                as={Link}
                to={`/projects/${projectSlug}`}
                variant="primary"
                size="md"
                leftIcon={<Layers className="w-4 h-4" />}
              >
                Read Technical Case Study
              </Button>
            )}

            <Button
              as={Link}
              to="/projects"
              variant="outline"
              size="md"
              leftIcon={<ArrowLeft className="w-4 h-4" />}
            >
              Browse All Projects
            </Button>

            <Button
              as={Link}
              to="/contact"
              variant="secondary"
              size="md"
              leftIcon={<Mail className="w-4 h-4" />}
            >
              Request Private Demo
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
