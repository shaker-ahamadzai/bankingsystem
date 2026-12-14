import { useCallback, useEffect, useState } from 'react'
import api from '../api'
import Icon from '../components/Icon'
import { ConfirmDialog, EmptyState, ErrorState, LoadingState, PageHeader, Pagination, SectionHeader, StatusBadge } from '../components/Ui'
import { errorMessage, formatCurrency } from '../utils'

export default function Accounts() {
  const [accounts, setAccounts] = useState(null)
  const [customers, setCustomers] = useState([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [form, setForm] = useState({ user_id: '', initial_balance: '0' })
  const [pendingStatus, setPendingStatus] = useState(null)
  const [search, setSearch] = useState('')
  const [appliedSearch, setAppliedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)

  const load = useCallback(async () => {
    setError('')
    try {
      const [accountResponse, customerResponse] = await Promise.all([
        api.get('/admin/accounts', { params: { search: appliedSearch || undefined, status: statusFilter || undefined, page } }),
        api.get('/admin/customers', { params: { per_page: 100 } }),
      ])
      setAccounts(accountResponse.data)
      setCustomers(customerResponse.data.data)
    } catch (requestError) {
      setError(errorMessage(requestError))
    }
  }, [appliedSearch, statusFilter, page])

  useEffect(() => { load() }, [load])

  const createAccount = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setMessage('')
    try {
      await api.post('/admin/accounts', form)
      setForm({ user_id: '', initial_balance: '0' })
      setMessage('Bank account created and assigned to the customer.')
      setAppliedSearch('')
      setSearch('')
      setStatusFilter('')
      setPage(1)
      const [accountResponse, customerResponse] = await Promise.all([
        api.get('/admin/accounts'),
        api.get('/admin/customers', { params: { per_page: 100 } }),
      ])
      setAccounts(accountResponse.data)
      setCustomers(customerResponse.data.data)
    } catch (requestError) {
      setError(errorMessage(requestError))
    } finally {
      setSaving(false)
    }
  }

  const updateStatus = async () => {
    setSaving(true)
    setError('')
    setMessage('')
    try {
      await api.patch(`/admin/accounts/${pendingStatus.account.id}/status`, { status: pendingStatus.status })
      setPendingStatus(null)
      setMessage(`Account status changed to ${pendingStatus.status}.`)
      await load()
    } catch (requestError) {
      setError(errorMessage(requestError))
    } finally {
      setSaving(false)
    }
  }

  const applyFilters = (event) => {
    event.preventDefault()
    setPage(1)
    setAppliedSearch(search.trim())
  }

  if (!accounts && !error) return <LoadingState label="Loading account records..." />

  return (
    <div className="page-stack">
      <PageHeader title="Accounts" subtitle="Open AFN accounts, review balances, and manage account access." eyebrow="Account management" action={<span className="record-count">{accounts?.total || 0} accounts</span>} />
      {error && <ErrorState message={error} onRetry={load} />}
      {message && <div className="toast" role="status">{message}</div>}

      <section className="form-panel">
        <div className="form-panel-header">
          <h3>Open a bank account</h3>
          <p>Every account starts in AFN. Any opening balance is recorded in the ledger as a deposit.</p>
        </div>
        <form onSubmit={createAccount} className="field-grid">
          <label className="field">
            <span className="field-label">Customer</span>
            <select value={form.user_id} onChange={(event) => setForm({ ...form, user_id: event.target.value })} required className="control">
              <option value="">Select a customer</option>
              {customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name} · {customer.email}</option>)}
            </select>
          </label>
          <label className="field">
            <span className="field-label">Opening deposit</span>
            <div className="amount-control"><span>AFN</span><input value={form.initial_balance} onChange={(event) => setForm({ ...form, initial_balance: event.target.value })} type="number" min="0" max="9999999999999.99" step="0.01" required className="control" /></div>
            <span className="field-hint">Use 0.00 to open with no balance.</span>
          </label>
          <div className="field-full form-actions">
            <button type="submit" disabled={saving || customers.length === 0} className="btn btn-primary">
              {saving ? <><span className="spinner" />Opening account...</> : <><Icon name="plus" size={16} />Open account</>}
            </button>
          </div>
          {!customers.length && <div className="field-full form-error">Create a customer profile before opening an account.</div>}
        </form>
      </section>

      <section className="surface">
        <SectionHeader title="Account directory" subtitle="Search by account number or customer and filter by current status." />
        <form onSubmit={applyFilters} className="table-toolbar">
          <label className="table-filter search-control">
            <Icon name="search" size={16} />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Account number or customer" aria-label="Search accounts" />
          </label>
          <select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1) }} className="control filter-select" aria-label="Filter by account status">
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="blocked">Blocked</option>
            <option value="closed">Closed</option>
          </select>
          <button type="submit" className="btn btn-secondary btn-small">Apply filters</button>
        </form>
        {!accounts?.data?.length ? (
          <div className="surface-body"><EmptyState icon="card" title="No accounts found" description="Try adjusting the filters or open a new customer account." /></div>
        ) : (
          <div className="table-scroll">
            <table className="data-table directory-table">
              <thead><tr><th>Account</th><th>Customer</th><th>Balance</th><th>Status</th><th>Manage</th></tr></thead>
              <tbody>
                {accounts.data.map((account) => (
                  <tr key={account.id}>
                    <td><span className="table-primary">{account.account_number}</span><span className="table-secondary">AFN · Created {new Date(account.created_at).toLocaleDateString()}</span></td>
                    <td><span className="table-primary">{account.user?.name}</span><span className="table-secondary">{account.user?.email}</span></td>
                    <td><span className="table-number">{formatCurrency(account.balance)}</span></td>
                    <td><StatusBadge status={account.status} /></td>
                    <td>
                      <select value="" onChange={(event) => setPendingStatus({ account, status: event.target.value })} className="control table-status-control" aria-label={`Change status for ${account.account_number}`}>
                        <option value="" disabled>Change status</option>
                        {['active', 'blocked', 'closed'].filter((status) => status !== account.status).map((status) => <option key={status} value={status}>{status[0].toUpperCase() + status.slice(1)}</option>)}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="table-footer"><Pagination data={accounts} onPage={setPage} /></div>
      </section>

      <ConfirmDialog open={Boolean(pendingStatus)} title="Update account status" message={pendingStatus ? `Change ${pendingStatus.account.account_number} to ${pendingStatus.status}? Transactions are only allowed while an account is active.` : ''} confirmLabel="Update status" loading={saving} onConfirm={updateStatus} onClose={() => setPendingStatus(null)} />
    </div>
  )
}
