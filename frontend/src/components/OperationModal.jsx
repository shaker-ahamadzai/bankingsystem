import { useState } from 'react'
import { formatCurrency } from '../utils'
import Icon from './Icon'

export default function OperationModal({ account, mode, loading, error, onSubmit, onClose }) {
  const [amount, setAmount] = useState('')
  const [step, setStep] = useState('form')

  if (!account) return null

  const label = mode === 'deposit' ? 'Deposit' : 'Withdraw'

  return (
    <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !loading) onClose() }}>
      <div className="dialog-card" role="dialog" aria-modal="true" aria-labelledby="operation-title">
        <div className="dialog-heading">
          <div>
            <h2 id="operation-title">{label} money</h2>
            <p className="dialog-description">Account {account.account_number} · Available {formatCurrency(account.balance)}</p>
          </div>
          <button type="button" onClick={onClose} className="icon-button" aria-label="Close dialog"><Icon name="close" size={18} /></button>
        </div>

        {step === 'form' ? (
          <form onSubmit={(event) => { event.preventDefault(); setStep('confirm') }} className="form-stack">
            <label className="field">
              <span className="field-label">Amount in AFN</span>
              <input autoFocus value={amount} onChange={(event) => setAmount(event.target.value)} type="number" min="0.01" step="0.01" required className="control" placeholder="0.00" />
              <span className="field-hint">Enter a positive amount up to your available account balance for withdrawals.</span>
            </label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <div className="dialog-actions">
              <button type="button" onClick={onClose} className="btn btn-secondary">Cancel</button>
              <button type="submit" className="btn btn-primary">Review {label.toLowerCase()}</button>
            </div>
          </form>
        ) : (
          <div className="form-stack">
            <div className="transaction-review">
              <span>{label} amount</span>
              <strong>{formatCurrency(amount)}</strong>
              <small>From account {account.account_number}</small>
            </div>
            {error && <p className="form-error" role="alert">{error}</p>}
            <div className="dialog-actions">
              <button type="button" onClick={() => setStep('form')} disabled={loading} className="btn btn-secondary">Back</button>
              <button type="button" onClick={() => onSubmit(amount)} disabled={loading} className="btn btn-primary">{loading && <span className="spinner" />}{loading ? 'Processing...' : `Confirm ${label}`}</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
