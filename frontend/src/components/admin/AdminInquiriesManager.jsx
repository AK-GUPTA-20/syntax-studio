import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Mail,
  MessageSquare,
  CheckCircle2,
  Clock,
  Download,
  RefreshCw,
  Trash2,
  Tag,
  Save,
  Send,
  User,
  Building,
  DollarSign,
  Copy,
  Check,
  Eye,
  Phone,
  Sparkles,
} from 'lucide-react';
import {
  Badge,
  Button,
  DataTable,
  Input,
  Select,
  SlideOverSheet,
  Tabs,
  Textarea,
} from '../ui';

function getVerificationBadge(inq) {
  if (inq.verificationStatus === 'lead_capture' || inq.verificationMethod === 'lead_capture') {
    return { label: 'Blueprint Lead', variant: 'amber' };
  }
  if (inq.verificationMethod === 'both' || (inq.isPhoneVerified && inq.isEmailVerified)) {
    return { label: 'Phone & Email Verified', variant: 'emerald' };
  }
  if (inq.verificationMethod === 'phone' || inq.isPhoneVerified) {
    return { label: 'Phone Verified', variant: 'emerald' };
  }
  if (inq.verificationMethod === 'email' || inq.isEmailVerified) {
    return { label: 'Email Verified', variant: 'teal' };
  }
  return { label: 'Verified', variant: 'teal' };
}

function escapeCsvCell(raw) {
  let str = String(raw ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

function getStatusBadge(status) {
  const s = status || 'unread';
  if (s === 'unread') return { label: 'Unread', variant: 'amber' };
  if (s === 'in_review') return { label: 'In Review', variant: 'teal' };
  if (s === 'contacted') return { label: 'Contacted', variant: 'emerald' };
  return { label: s === 'archived' ? 'Archived' : 'Closed', variant: 'neutral' };
}

function getCleanPhone(phoneStr) {
  if (!phoneStr) return '';
  return phoneStr.replace(/[^0-9]/g, '');
}

export default function AdminInquiriesManager({
  inquiries = [],
  loading = false,
  refreshing = false,
  onRefresh,
  onUpdateStatus,
  onUpdateInquiry,
  onSendInvoice,
  onDeleteInquiry,
  currencySymbol = '₹',
}) {
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedInquiryId, setSelectedInquiryId] = useState(null);
  const [noteDrafts, setNoteDrafts] = useState({});
  const [savingNoteId, setSavingNoteId] = useState(null);
  const [billingDrafts, setBillingDrafts] = useState({});
  const [savingBillingId, setSavingBillingId] = useState(null);
  const [sendingInvoiceId, setSendingInvoiceId] = useState(null);
  const [copiedField, setCopiedField] = useState(null);
  const copyTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const selectedInquiry = useMemo(
    () => inquiries.find((i) => i.id === selectedInquiryId) || null,
    [inquiries, selectedInquiryId]
  );

  const counts = useMemo(() => {
    const unread = inquiries.filter((i) => !i.status || i.status === 'unread').length;
    const inReview = inquiries.filter((i) => i.status === 'in_review').length;
    const contacted = inquiries.filter((i) => i.status === 'contacted').length;
    const closed = inquiries.filter((i) => ['closed', 'archived'].includes(i.status)).length;
    return { all: inquiries.length, unread, inReview, contacted, closed };
  }, [inquiries]);

  const statusFilteredInquiries = useMemo(() => {
    if (statusFilter === 'all') return inquiries;
    return inquiries.filter((inq) => {
      const currentStatus = inq.status || 'unread';
      if (statusFilter === 'closed') return ['closed', 'archived'].includes(currentStatus);
      return currentStatus === statusFilter;
    });
  }, [inquiries, statusFilter]);

  const copyToClipboard = (text, fieldKey) => {
    if (!text) return;
    navigator.clipboard?.writeText(text);
    setCopiedField(fieldKey);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedField(null), 2000);
  };

  const handleOpenSheet = (inq) => {
    setSelectedInquiryId(inq.id);
    if (!billingDrafts[inq.id]) {
      setBillingDrafts((prev) => ({
        ...prev,
        [inq.id]: {
          quotedAmount: inq.quotedAmount ?? '',
          paymentStatus: inq.paymentStatus || 'unpaid',
          paymentReference: inq.paymentReference || '',
          invoiceNotes: inq.invoiceNotes || '',
        },
      }));
    }
    if (noteDrafts[inq.id] === undefined) {
      setNoteDrafts((prev) => ({ ...prev, [inq.id]: inq.notes || '' }));
    }
  };

  const handleSaveBilling = async (inq) => {
    const draft = billingDrafts[inq.id] || {};
    const quotedVal = draft.quotedAmount !== undefined ? draft.quotedAmount : inq.quotedAmount ?? '';
    setSavingBillingId(inq.id);
    try {
      if (onUpdateInquiry) {
        await onUpdateInquiry(inq.id, {
          quotedAmount: quotedVal === '' ? null : Number(quotedVal),
          paymentStatus: draft.paymentStatus || inq.paymentStatus || 'unpaid',
          paymentReference:
            draft.paymentReference !== undefined ? draft.paymentReference : inq.paymentReference || '',
          invoiceNotes:
            draft.invoiceNotes !== undefined ? draft.invoiceNotes : inq.invoiceNotes || '',
        });
      }
    } finally {
      setSavingBillingId(null);
    }
  };

  const handleSendInvoice = async (inq) => {
    if (!onSendInvoice) return;
    const draft = billingDrafts[inq.id] || {};
    const quotedAmount = Number(
      draft.quotedAmount !== undefined ? draft.quotedAmount : inq.quotedAmount ?? 0
    );
    const invoiceNotes =
      draft.invoiceNotes !== undefined ? draft.invoiceNotes : inq.invoiceNotes || '';
    setSendingInvoiceId(inq.id);
    try {
      await onSendInvoice(inq.id, { quotedAmount, invoiceNotes });
    } finally {
      setSendingInvoiceId(null);
    }
  };

  const handleSaveNote = async (id) => {
    const noteText =
      noteDrafts[id] !== undefined
        ? noteDrafts[id]
        : inquiries.find((i) => i.id === id)?.notes || '';
    setSavingNoteId(id);
    try {
      if (onUpdateInquiry) {
        await onUpdateInquiry(id, { notes: noteText });
      }
    } finally {
      setSavingNoteId(null);
    }
  };

  const exportToCSV = () => {
    if (!inquiries.length) return;
    const headers = [
      'ID',
      'Created At',
      'Name',
      'Email',
      'Phone',
      'Company',
      'Project Type',
      'Budget',
      'Timeline',
      'Status',
      'Promo Code',
      'Verification',
      'Message',
      'Notes',
    ];

    const rows = inquiries.map((i) => [
      escapeCsvCell(i.id || ''),
      escapeCsvCell(i.createdAt ? new Date(i.createdAt).toISOString() : ''),
      escapeCsvCell(i.name || ''),
      escapeCsvCell(i.email || ''),
      escapeCsvCell(i.phone || ''),
      escapeCsvCell(i.company || ''),
      escapeCsvCell(i.projectType || ''),
      escapeCsvCell(i.budget || ''),
      escapeCsvCell(i.timeline || ''),
      escapeCsvCell(i.status || 'unread'),
      escapeCsvCell(i.promoCode || i.code || ''),
      escapeCsvCell(i.verificationMethod || 'verified'),
      escapeCsvCell(i.message || ''),
      escapeCsvCell(i.notes || ''),
    ]);

    const csvText = '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `syntax_studio_inquiries_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const exportToJSON = () => {
    if (!inquiries.length) return;
    const blob = new Blob([JSON.stringify(inquiries, null, 2)], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const downloadAnchor = document.createElement('a');
    downloadAnchor.href = url;
    downloadAnchor.setAttribute(
      'download',
      `syntax_studio_inquiries_${new Date().toISOString().slice(0, 10)}.json`
    );
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const verificationFilters = useMemo(
    () => [
      {
        key: 'verification',
        label: 'Verification',
        options: [
          { label: 'Phone Verified', value: 'phone' },
          { label: 'Email Verified', value: 'email' },
          { label: 'Both Verified', value: 'both' },
        ],
        match: (inq, val) => {
          if (val === 'phone') {
            return (
              Boolean(inq.isPhoneVerified) ||
              inq.verificationMethod === 'phone' ||
              inq.verificationMethod === 'both'
            );
          }
          if (val === 'email') {
            return (
              Boolean(inq.isEmailVerified) ||
              inq.verificationMethod === 'email' ||
              inq.verificationMethod === 'both'
            );
          }
          if (val === 'both') {
            return (
              inq.verificationMethod === 'both' ||
              (Boolean(inq.isPhoneVerified) && Boolean(inq.isEmailVerified))
            );
          }
          return true;
        },
      },
      {
        key: 'paymentStatus',
        label: 'Payment',
        options: [
          { label: 'Unpaid', value: 'unpaid' },
          { label: 'Advance Paid', value: 'advance_paid' },
          { label: 'Partial', value: 'partial' },
          { label: 'Fully Paid', value: 'paid' },
        ],
        match: (inq, val) => (inq.paymentStatus || 'unpaid') === val,
      },
    ],
    []
  );

  const columns = useMemo(
    () => [
      {
        key: 'name',
        header: 'Client',
        sortable: true,
        render: (inq) => (
          <div className="min-w-0">
            <div className="font-semibold text-ink truncate max-w-[200px]">{inq.name || 'Unnamed'}</div>
            <div className="text-xs text-ink-muted truncate max-w-[220px]">
              {inq.company ? `${inq.company} • ` : ''}
              {inq.email}
            </div>
          </div>
        ),
      },
      {
        key: 'projectType',
        header: 'Scope & Budget',
        sortable: true,
        render: (inq) => (
          <div className="min-w-0">
            <div className="text-xs font-medium text-ink truncate max-w-[190px]">
              {inq.projectType || 'Custom Solution'}
            </div>
            <div className="text-xs font-mono text-emerald-700 dark:text-[#E8A33D] font-semibold mt-0.5">
              {inq.quotedAmount > 0
                ? `${currencySymbol}${Number(inq.quotedAmount).toLocaleString('en-IN')} quoted`
                : inq.budget || 'Flexible'}
            </div>
          </div>
        ),
      },
      {
        key: 'status',
        header: 'Status',
        sortable: true,
        render: (inq) => {
          const badge = getStatusBadge(inq.status);
          return (
            <Badge variant={badge.variant} size="sm" dot mono>
              {badge.label}
            </Badge>
          );
        },
      },
      {
        key: 'verification',
        header: 'Verification',
        sortable: false,
        render: (inq) => {
          const ver = getVerificationBadge(inq);
          return (
            <Badge variant={ver.variant} size="sm" icon={<CheckCircle2 className="w-3 h-3" />}>
              {ver.label}
            </Badge>
          );
        },
      },
      {
        key: 'createdAt',
        header: 'Submitted',
        sortable: true,
        sortType: 'date',
        render: (inq) => (
          <span className="text-xs font-mono text-ink-muted whitespace-nowrap">
            {inq.createdAt ? new Date(inq.createdAt).toLocaleDateString() : 'Recent'}
          </span>
        ),
      },
      {
        key: 'actions',
        header: 'Actions',
        align: 'right',
        searchable: false,
        render: (inq) => (
          <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
            <Button
              variant="outline"
              size="xs"
              aria-label={`Inspect inquiry from ${inq.name}`}
              onClick={() => handleOpenSheet(inq)}
              leftIcon={<Eye className="w-3.5 h-3.5" />}
            >
              Details
            </Button>
            <Button
              variant="ghost"
              size="xs"
              aria-label={`Delete inquiry from ${inq.name}`}
              onClick={() => onDeleteInquiry?.(inq.id)}
              className="text-red-700 hover:bg-red-50 hover:text-red-800 dark:text-[#EF6E6E] dark:hover:bg-[#EF6E6E]/10 dark:hover:text-[#EF6E6E]"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            </Button>
          </div>
        ),
      },
    ],
    [currencySymbol, onDeleteInquiry]
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-display text-2xl font-bold text-ink tracking-tight">
              Client Inquiries CRM
            </h2>
            <Badge variant="emerald" size="sm" mono>
              {inquiries.length} Total
            </Badge>
            {counts.unread > 0 && (
              <Badge variant="amber" size="sm" dot mono>
                {counts.unread} Unread
              </Badge>
            )}
          </div>
          <p className="text-sm text-ink-muted mt-1">
            OTP-verified client submissions from /contact with quoting, invoicing, and private notes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={exportToCSV}
            disabled={inquiries.length === 0}
            leftIcon={<Download className="w-3.5 h-3.5" />}
          >
            CSV
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={exportToJSON}
            disabled={inquiries.length === 0}
            leftIcon={<Download className="w-3.5 h-3.5" />}
          >
            JSON
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={onRefresh}
            loading={refreshing}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Sync Leads
          </Button>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <Tabs
        value={statusFilter}
        onValueChange={setStatusFilter}
        ariaLabel="Filter inquiries by status"
        items={[
          { id: 'all', label: 'All Inquiries', badge: counts.all },
          { id: 'unread', label: 'Unread', badge: counts.unread },
          { id: 'in_review', label: 'In Review', badge: counts.inReview },
          { id: 'contacted', label: 'Contacted', badge: counts.contacted },
          { id: 'closed', label: 'Closed', badge: counts.closed },
        ]}
      />

      {/* Searchable, Sortable, Filterable DataTable */}
      <DataTable
        data={statusFilteredInquiries}
        columns={columns}
        keyField="id"
        caption="Client inquiries CRM table"
        searchable
        searchPlaceholder="Search name, email, phone, company, project type, promo code..."
        searchKeys={['name', 'email', 'phone', 'company', 'projectType', 'promoCode', 'code', 'message', 'notes']}
        filters={verificationFilters}
        defaultSort={{ key: 'createdAt', direction: 'descending' }}
        pageSize={10}
        loading={loading && inquiries.length === 0}
        onRowClick={handleOpenSheet}
        emptyState={{
          icon: Mail,
          title: 'No inquiries in this view',
          description: 'Client inquiries submitted via /contact will appear here once received.',
        }}
        mobileCardRender={(inq) => {
          const statusBadge = getStatusBadge(inq.status);
          const verBadge = getVerificationBadge(inq);
          return (
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-display font-semibold text-ink text-base truncate">
                    {inq.name}
                  </h3>
                  <p className="text-xs text-ink-muted truncate">{inq.email}</p>
                </div>
                <Badge variant={statusBadge.variant} size="sm" dot mono>
                  {statusBadge.label}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant={verBadge.variant} size="sm">
                  {verBadge.label}
                </Badge>
                <Badge variant="neutral" size="sm" mono>
                  {inq.budget || 'Flexible'}
                </Badge>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-border">
                <span className="text-xs font-mono text-ink-muted">
                  {inq.createdAt ? new Date(inq.createdAt).toLocaleDateString() : 'Recent'}
                </span>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="xs" onClick={() => handleOpenSheet(inq)}>
                    Open Details
                  </Button>
                  <Button
                    variant="danger-outline"
                    size="xs"
                    aria-label={`Delete inquiry from ${inq.name}`}
                    onClick={() => onDeleteInquiry?.(inq.id)}
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            </div>
          );
        }}
      />

      {/* Slide-Over Inquiry Detail, Quote, Invoice & Notes Sheet */}
      <SlideOverSheet
        open={Boolean(selectedInquiry)}
        onClose={() => setSelectedInquiryId(null)}
        title={selectedInquiry?.name || 'Inquiry Details'}
        description={
          selectedInquiry
            ? `${selectedInquiry.projectType || 'Custom Solution'} • Submitted ${
                selectedInquiry.createdAt
                  ? new Date(selectedInquiry.createdAt).toLocaleString()
                  : 'recently'
              }`
            : ''
        }
        size="lg"
        footer={
          selectedInquiry && (
            <div className="w-full flex flex-wrap items-center justify-between gap-2">
              <Button
                variant="danger-outline"
                size="sm"
                leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                onClick={() => onDeleteInquiry?.(selectedInquiry.id)}
              >
                Delete Inquiry
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setSelectedInquiryId(null)}>
                Close
              </Button>
            </div>
          )
        }
      >
        {selectedInquiry && (() => {
          const inq = selectedInquiry;
          const cleanPhone = getCleanPhone(inq.phone || '');
          const waLink = cleanPhone
            ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
                `Hi ${inq.name || 'there'}, thank you for reaching out to Syntax Studio regarding your ${
                  inq.projectType || 'project'
                }!`
              )}`
            : null;
          const mailtoLink = `mailto:${inq.email}?subject=${encodeURIComponent(
            `Regarding your ${inq.projectType || 'project'} inquiry - Syntax Studio`
          )}&body=${encodeURIComponent(
            `Hi ${inq.name || 'there'},\n\nThank you for reaching out to Syntax Studio regarding your project.\n\nWe have reviewed your scope: "${
              inq.message || ''
            }"\n\nWhen would be a convenient time for a quick 15-minute intro call to discuss timeline and architecture?\n\nBest regards,\nSyntax Studio Team`
          )}`;
          const verBadge = getVerificationBadge(inq);
          const statusBadge = getStatusBadge(inq.status);
          const draftBilling = billingDrafts[inq.id] || {};
          const draftNote =
            noteDrafts[inq.id] !== undefined ? noteDrafts[inq.id] : inq.notes || '';

          return (
            <div className="space-y-6 text-sm">
              {/* Status & Verification Badges + Reachout */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={statusBadge.variant} size="md" dot mono>
                    {statusBadge.label}
                  </Badge>
                  <Badge
                    variant={verBadge.variant}
                    size="md"
                    icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                  >
                    {verBadge.label}
                  </Badge>
                  {(inq.code || inq.promoCode) && (
                    <Badge variant="amber" size="md" mono icon={<Tag className="w-3 h-3" />}>
                      {inq.discountApplied || '10% OFF'} ({inq.code || inq.promoCode})
                    </Badge>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    as="a"
                    href={mailtoLink}
                    variant="outline"
                    size="xs"
                    leftIcon={<Mail className="w-3.5 h-3.5" />}
                  >
                    Email
                  </Button>
                  {waLink && (
                    <Button
                      as="a"
                      href={waLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      variant="soft"
                      size="xs"
                      leftIcon={<MessageSquare className="w-3.5 h-3.5" />}
                    >
                      WhatsApp
                    </Button>
                  )}
                </div>
              </div>

              {/* Quick Status Switcher */}
              <div className="p-4 rounded-xl bg-canvas-subtle border border-border space-y-2.5">
                <span className="text-xs font-mono font-semibold uppercase tracking-wider text-ink-muted block">
                  Workflow Status
                </span>
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: 'unread', label: 'Unread' },
                    { id: 'in_review', label: 'In Review' },
                    { id: 'contacted', label: 'Contacted' },
                    { id: 'closed', label: 'Closed' },
                  ].map((st) => {
                    const active = (inq.status || 'unread') === st.id;
                    return (
                      <Button
                        key={st.id}
                        variant={active ? 'primary' : 'outline'}
                        size="xs"
                        onClick={() => onUpdateStatus?.(inq.id, st.id)}
                      >
                        {st.label}
                      </Button>
                    );
                  })}
                </div>
              </div>

              {/* Client Contact Metadata */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-canvas-subtle border border-border text-xs">
                <div>
                  <span className="font-mono text-ink-muted block mb-1">EMAIL ADDRESS</span>
                  <div className="flex items-center justify-between gap-2">
                    <a
                      href={`mailto:${inq.email}`}
                      className="font-medium text-ink hover:text-emerald-700 hover:underline break-all"
                    >
                      {inq.email}
                    </a>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(inq.email, `email-${inq.id}`)}
                      aria-label={`Copy email address ${inq.email}`}
                      className="p-1 rounded-md text-ink-muted hover:text-ink hover:bg-surface transition-colors shrink-0"
                    >
                      {copiedField === `email-${inq.id}` ? (
                        <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <span className="font-mono text-ink-muted block mb-1">CONTACT PHONE</span>
                  <div className="flex items-center justify-between gap-2">
                    {inq.phone ? (
                      <>
                        <a
                          href={`tel:${inq.phone}`}
                          className="font-medium text-ink hover:text-emerald-700 hover:underline inline-flex items-center gap-1"
                        >
                          <Phone className="w-3 h-3 text-ink-subtle" aria-hidden="true" />
                          {inq.phone}
                        </a>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(inq.phone, `phone-${inq.id}`)}
                          aria-label={`Copy phone number ${inq.phone}`}
                          className="p-1 rounded-md text-ink-muted hover:text-ink hover:bg-surface transition-colors shrink-0"
                        >
                          {copiedField === `phone-${inq.id}` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                        </button>
                      </>
                    ) : (
                      <span className="text-ink-subtle">Not provided</span>
                    )}
                  </div>
                </div>

                <div>
                  <span className="font-mono text-ink-muted block mb-1">COMPANY</span>
                  <span className="text-ink font-medium inline-flex items-center gap-1.5">
                    <Building className="w-3.5 h-3.5 text-ink-subtle" aria-hidden="true" />
                    {inq.company || 'Individual / Not specified'}
                  </span>
                </div>

                <div>
                  <span className="font-mono text-ink-muted block mb-1">BUDGET &amp; TIMELINE</span>
                  <span className="text-emerald-800 dark:text-[#E8A33D] font-semibold font-mono">
                    {inq.budget || 'Not specified'}
                  </span>
                  <span className="text-ink-muted ml-1.5">• {inq.timeline || 'Flexible'}</span>
                </div>
              </div>

              {/* Project Scope Message */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-mono text-ink-muted">
                  <span className="font-semibold flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                    Project Brief ({inq.projectType || 'Custom Solution'})
                  </span>
                  {inq.ip && <span className="text-[11px]">IP: {inq.ip}</span>}
                </div>
                <div className="p-4 rounded-xl bg-surface border border-border text-sm text-ink leading-relaxed whitespace-pre-wrap">
                  {inq.message || 'No project description provided.'}
                </div>
              </div>

              {/* Structured Estimator Breakdown */}
              {inq.estimateDetails && (
                <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/50 dark:border-[#5FC8C8]/30 dark:bg-[#5FC8C8]/10 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-emerald-900 dark:text-[#E8EDF2] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-700 dark:text-[#5FC8C8]" aria-hidden="true" />
                      Estimator Scope: {inq.estimateDetails.projectTypeTitle || inq.projectType}
                    </span>
                    {inq.estimateDetails.finalEstimate > 0 && (
                      <Badge variant="emerald" mono>
                        Est: {inq.estimateDetails.currency || currencySymbol}
                        {Number(inq.estimateDetails.finalEstimate).toLocaleString('en-IN')}
                      </Badge>
                    )}
                  </div>
                  {Array.isArray(inq.estimateDetails.addons) &&
                    inq.estimateDetails.addons.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {inq.estimateDetails.addons.map((a, idx) => (
                          <Badge key={idx} variant="outline" size="sm" mono>
                            {a.label} (+{inq.estimateDetails.currency || currencySymbol}
                            {Number(a.price || 0).toLocaleString('en-IN')})
                          </Badge>
                        ))}
                      </div>
                    )}
                </div>
              )}

              {/* Quote & Milestone Billing */}
              <div className="p-4 rounded-xl border border-border bg-canvas-subtle space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-display font-semibold text-ink text-sm flex items-center gap-1.5">
                    <DollarSign className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                    Quote &amp; Milestone Billing
                  </h4>
                  {inq.lastInvoiceSentAt && (
                    <Badge variant="emerald" size="sm" mono>
                      <Clock className="w-3 h-3" aria-hidden="true" />
                      Sent {new Date(inq.lastInvoiceSentAt).toLocaleDateString()}
                    </Badge>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    label={`Final Quote (${currencySymbol})`}
                    type="number"
                    min="0"
                    value={
                      draftBilling.quotedAmount !== undefined
                        ? draftBilling.quotedAmount
                        : inq.quotedAmount ?? ''
                    }
                    onChange={(e) =>
                      setBillingDrafts((prev) => ({
                        ...prev,
                        [inq.id]: {
                          ...(prev[inq.id] || {}),
                          quotedAmount: e.target.value,
                        },
                      }))
                    }
                    placeholder="e.g. 25000"
                  />

                  <Select
                    label="Payment Status"
                    value={draftBilling.paymentStatus || inq.paymentStatus || 'unpaid'}
                    onChange={(e) =>
                      setBillingDrafts((prev) => ({
                        ...prev,
                        [inq.id]: {
                          ...(prev[inq.id] || {}),
                          paymentStatus: e.target.value,
                        },
                      }))
                    }
                    options={[
                      { label: 'Unpaid', value: 'unpaid' },
                      { label: 'Advance Paid', value: 'advance_paid' },
                      { label: 'Partial Milestone', value: 'partial' },
                      { label: 'Fully Paid', value: 'paid' },
                    ]}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    label="UTR / Transaction Reference"
                    type="text"
                    value={
                      draftBilling.paymentReference !== undefined
                        ? draftBilling.paymentReference
                        : inq.paymentReference || ''
                    }
                    onChange={(e) =>
                      setBillingDrafts((prev) => ({
                        ...prev,
                        [inq.id]: {
                          ...(prev[inq.id] || {}),
                          paymentReference: e.target.value,
                        },
                      }))
                    }
                    placeholder="e.g. UPI / Razorpay ref"
                  />

                  <Input
                    label="Invoice Notes (Included in Email)"
                    type="text"
                    value={
                      draftBilling.invoiceNotes !== undefined
                        ? draftBilling.invoiceNotes
                        : inq.invoiceNotes || ''
                    }
                    onChange={(e) =>
                      setBillingDrafts((prev) => ({
                        ...prev,
                        [inq.id]: {
                          ...(prev[inq.id] || {}),
                          invoiceNotes: e.target.value,
                        },
                      }))
                    }
                    placeholder="Milestone terms, deliverables..."
                  />
                </div>

                <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    loading={savingBillingId === inq.id}
                    onClick={() => handleSaveBilling(inq)}
                    leftIcon={<Save className="w-3.5 h-3.5" />}
                  >
                    Save Quote
                  </Button>
                  {onSendInvoice && (
                    <Button
                      variant="primary"
                      size="sm"
                      loading={sendingInvoiceId === inq.id}
                      onClick={() => handleSendInvoice(inq)}
                      leftIcon={<Send className="w-3.5 h-3.5" />}
                    >
                      Send Invoice Email
                    </Button>
                  )}
                </div>
              </div>

              {/* Internal Private CRM Notes */}
              <div className="p-4 rounded-xl border border-border bg-surface space-y-3">
                <Textarea
                  label="Internal Private CRM Notes (Admin Only)"
                  rows={3}
                  value={draftNote}
                  onChange={(e) =>
                    setNoteDrafts((prev) => ({ ...prev, [inq.id]: e.target.value }))
                  }
                  placeholder="Record client discussions, proposal values, follow-up dates..."
                />
                <div className="flex justify-end">
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={savingNoteId === inq.id}
                    onClick={() => handleSaveNote(inq.id)}
                    leftIcon={<Save className="w-3.5 h-3.5" />}
                  >
                    Save Notes
                  </Button>
                </div>
              </div>
            </div>
          );
        })()}
      </SlideOverSheet>
    </div>
  );
}
