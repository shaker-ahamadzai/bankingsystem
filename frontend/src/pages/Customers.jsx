import { useCallback, useEffect, useState } from 'react'
import api from '../api'
import Icon from '../components/Icon'
import { EmptyState, ErrorState, LoadingState, PageHeader, Pagination, SectionHeader } from '../components/Ui'
import { errorMessage, formatDate } from '../utils'

const initialForm = { name: '', email: '', password: '' }

export default function Customers() {
  const [customers, setCustomers] = useState(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState(initialForm)
  const [search, setSearch] = useState('')
  const [appliedSearch, setAppliedSearch] = useState('')
  const [page, setPage] = useState(1)

  const load = useCallback(async () => {
    setError('')
    try {
      const { data } = await api.get('/admin/customers', {
        params: { search: appliedSearch || undefined, page },
      })
      setCustomers(data)
    } catch (requestError) {
      setError(errorMessage(requestError))
    }
  }, [appliedSearch, page])

  useEffect(() => { load() }, [load])

  const createCustomer = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setMessage('')
    try {
      await api.post('/admin/customers', form)
      setForm(initialForm)
      setMessage('Customer profile created successfully.')
      setAppliedSearch('')
      setSearch('')
      setPage(1)
      const { data } = await api.get('/admin/customers')
      setCustomers(data)
    } catch (requestError) {
      setError(errorMessage(requestError))
    } finally {
      setSaving(false)
    }
  }

  const applySearch = (event) => {
    event.preventDefault()
    setPage(1)
    setAppliedSearch(search.trim())
  }

  if (!customers && !error) return <LoadingState label="Loading customer records..." />

  return (
    <div className="page-stack">
      <PageHeader title="Customers" subtitle="Create and review customer profiles and their linked accounts." eyebrow="Customer management" action={<span className="record-count">{customers?.total || 0} registered</span>} />
      {error && <ErrorState message={error} onRetry={load} />}
      {message && <div className="toast" role="status">{message}</div>}

      <section className="form-panel">
        <div className="form-panel-header">
          <h3>Create customer profile</h3>
          <p>Customer accounts are created separately and linked to this profile.</p>
        </div>
        <form onSubmit={createCustomer} className="field-grid">
          <label className="field">
            <span className="field-label">Full name</span>
            <input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="e.g. Samira Ahmad" autoComplete="name" required maxLength="255" className="control" />
          </label>
          <label className="field">
            <span className="field-label">Email address</span>
            <input value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} type="email" placeholder="name@example.com" autoComplete="email" required maxLength="255" className="control" />
          </label>
          <label className="field">
            <span className="field-label">Temporary password</span>
            <input value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} type="password" autoComplete="new-password" minLength="8" maxLength="255" placeholder="At least 8 characters" required className="control" />
            <span className="field-hint">Share this securely with the customer so they can sign in.</span>
          </label>
          <div className="form-submit-cell">
            <button type="submit" disabled={saving} className="btn btn-primary">
              {saving ? <><span className="spinner" />Creating profile...</> : <><Icon name="plus" size={16} />Create customer</>}
            </button>
          </div>
        </form>
      </section>

      <section className="surface">
        <SectionHeader title="Customer directory" subtitle="Customer profiles and account relationships." />
        <form onSubmit={applySearch} className="table-toolbar">
          <label className="table-filter search-control">
            <Icon name="search" size={16} />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name or email" aria-label="Search customers" />
          </label>
          <button type="submit" className="btn btn-secondary btn-small">Search customers</button>
        </form>
        {!customers?.data?.length ? (
          <div className="surface-body"><EmptyState icon="people" title={appliedSearch ? 'No matching customers' : 'No customers yet'} description={appliedSearch ? 'Try another name or email address.' : 'Create the first customer profile using the form above.'} /></div>
        ) : (
          <div className="table-scroll">
            <table className="data-table directory-table">
              <thead><tr><th>Customer</th><th>Accounts</th><th>Joined</th><th>Profile</th></tr></thead>
              <tbody>
                {customers.data.map((customer) => (
                  <tr key={customer.id}>
                    <td>
                      <div className="customer-table-identity">
                        <span className="avatar">{customer.name?.slice(0, 1).toUpperCase()}</span>
                        <span><strong className="table-primary">{customer.name}</strong><small className="table-secondary">{customer.email}</small></span>
                      </div>
                    </td>
                    <td><span className="table-number">{customer.accounts?.length || 0}</span></td>
                    <td>{formatDate(customer.created_at)}</td>
                    <td><span className="customer-profile-cell">Customer</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="table-footer"><Pagination data={customers} onPage={setPage} /></div>
      </section>
    </div>
  )
}
