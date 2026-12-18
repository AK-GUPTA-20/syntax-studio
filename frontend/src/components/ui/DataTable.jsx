import React, { useId, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Search,
  X,
} from 'lucide-react';
import { EmptyState } from './EmptyState';
import { Skeleton } from './Skeleton';

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

function getNestedValue(row, col) {
  if (typeof col.accessor === 'function') return col.accessor(row);
  if (typeof col.accessor === 'string') {
    return col.accessor.split('.').reduce((acc, part) => (acc == null ? undefined : acc[part]), row);
  }
  return row?.[col.key];
}

function toComparableNumber(val, sortType) {
  if (val === null || val === undefined || val === '') return Number.NEGATIVE_INFINITY;
  if (sortType === 'date') {
    const t = new Date(val).getTime();
    return Number.isFinite(t) ? t : Number.NEGATIVE_INFINITY;
  }
  if (typeof val === 'number') return Number.isFinite(val) ? val : Number.NEGATIVE_INFINITY;
  const cleaned = Number(String(val).replace(/[^0-9.-]+/g, ''));
  return Number.isFinite(cleaned) ? cleaned : Number.NEGATIVE_INFINITY;
}

/**
 * Searchable, sortable, filterable, paginated, selectable, responsive DataTable
 * with mobile card fallback and WCAG-compliant table semantics.
 */
export function DataTable({
  data = [],
  columns = [],
  keyField = 'id',
  caption = 'Data table',
  showCaption = false,
  searchable = true,
  searchPlaceholder = 'Search records...',
  searchKeys,
  filters = [], // [{ key, label, options: [{ label, value }], match?: (row, value) => boolean }]
  selectable = false,
  selectedKeys: controlledSelected,
  onSelectionChange,
  bulkActions,
  pageSize: initialPageSize = 10,
  pageSizeOptions = [10, 25, 50],
  defaultSort = null, // { key, direction: 'ascending' | 'descending' }
  loading = false,
  emptyState = {},
  onRowClick,
  stickyHeader = false,
  mobileCardRender,
  toolbarRight,
  className = '',
}) {
  const captionId = useId();
  const searchId = useId();
  const [query, setQuery] = useState('');
  const [filterValues, setFilterValues] = useState({});
  const [sortState, setSortState] = useState(defaultSort);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [internalSelected, setInternalSelected] = useState(() => new Set());
  const [statusMessage, setStatusMessage] = useState('');

  const isControlledSelection = controlledSelected !== undefined;
  const selectedSet = useMemo(() => {
    if (!isControlledSelection) return internalSelected;
    return controlledSelected instanceof Set
      ? controlledSelected
      : new Set(controlledSelected || []);
  }, [isControlledSelection, controlledSelected, internalSelected]);

  const updateSelection = (nextSet) => {
    if (!isControlledSelection) {
      setInternalSelected(nextSet);
    }
    onSelectionChange?.(Array.from(nextSet), nextSet);
  };

  const getRowKey = (row, idx) => {
    if (typeof keyField === 'function') return keyField(row, idx);
    return row?.[keyField] ?? idx;
  };

  // 1. Filter & Search
  const filteredData = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.filter((row) => {
      // Dropdown filters
      for (const f of filters) {
        const val = filterValues[f.key];
        if (val && val !== 'all') {
          if (typeof f.match === 'function') {
            if (!f.match(row, val)) return false;
          } else if (String(row?.[f.key] ?? '').toLowerCase() !== String(val).toLowerCase()) {
            return false;
          }
        }
      }

      // Search query
      if (!q) return true;
      if (Array.isArray(searchKeys) && searchKeys.length > 0) {
        return searchKeys.some((k) =>
          String(row?.[k] ?? '')
            .toLowerCase()
            .includes(q)
        );
      }
      return columns.some((col) => {
        if (col.searchable === false) return false;
        const val = getNestedValue(row, col);
        if (val == null) return false;
        if (Array.isArray(val)) return val.join(' ').toLowerCase().includes(q);
        return String(val).toLowerCase().includes(q);
      });
    });
  }, [data, query, filterValues, filters, searchKeys, columns]);

  // 2. Sort
  const sortedData = useMemo(() => {
    if (!sortState?.key) return filteredData;
    const col = columns.find((c) => c.key === sortState.key);
    if (!col) return filteredData;

    const factor = sortState.direction === 'descending' ? -1 : 1;
    const sortType = col.sortType || 'string';

    return [...filteredData].sort((a, b) => {
      if (typeof col.sortFn === 'function') {
        return factor * col.sortFn(a, b);
      }
      const va = col.sortValue ? col.sortValue(a) : getNestedValue(a, col);
      const vb = col.sortValue ? col.sortValue(b) : getNestedValue(b, col);

      if (sortType === 'number' || sortType === 'date') {
        const na = toComparableNumber(va, sortType);
        const nb = toComparableNumber(vb, sortType);
        return factor * (na - nb);
      }
      return factor * collator.compare(String(va ?? ''), String(vb ?? ''));
    });
  }, [filteredData, sortState, columns]);

  // 3. Paginate
  const paginationEnabled = pageSize > 0;
  const totalPages = paginationEnabled
    ? Math.max(1, Math.ceil(sortedData.length / pageSize))
    : 1;
  const currentPage = Math.min(page, totalPages);

  const visibleRows = useMemo(() => {
    if (!paginationEnabled) return sortedData;
    const start = (currentPage - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, paginationEnabled, currentPage, pageSize]);

  const handleSort = (col) => {
    if (!col.sortable) return;
    const nextDirection =
      sortState?.key === col.key && sortState.direction === 'ascending'
        ? 'descending'
        : 'ascending';
    setSortState({ key: col.key, direction: nextDirection });
    setPage(1);
    const label = col.header || col.label || col.key;
    setStatusMessage(`Sorted by ${label}, ${nextDirection}, ${sortedData.length} rows`);
  };

  const visibleKeys = visibleRows.map((row, idx) => getRowKey(row, idx));
  const allVisibleSelected =
    visibleKeys.length > 0 && visibleKeys.every((k) => selectedSet.has(k));

  const toggleAllVisible = () => {
    const next = new Set(selectedSet);
    if (allVisibleSelected) {
      visibleKeys.forEach((k) => next.delete(k));
    } else {
      visibleKeys.forEach((k) => next.add(k));
    }
    updateSelection(next);
  };

  const toggleRow = (key) => {
    const next = new Set(selectedSet);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    updateSelection(next);
  };

  const hasActiveFilters =
    Boolean(query.trim()) ||
    Object.values(filterValues).some((v) => v && v !== 'all');

  const resetAllFilters = () => {
    setQuery('');
    setFilterValues({});
    setPage(1);
  };

  const renderCellContent = (row, col) => {
    if (typeof col.render === 'function') return col.render(row);
    if (typeof col.cell === 'function') return col.cell(row);
    const val = getNestedValue(row, col);
    return val ?? '—';
  };

  return (
    <div className={`space-y-3.5 ${className}`}>
      {/* Screen reader live announcement for sort/filter changes */}
      <div role="status" aria-live="polite" className="sr-only">
        {statusMessage}
      </div>

      {/* Toolbar: Search + Filters + Right Actions */}
      {(searchable || filters.length > 0 || toolbarRight) && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            {searchable && (
              <div className="relative flex-1 min-w-[200px] max-w-sm">
                <label htmlFor={searchId} className="sr-only">
                  {searchPlaceholder}
                </label>
                <Search
                  className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id={searchId}
                  type="search"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder={searchPlaceholder}
                  className="w-full min-h-[38px] pl-9 pr-8 py-1.5 rounded-xl border border-border bg-surface text-sm text-ink placeholder:text-ink-subtle/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setPage(1);
                    }}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-ink-subtle hover:text-ink"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}

            {filters.map((f) => (
              <select
                key={f.key}
                aria-label={f.label}
                value={filterValues[f.key] || 'all'}
                onChange={(e) => {
                  setFilterValues((prev) => ({ ...prev, [f.key]: e.target.value }));
                  setPage(1);
                }}
                className="min-h-[38px] px-3 py-1.5 rounded-xl border border-border bg-surface text-xs sm:text-sm text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
              >
                <option value="all">{f.label}: All</option>
                {f.options.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            ))}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-xs font-medium text-emerald-700 hover:text-emerald-800 dark:text-[#E8A33D] dark:hover:text-[#E8A33D]/80 px-2 py-1 rounded-md hover:bg-emerald-50 dark:hover:bg-[#E8A33D]/10 transition-colors"
              >
                Reset
              </button>
            )}
          </div>

          {toolbarRight && <div className="flex items-center gap-2 shrink-0">{toolbarRight}</div>}
        </div>
      )}

      {/* Bulk selection bar */}
      {selectable && selectedSet.size > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 dark:bg-[#E8A33D]/10 dark:border-[#E8A33D]/35 text-sm">
          <span className="font-medium text-emerald-900 dark:text-[#E8EDF2]">
            {selectedSet.size} {selectedSet.size === 1 ? 'row' : 'rows'} selected
          </span>
          <div className="flex items-center gap-2">
            {typeof bulkActions === 'function'
              ? bulkActions(Array.from(selectedSet), () => updateSelection(new Set()))
              : bulkActions}
            <button
              type="button"
              onClick={() => updateSelection(new Set())}
              className="text-xs font-medium text-emerald-800 dark:text-[#E8A33D] hover:underline px-2 py-1"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Loading State */}
      {loading ? (
        <div className="rounded-2xl border border-border bg-surface p-5 space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-11 w-full rounded-xl" />
          ))}
        </div>
      ) : sortedData.length === 0 ? (
        <EmptyState
          title={emptyState.title || (hasActiveFilters ? 'No matching results' : 'No records yet')}
          description={
            emptyState.description ||
            (hasActiveFilters
              ? 'Try clearing or adjusting your search query and active filters.'
              : 'Records will appear here once created.')
          }
          action={
            hasActiveFilters
              ? { label: 'Clear filters', onClick: resetAllFilters }
              : emptyState.action || null
          }
        />
      ) : (
        <>
          {/* Mobile Card Fallback (< md) */}
          <div className="md:hidden space-y-3">
            {visibleRows.map((row, idx) => {
              const rowKey = getRowKey(row, idx);
              const isSelected = selectedSet.has(rowKey);

              if (typeof mobileCardRender === 'function') {
                return (
                  <div key={rowKey} className="rounded-2xl border border-border bg-surface p-4 shadow-card">
                    {mobileCardRender(row, { isSelected, toggleRow: () => toggleRow(rowKey) })}
                  </div>
                );
              }

              const primaryCol = columns[0];
              const secondaryCols = columns.slice(1).filter((c) => !c.hideOnMobile);

              return (
                <div
                  key={rowKey}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={[
                    'rounded-2xl border bg-surface p-4 shadow-card space-y-3',
                    isSelected ? 'border-emerald-400 bg-emerald-50/30 dark:border-[#E8A33D]/50 dark:bg-[#E8A33D]/10' : 'border-border',
                    onRowClick ? 'cursor-pointer active:bg-canvas-subtle' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 font-medium text-ink">
                      {primaryCol && renderCellContent(row, primaryCol)}
                    </div>
                    {selectable && (
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={(e) => {
                          e.stopPropagation();
                          toggleRow(rowKey);
                        }}
                        onClick={(e) => e.stopPropagation()}
                        aria-label={`Select row ${idx + 1}`}
                        className="h-4 w-4 rounded border-border-strong text-emerald-600 focus:ring-emerald-600 mt-1"
                      />
                    )}
                  </div>

                  {secondaryCols.length > 0 && (
                    <dl className="grid grid-cols-1 gap-2 pt-2 border-t border-border/80 text-xs">
                      {secondaryCols.map((col) => (
                        <div key={col.key} className="flex items-baseline justify-between gap-3">
                          <dt className="text-ink-muted font-medium shrink-0">
                            {col.header || col.label || col.key}
                          </dt>
                          <dd className="text-ink text-right min-w-0 break-words">
                            {renderCellContent(row, col)}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </div>
              );
            })}
          </div>

          {/* Desktop Semantic Table (>= md) */}
          <div
            tabIndex={0}
            role="region"
            aria-labelledby={captionId}
            className={`hidden md:block ss-table-wrapper rounded-2xl border border-border bg-surface shadow-card ${
              stickyHeader ? 'max-h-[600px] overflow-y-auto' : ''
            }`}
          >
            <table className="ss-table w-full border-collapse text-left text-sm">
              <caption
                id={captionId}
                className={showCaption ? 'px-5 py-3 text-left text-sm font-semibold text-ink border-b border-border' : 'sr-only'}
              >
                {caption}
              </caption>
              <thead
                className={`bg-canvas-subtle text-xs font-semibold text-ink-muted uppercase tracking-wider border-b border-border ${
                  stickyHeader ? 'sticky top-0 z-10' : ''
                }`}
              >
                <tr>
                  {selectable && (
                    <th scope="col" className="w-11 px-4 py-3">
                      <input
                        type="checkbox"
                        checked={allVisibleSelected}
                        onChange={toggleAllVisible}
                        aria-label="Select all visible rows"
                        className="h-4 w-4 rounded border-border-strong text-emerald-600 focus:ring-emerald-600 cursor-pointer"
                      />
                    </th>
                  )}

                  {columns.map((col) => {
                    const isSorted = sortState?.key === col.key;
                    const alignClass =
                      col.align === 'right'
                        ? 'text-right'
                        : col.align === 'center'
                        ? 'text-center'
                        : 'text-left';
                    const headerText = col.header || col.label || col.key;

                    return (
                      <th
                        key={col.key}
                        scope="col"
                        aria-sort={isSorted ? sortState.direction : undefined}
                        style={col.width ? { width: col.width } : undefined}
                        className={`${col.sortable ? 'p-0' : 'px-4 py-3'} ${alignClass} ${col.headerClassName || ''}`}
                      >
                        {col.sortable ? (
                          <button
                            type="button"
                            onClick={() => handleSort(col)}
                            aria-description="Sortable"
                            className={`w-full min-h-[40px] px-4 py-3 inline-flex items-center gap-1.5 font-semibold uppercase tracking-wider text-xs hover:text-ink hover:bg-surface3/60 transition-colors ${
                              col.align === 'right'
                                ? 'justify-end'
                                : col.align === 'center'
                                ? 'justify-center'
                                : 'justify-start'
                            }`}
                          >
                            <span>{headerText}</span>
                            <span className="ss-sort-icon inline-flex shrink-0" aria-hidden="true">
                              {isSorted ? (
                                sortState.direction === 'ascending' ? (
                                  <ArrowUp className="w-3.5 h-3.5 text-emerald-700 dark:text-[#E8A33D]" />
                                ) : (
                                  <ArrowDown className="w-3.5 h-3.5 text-emerald-700 dark:text-[#E8A33D]" />
                                )
                              ) : (
                                <ArrowUpDown className="w-3.5 h-3.5 opacity-45" />
                              )}
                            </span>
                          </button>
                        ) : (
                          headerText
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>

              <tbody className="divide-y divide-border/80">
                {visibleRows.map((row, idx) => {
                  const rowKey = getRowKey(row, idx);
                  const isSelected = selectedSet.has(rowKey);

                  return (
                    <tr
                      key={rowKey}
                      onClick={onRowClick ? () => onRowClick(row) : undefined}
                      tabIndex={onRowClick ? 0 : undefined}
                      onKeyDown={
                        onRowClick
                          ? (e) => {
                              if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
                                e.preventDefault();
                                onRowClick(row);
                              }
                            }
                          : undefined
                      }
                      className={[
                        'transition-colors',
                        isSelected ? 'bg-emerald-50/50 dark:bg-[#E8A33D]/10' : 'hover:bg-canvas-subtle/70',
                        onRowClick ? 'cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-[#E8A33D]' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                    >
                      {selectable && (
                        <td
                          className="px-4 py-3.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleRow(rowKey)}
                            aria-label={`Select row ${idx + 1}`}
                            className="h-4 w-4 rounded border-border-strong text-emerald-600 focus:ring-emerald-600 cursor-pointer"
                          />
                        </td>
                      )}

                      {columns.map((col) => {
                        const alignClass =
                          col.align === 'right'
                            ? 'text-right'
                            : col.align === 'center'
                            ? 'text-center'
                            : 'text-left';

                        return (
                          <td
                            key={col.key}
                            className={`px-4 py-3.5 text-ink align-middle ${alignClass} ${col.className || ''}`}
                          >
                            {renderCellContent(row, col)}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          {paginationEnabled && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 text-xs text-ink-muted">
              <div className="flex items-center gap-3">
                <span>
                  Showing{' '}
                  <strong className="font-semibold text-ink">
                    {(currentPage - 1) * pageSize + 1}
                  </strong>
                  –
                  <strong className="font-semibold text-ink">
                    {Math.min(currentPage * pageSize, sortedData.length)}
                  </strong>{' '}
                  of <strong className="font-semibold text-ink">{sortedData.length}</strong>
                </span>

                <label className="inline-flex items-center gap-1.5">
                  <span>Rows:</span>
                  <select
                    aria-label="Rows per page"
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setPage(1);
                    }}
                    className="min-h-[30px] px-2 py-0.5 rounded-lg border border-border bg-surface text-xs text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
                  >
                    {pageSizeOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  aria-label="Previous page"
                  className="min-h-[32px] px-2.5 py-1 rounded-lg border border-border bg-surface text-ink hover:bg-canvas-subtle disabled:opacity-45 disabled:pointer-events-none inline-flex items-center gap-1 transition-colors"
                >
                  <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  Prev
                </button>
                <span className="px-2.5 font-mono text-ink">
                  {currentPage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  aria-label="Next page"
                  className="min-h-[32px] px-2.5 py-1 rounded-lg border border-border bg-surface text-ink hover:bg-canvas-subtle disabled:opacity-45 disabled:pointer-events-none inline-flex items-center gap-1 transition-colors"
                >
                  Next
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default DataTable;
