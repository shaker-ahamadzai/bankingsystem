import Icon from './Icon'

const metricIcons = {
  Customers: 'people',
  Accounts: 'bank',
  Deposits: 'arrowDown',
  Withdrawals: 'arrowUp',
  'Available balance': 'wallet',
}

export function PageHeader({ title, subtitle, action, eyebrow }) {
  return (
    <div className="page-heading">
      <div className="page-heading-copy">
        <div className="eyebrow">{eyebrow || 'Banking workspace'}</div>
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

export function SectionHeader({ title, subtitle, action }) {
  return (
    <div className="surface-header">
      <div>
        <h3 className="surface-title">{title}</h3>
        {subtitle && <p className="surface-subtitle">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

export function StatCard({ label, value, note, accent }) {
  return (
    <div className="metric-card">
      <div className="metric-top">
        <span className="metric-label">{label}</span>
        <span className="metric-icon"><Icon name={metricIcons[label] || 'activity'} size={16} /></span>
      </div>
      <p className="metric-value">{value}</p>
      <p className="metric-note">{note || (accent ? `${accent} overview` : 'Across all recorded activity')}</p>
    </div>
  )
}

export function StatusBadge({ status }) {
  const normalized = (status || 'unknown').toLowerCase()
  return <span className={`status-badge status-${normalized}`}>{normalized}</span>
}

export function LoadingState({ label = 'Loading...' }) {
  return <div className="loading-state"><span className="spinner" />{label}</div>
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="form-error" role="alert">
      <span>{message}</span>
      {onRetry && <button type="button" onClick={onRetry} className="btn btn-secondary btn-small" style={{ marginLeft: 12 }}>Try again</button>}
    </div>
  )
}

export function EmptyState({ title, description, icon = 'activity' }) {
  return (
    <div className="empty-state">
      <div>
        <span className="empty-icon"><Icon name={icon} /></span>
        <strong>{title}</strong>
        {description && <p>{description}</p>}
      </div>
    </div>
  )
}

export function ConfirmDialog({ open, title, message, error, confirmLabel = 'Confirm', loading, onConfirm, onClose }) {
  if (!open) return null

  return (
    <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !loading) onClose() }}>
      <div className="dialog-card" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
        <div className="dialog-heading">
          <div>
            <h2 id="dialog-title">{title}</h2>
            <p className="dialog-description">{message}</p>
            {error && <p className="form-error dialog-error" role="alert">{error}</p>}
          </div>
          <button type="button" className="icon-button" onClick={onClose} disabled={loading} aria-label="Close dialog"><Icon name="close" size={18} /></button>
        </div>
        <div className="dialog-actions">
          <button type="button" onClick={onClose} disabled={loading} className="btn btn-secondary">Cancel</button>
          <button type="button" onClick={onConfirm} disabled={loading} className="btn btn-primary">
            {loading && <span className="spinner" />}
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

export function Pagination({ data, onPage }) {
  if (!data || data.last_page <= 1) return null

  return (
    <div className="pagination">
      <span>Showing {data.from || 0}–{data.to || 0} of {data.total} records</span>
      <div className="pagination-actions">
        <button type="button" className="btn btn-secondary btn-small" disabled={!data.prev_page_url} onClick={() => onPage(data.current_page - 1)}>Previous</button>
        <span className="pagination-current">{data.current_page} / {data.last_page}</span>
        <button type="button" className="btn btn-secondary btn-small" disabled={!data.next_page_url} onClick={() => onPage(data.current_page + 1)}>Next</button>
      </div>
    </div>
  )
}
