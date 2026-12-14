import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api'
import ActivityChart from '../components/ActivityChart'
import Icon from '../components/Icon'
import TransactionsTable from '../components/TransactionsTable'
import { EmptyState, ErrorState, LoadingState, PageHeader, SectionHeader, StatCard } from '../components/Ui'
import { errorMessage, formatCurrency } from '../utils'

export default function AdminDashboard() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setError('')
    try {
      const response = await api.get('/admin/dashboard')
      setData(response.data)
    } catch (requestError) {
      setError(errorMessage(requestError))
    }
  }, [])

  useEffect(() => { load() }, [load])

  if (!data && !error) return <LoadingState label="Loading your dashboard..." />
  if (error) return <ErrorState message={error} onRetry={load} />

  const accountStats = data.account_stats || {}
  const recentCustomers = data.recent_customers || []

  return (
    <div className="page-stack">
      <PageHeader title="Good to see you" subtitle="Here is the latest overview of your banking platform." eyebrow="Administration" action={<span className="dashboard-date">{new Intl.DateTimeFormat('en', { dateStyle: 'full' }).format(new Date())}</span>} />

      <div className="metric-grid">
        <StatCard label="Customers" value={data.total_customers.toLocaleString()} note="Registered customer profiles" />
        <StatCard label="Accounts" value={data.total_accounts.toLocaleString()} note={`${accountStats.active || 0} currently active`} />
        <StatCard label="Deposits" value={formatCurrency(data.total_deposits)} note="Lifetime completed deposits" />
        <StatCard label="Withdrawals" value={formatCurrency(data.total_withdrawals)} note="Lifetime completed withdrawals" />
      </div>

      <div className="dashboard-grid">
        <section className="surface">
          <SectionHeader title="Transaction activity" subtitle="Actual ledger movements over the past seven days." />
          <ActivityChart data={data.activity} />
        </section>
        <section className="surface">
          <SectionHeader title="Account overview" subtitle="Current account status breakdown." />
          <div className="surface-body">
            {data.total_accounts === 0 ? <EmptyState title="No accounts yet" description="Create an account to see status statistics." icon="card" /> : (
              <div className="status-list">
                {[
                  ['active', 'Active accounts', accountStats.active || 0],
                  ['blocked', 'Blocked accounts', accountStats.blocked || 0],
                  ['closed', 'Closed accounts', accountStats.closed || 0],
                ].map(([status, label, count]) => (
                  <div className="status-line" key={status}>
                    <span className="status-name"><i className={`status-indicator ${status}`} />{label}</span>
                    <span className="status-value">{count}</span>
                  </div>
                ))}
                <div className="status-total"><span>Total accounts</span><strong>{data.total_accounts}</strong></div>
              </div>
            )}
            <Link to="/admin/accounts" className="btn btn-secondary btn-small dashboard-action-link">Manage accounts<Icon name="chevron" size={14} /></Link>
          </div>
        </section>
      </div>

      <div className="dashboard-lower">
        <section>
          <TransactionsTable transactions={data.recent_transactions} />
        </section>
        <section className="surface">
          <SectionHeader title="Recently joined" subtitle="Latest customer profiles." action={<Link to="/admin/customers" className="text-link">View all</Link>} />
          {recentCustomers.length ? (
            <div className="dashboard-account-list">
              {recentCustomers.map((customer) => (
                <div className="recent-customer" key={customer.id}>
                  <span className="avatar">{customer.name?.slice(0, 1).toUpperCase()}</span>
                  <div className="recent-customer-copy"><strong>{customer.name}</strong><span>{customer.email}</span></div>
                  <span className="recent-customer-count">{customer.accounts_count} accounts</span>
                </div>
              ))}
            </div>
          ) : <div className="surface-body"><EmptyState title="No customers yet" description="New customer records will be listed here." icon="people" /></div>}
        </section>
      </div>
    </div>
  )
}
