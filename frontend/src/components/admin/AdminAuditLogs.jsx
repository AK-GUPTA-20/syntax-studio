import React, { useMemo, useState } from 'react';
import {
  ShieldAlert,
  Activity,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Server,
  Lock,
  Eye,
  Terminal,
  Download,
} from 'lucide-react';
import { Badge, Button, Card, CardContent, DataTable, Modal } from '../ui';

function getEventBadgeMeta(eventType, status) {
  if (status === 'BLOCKED' || status === 'FAILURE') {
    return { variant: 'red', icon: ShieldAlert };
  }
  if (eventType?.startsWith('AUTH_')) {
    return { variant: 'teal', icon: Lock };
  }
  if (['RATE_LIMIT_HIT', 'CSRF_VIOLATION', 'SSRF_ATTEMPT_BLOCKED'].includes(eventType)) {
    return { variant: 'amber', icon: AlertTriangle };
  }
  if (
    [
      'PROJECT_CREATED',
      'PROJECT_UPDATED',
      'PROJECT_DELETED',
      'TEAM_MODIFIED',
      'SERVICE_MODIFIED',
      'SETTINGS_UPDATED',
      'FILE_UPLOADED',
    ].includes(eventType)
  ) {
    return { variant: 'emerald', icon: Server };
  }
  return { variant: 'emerald', icon: CheckCircle2 };
}

export default function AdminAuditLogs({
  auditLogs = [],
  healthData,
  onRefresh,
  loading = false,
  onLoadMore,
  hasMore = false,
  loadingMore = false,
}) {
  const [selectedLog, setSelectedLog] = useState(null);

  const filters = useMemo(
    () => [
      {
        key: 'category',
        label: 'Category',
        options: [
          { label: 'Auth Events', value: 'AUTH' },
          { label: 'Security Alerts', value: 'SECURITY' },
          { label: 'Admin Mutations', value: 'MUTATION' },
          { label: 'Inquiries & OTP', value: 'INQUIRIES' },
        ],
        match: (log, val) => {
          if (val === 'AUTH') return Boolean(log.eventType?.startsWith('AUTH_'));
          if (val === 'SECURITY') {
            return [
              'SECURITY_VIOLATION',
              'CSRF_VIOLATION',
              'RATE_LIMIT_HIT',
              'SSRF_ATTEMPT_BLOCKED',
              'ACCESS_DENIED',
            ].includes(log.eventType);
          }
          if (val === 'MUTATION') {
            return [
              'PROJECT_CREATED',
              'PROJECT_UPDATED',
              'PROJECT_DELETED',
              'TEAM_MODIFIED',
              'SERVICE_MODIFIED',
              'SETTINGS_UPDATED',
              'FILE_UPLOADED',
            ].includes(log.eventType);
          }
          if (val === 'INQUIRIES') {
            return ['INQUIRY_RECEIVED', 'INQUIRY_DELETED', 'VERIFICATION_ATTEMPT'].includes(
              log.eventType
            );
          }
          return true;
        },
      },
      {
        key: 'status',
        label: 'Severity',
        options: [
          { label: 'Success Only', value: 'SUCCESS' },
          { label: 'Blocked Only', value: 'BLOCKED' },
          { label: 'Failures Only', value: 'FAILURE' },
        ],
        match: (log, val) => log.status === val,
      },
    ],
    []
  );

  const columns = useMemo(
    () => [
      {
        key: 'eventType',
        header: 'Event Type',
        sortable: true,
        render: (log) => {
          const meta = getEventBadgeMeta(log.eventType, log.status);
          const Icon = meta.icon;
          return (
            <Badge variant={meta.variant} size="sm" mono icon={<Icon className="w-3 h-3" />}>
              {log.eventType || 'UNKNOWN'}
            </Badge>
          );
        },
      },
      {
        key: 'status',
        header: 'Status',
        sortable: true,
        render: (log) => {
          const isAlert = log.status === 'BLOCKED' || log.status === 'FAILURE';
          return (
            <Badge variant={isAlert ? 'red' : 'emerald'} size="sm" dot mono>
              {log.status || 'SUCCESS'}
            </Badge>
          );
        },
      },
      {
        key: 'actor',
        header: 'Actor',
        sortable: true,
        render: (log) => (
          <span className="font-mono text-xs text-ink truncate block max-w-[180px]">
            {log.actor || 'anonymous'}
          </span>
        ),
      },
      {
        key: 'ip',
        header: 'IP Address',
        sortable: true,
        render: (log) => (
          <span className="font-mono text-xs text-teal-700 dark:text-[#5FC8C8] truncate block max-w-[140px]">
            {log.ip || '::1'}
          </span>
        ),
      },
      {
        key: 'timestamp',
        header: 'Timestamp',
        sortable: true,
        sortType: 'date',
        render: (log) => (
          <span className="font-mono text-xs text-ink-muted whitespace-nowrap">
            {log.timestamp ? new Date(log.timestamp).toLocaleString() : 'N/A'}
          </span>
        ),
      },
      {
        key: 'actions',
        header: 'Details',
        align: 'right',
        searchable: false,
        render: (log) => (
          <Button
            variant="ghost"
            size="xs"
            aria-label={`Inspect audit event ${log.eventType || log.id}`}
            onClick={(e) => {
              e.stopPropagation();
              setSelectedLog(log);
            }}
            leftIcon={<Eye className="w-3.5 h-3.5" />}
          >
            Inspect
          </Button>
        ),
      },
    ],
    []
  );

  const oldestCursor = auditLogs.length > 0 ? auditLogs[auditLogs.length - 1]?.timestamp : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-display text-2xl font-bold text-ink tracking-tight">
              Security &amp; Audit Center
            </h2>
            <Badge variant="emerald" size="sm" dot mono>
              Live Trail ({auditLogs.length})
            </Badge>
          </div>
          <p className="text-sm text-ink-muted mt-1">
            Immutable audit trail for authentication, MFA step-up, rate limits, and admin mutations.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={onRefresh}
          loading={loading}
          leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
        >
          Sync Logs
        </Button>
      </div>

      {/* System Health Summary */}
      {healthData && (
        <Card>
          <CardContent className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 dark:bg-[#6FCF97]/15 dark:border-[#6FCF97]/30 dark:text-[#6FCF97] shrink-0">
                <Activity className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <div className="text-xs font-mono text-ink-muted">Backend Service</div>
                <div className="text-sm font-semibold text-ink capitalize">
                  {healthData.status || 'Healthy'}
                </div>
              </div>
            </div>

            <div className="border-t sm:border-t-0 sm:border-l border-border pt-3 sm:pt-0 sm:pl-4">
              <div className="text-xs font-mono text-ink-muted">API Service</div>
              <div className="text-sm font-mono font-semibold text-teal-700 dark:text-[#5FC8C8] truncate">
                {healthData.service || 'Syntax Studio API'}
              </div>
            </div>

            <div className="border-t lg:border-t-0 lg:border-l border-border pt-3 lg:pt-0 lg:pl-4">
              <div className="text-xs font-mono text-ink-muted">Version</div>
              <div className="text-sm font-mono font-semibold text-amber-700 dark:text-[#E8A33D]">
                v{healthData.version || '1.0.0'}
              </div>
            </div>

            <div className="border-t lg:border-t-0 lg:border-l border-border pt-3 lg:pt-0 lg:pl-4">
              <div className="text-xs font-mono text-ink-muted">Server Time</div>
              <div className="text-sm font-mono text-ink truncate">
                {healthData.timestamp ? new Date(healthData.timestamp).toLocaleTimeString() : 'Online'}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Searchable, Filterable, Sortable DataTable */}
      <DataTable
        data={auditLogs}
        columns={columns}
        keyField={(row, idx) => row.id || `${row.timestamp}-${idx}`}
        caption="Security audit log events"
        searchable
        searchPlaceholder="Search IP, actor, event type, or details..."
        searchKeys={['eventType', 'status', 'actor', 'ip', 'userAgent']}
        filters={filters}
        defaultSort={{ key: 'timestamp', direction: 'descending' }}
        pageSize={15}
        pageSizeOptions={[15, 30, 50]}
        loading={loading && auditLogs.length === 0}
        onRowClick={(log) => setSelectedLog(log)}
        emptyState={{
          icon: Terminal,
          title: 'No audit log events found',
          description: 'No events match your current search query or severity filters.',
        }}
        toolbarRight={
          hasMore && onLoadMore && oldestCursor ? (
            <Button
              variant="outline"
              size="sm"
              loading={loadingMore}
              onClick={() => onLoadMore(oldestCursor)}
              leftIcon={<Download className="w-3.5 h-3.5" />}
            >
              Load Older Events
            </Button>
          ) : null
        }
      />

      {/* Event Details Modal */}
      <Modal
        open={Boolean(selectedLog)}
        onClose={() => setSelectedLog(null)}
        title={selectedLog?.eventType || 'Audit Event Details'}
        description={
          selectedLog?.timestamp
            ? `Recorded ${new Date(selectedLog.timestamp).toLocaleString()}`
            : 'Security audit record'
        }
        size="lg"
        footer={
          <Button variant="secondary" size="sm" onClick={() => setSelectedLog(null)}>
            Close
          </Button>
        }
      >
        {selectedLog && (
          <div className="space-y-4 text-xs font-mono">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-canvas-subtle border border-border">
              <div>
                <span className="text-ink-muted block mb-1">STATUS</span>
                <Badge
                  variant={
                    selectedLog.status === 'BLOCKED' || selectedLog.status === 'FAILURE'
                      ? 'red'
                      : 'emerald'
                  }
                  dot
                  mono
                >
                  {selectedLog.status || 'SUCCESS'}
                </Badge>
              </div>
              <div>
                <span className="text-ink-muted block mb-1">LOG ID</span>
                <span className="text-ink break-all">{selectedLog.id || 'N/A'}</span>
              </div>
              <div>
                <span className="text-ink-muted block mb-1">ACTOR</span>
                <span className="text-ink break-all">{selectedLog.actor || 'anonymous'}</span>
              </div>
              <div>
                <span className="text-ink-muted block mb-1">IP ADDRESS</span>
                <span className="text-teal-700 dark:text-[#5FC8C8]">{selectedLog.ip || '::1'}</span>
              </div>
            </div>

            <div>
              <span className="text-ink-muted block mb-1">USER AGENT</span>
              <div className="p-3 rounded-xl bg-canvas-subtle border border-border text-ink break-words">
                {selectedLog.userAgent || 'Unknown'}
              </div>
            </div>

            <div>
              <span className="text-ink-muted block mb-1">EVENT METADATA</span>
              <pre className="p-4 rounded-xl bg-canvas-subtle border border-border text-ink overflow-x-auto leading-relaxed">
                {JSON.stringify(selectedLog.details || {}, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
