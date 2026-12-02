import { ChevronLeft, ChevronRight } from 'lucide-react';
import { PAGE_SIZE_OPTIONS } from '../../models/schemas.js';

function buildPageNumbers(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages = new Set([1, totalPages, currentPage, currentPage - 1, currentPage + 1]);
  const valid = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);

  const result = [];
  for (let i = 0; i < valid.length; i += 1) {
    if (i > 0 && valid[i] - valid[i - 1] > 1) {
      result.push(`ellipsis-${valid[i]}`);
    }
    result.push(valid[i]);
  }
  return result;
}

export function PaginationBar({ page, totalPages, total, limit, onPageChange, onLimitChange }) {
  if (total <= 0) return null;

  const startItem = (page - 1) * limit + 1;
  const endItem = Math.min(total, page * limit);
  const pageTokens = buildPageNumbers(page, totalPages);

  return (
    <nav className="pagination-bar" aria-label="Catalog pagination">
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          Showing <strong style={{ color: 'var(--text-primary)' }}>{startItem}–{endItem}</strong> of{' '}
          <strong style={{ color: 'var(--text-primary)' }}>{total}</strong> units
        </span>

        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
          Page size:
          <select
            className="select"
            style={{ width: 'auto', padding: '0.3rem 0.55rem', fontSize: '0.82rem' }}
            value={limit}
            onChange={(e) => onLimitChange(Number(e.target.value))}
            aria-label="Items per page"
          >
            {PAGE_SIZE_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt} / page
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="page-buttons">
        <button
          type="button"
          className="page-btn"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft size={15} />
        </button>

        {pageTokens.map((token) =>
          typeof token === 'string' ? (
            <span key={token} style={{ padding: '0 0.3rem', color: 'var(--text-muted)' }}>
              …
            </span>
          ) : (
            <button
              key={token}
              type="button"
              className={`page-btn ${token === page ? 'active' : ''}`}
              onClick={() => onPageChange(token)}
              aria-current={token === page ? 'page' : undefined}
            >
              {token}
            </button>
          )
        )}

        <button
          type="button"
          className="page-btn"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
        >
          <ChevronRight size={15} />
        </button>
      </div>
    </nav>
  );
}
