import { useCallback, useEffect, useState } from 'react'
import api from '../api'
import Icon from '../components/Icon'
import { ConfirmDialog, ErrorState, LoadingState, PageHeader } from '../components/Ui'
import { errorMessage, formatCurrency } from '../utils'

export default function Transfer() {
  const [accounts, setAccounts] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [operationError, setOperationError] = useState('')
  const [success, setSuccess] = useState('')
  const [confirm, setConfirm] = useState(false)
  const [form, setForm] = useState({ from_account_id: '', to_account_number: '', amount: '' })

  const loadAccounts = useCallback(async () => {
    setLoadError('')
    try {
      const { data } = await api.get('/customer/accounts')
      setAccounts(data)
    } catch (requestError) {
      setLoadError(errorMessage(requestError))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadAccounts() }, [loadAccounts])

  const submit = async () => {
    setSaving(true)
    setOperationError('')
    setSuccess('')
    try {
      await api.post('/transfers', form)
      setSuccess('Transfer completed successfully.')
      setForm({ from_account_id: '', to_account_number: '', amount: '' })
      setConfirm(false)
      const response = await api.get('/customer/accounts')
      setAccounts(response.data)
    } catch (requestError) {
      setOperationError(errorMessage(requestError))
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <LoadingState label="Loading accounts..." />

  const sender = accounts.find((account) => String(account.id) === String(form.from_account_id))

  return (
    <div className="page-stack">
      <PageHeader title="Transfer money" subtitle="Move funds securely between eligible accounts." eyebrow="Payments" />
      {loadError && <ErrorState message={loadError} onRetry={loadAccounts} />}
      {success && <div className="toast" role="status">{success}</div>}
      <div className="transfer-layout">
        <form onSubmit={(event) => { event.preventDefault(); setConfirm(true) }} className="form-panel transfer-form">
          <div className="form-panel-header">
            <h3>Transfer details</h3>
            <p>Transfers are completed atomically and added to the transaction ledger.</p>
          </div>
          <label className="field">
            <span className="field-label">From account</span>
            <select value={form.from_account_id} onChange={(event) => setForm({ ...form, from_account_id: event.target.value })} required className="control">
              <option value="">Choose an active account</option>
              {accounts.filter((account) => account.status === 'active').map((account) => <option key={account.id} value={account.id}>{account.account_number} · {formatCurrency(account.balance)} available</option>)}
            </select>
            {sender && <span className="field-hint">Available balance: {formatCurrency(sender.balance)}</span>}
          </label>
          <label className="field">
            <span className="field-label">Recipient account number</span>
            <input value={form.to_account_number} onChange={(event) => setForm({ ...form, to_account_number: event.target.value.toUpperCase() })} required maxLength="20" placeholder="AFN..." autoComplete="off" className="control account-number-input" />
            <span className="field-hint">Confirm the recipient account number before proceeding.</span>
          </label>
          <label className="field">
            <span className="field-label">Transfer amount</span>
            <div className="amount-control"><span>AFN</span><input value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} type="number" min="0.01" max={sender?.balance} step="0.01" required placeholder="0.00" className="control" /></div>
          </label>
          <div className="transfer-notice"><Icon name="bank" size={16} /><span>No fee is charged for this simulated transfer. This project does not move real funds.</span></div>
          <button type="submit" disabled={!accounts.some((account) => account.status === 'active')} className="btn btn-primary transfer-review-button">Review transfer<Icon name="chevron" size={15} /></button>
        </form>
        <aside className="transfer-aside surface">
          <span className="transfer-aside-icon"><Icon name="send" size={19} /></span>
          <h3>Before you send</h3>
          <p>Transfers can only be made from an active account with enough available funds.</p>
          <ul><li>Confirm the recipient number</li><li>Review the amount before confirming</li><li>Both ledger entries post together</li></ul>
        </aside>
      </div>

      <ConfirmDialog open={confirm} title="Confirm transfer" message={sender ? `Send ${formatCurrency(form.amount)} from ${sender.account_number} to ${form.to_account_number}?` : ''} error={operationError} confirmLabel="Complete transfer" loading={saving} onConfirm={submit} onClose={() => setConfirm(false)} />
    </div>
  )
}
