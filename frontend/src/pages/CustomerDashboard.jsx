import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api'
import ActivityChart from '../components/ActivityChart'
import Icon from '../components/Icon'
import OperationModal from '../components/OperationModal'
import TransactionsTable from '../components/TransactionsTable'
import { ErrorState, LoadingState, PageHeader, SectionHeader, StatCard, StatusBadge } from '../components/Ui'
import { errorMessage, formatCurrency } from '../utils'

export default function CustomerDashboard() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [operation, setOperation] = useState(null)
  const [operationError, setOperationError] = useState('')
  const [saving, setSaving] = useState(false)
  const [copied, setCopied] = useState('')

  const load = useCallback(async () => {
    setError('')
    try {
      const response = await api.get('/customer/dashboard')
      setData(response.data)
    } catch (requestError) {
      setError(errorMessage(requestError))
    }
  }, [])

  useEffect(() => { load() }, [load])

  const submitOperation = async (amount) => {
    setSaving(true)
    setOperationError('')
    try {
      await api.post(`/accounts/${operation.account.id}/${operation.mode === 'withdrawal' ? 'withdraw' : 'deposit'}`, { amount })
      setOperation(null)
      await load()
    } catch (requestError) {
      setOperationError(errorMessage(requestError))
    } finally {
      setSaving(false)
    }
  }

  if (!data && !error) return <LoadingState label="Loading account overview..." />
  if (error) return <ErrorState message={error} onRetry={load} />

  const copyAccount = async (accountNumber) => {
    try {
      await navigator.clipboard.writeText(accountNumber)
      setCopied(accountNumber)
    } catch {
      setOperationError('Could not copy the account number. Please copy it manually.')
    }
  }

  return (
    <div className="page-stack">
      <PageHeader title="Welcome back" subtitle="Your accounts and recent banking activity at a glance." eyebrow="Personal banking" />
      {operationError && !operation && <div className="form-error" role="alert">{operationError}</div>}
      {copied && <div className="toast" role="status">Account number {copied} copied to clipboard.</div>}
      <section className="balance-banner">
        <p className="balance-label">Total available balance</p>
        <p className="balance-amount">{formatCurrency(data.available_balance)}</p>
        <p className="balance-caption">Across {data.account_count} {data.account_count === 1 ? 'account' : 'accounts'} · AFN</p>
        <div className="balance-accounts">
          {data.accounts.slice(0, 2).map((account) => (
            <span className="account-chip" key={account.id}>
              <Icon name="card" size={14} />{account.account_number}
              <button type="button" onClick={() => copyAccount(account.account_number)} aria-label={`Copy account number ${account.account_number}`} title="Copy account number"><Icon name="copy" size={13} /></button>
            </span>
          ))}
          {data.accounts.length > 2 && <span className="account-chip">+{data.accounts.length - 2} more</span>}
        </div>
        <div className="quick-actions">
          {data.accounts.some((account) => account.status === 'active') && (
            <>
              <button type="button" onClick={() => { setOperationError(''); setOperation({ account: data.accounts.find((account) => account.status === 'active'), mode: 'deposit' }) }} className="quick-action"><Icon name="arrowDown" size={14} />Deposit</button>
              <button type="button" onClick={() => { setOperationError(''); setOperation({ account: data.accounts.find((account) => account.status === 'active'), mode: 'withdrawal' }) }} className="quick-action"><Icon name="arrowUp" size={14} />Withdraw</button>
            </>
          )}
          <Link to="/customer/transfer" className="quick-action"><Icon name="send" size={14} />Transfer</Link>
        </div>
      </section>

      <div className="metric-grid customer-metric-grid">
        <StatCard label="Deposits" value={formatCurrency(data.deposit_total)} note="Lifetime posted deposits" />
        <StatCard label="Withdrawals" value={formatCurrency(data.withdrawal_total)} note="Lifetime posted withdrawals" />
        <StatCard label="Accounts" value={data.account_count.toLocaleString()} note="Your linked bank accounts" />
      </div>

      <div className="dashboard-grid">
        <section className="surface">
          <SectionHeader title="Your accounts" subtitle="Balances and status for each account." />
          <div className="customer-account-list">
          {data.accounts.map((account) => (
            <div key={account.id} className="customer-account-card">
              <div className="customer-account-top">
                <span className="account-card-icon"><Icon name="card" size={17} /></span>
                <div className="account-row-copy"><strong>{account.account_number}</strong><span>AFN · Personal account</span></div>
                <StatusBadge status={account.status} />
              </div>
              <p className="customer-account-balance">{formatCurrency(account.balance)}</p>
              <button type="button" onClick={() => copyAccount(account.account_number)} className="account-copy-action"><Icon name={copied === account.account_number ? 'check' : 'copy'} size={13} />{copied === account.account_number ? 'Copied' : 'Copy account number'}</button>
              {account.status === 'active' && (
                <div className="customer-account-actions">
                  <button type="button" onClick={() => { setOperationError(''); setOperation({ account, mode: 'deposit' }) }} className="btn btn-secondary btn-small"><Icon name="arrowDown" size={13} />Deposit</button>
                  <button type="button" onClick={() => { setOperationError(''); setOperation({ account, mode: 'withdrawal' }) }} className="btn btn-secondary btn-small"><Icon name="arrowUp" size={13} />Withdraw</button>
                </div>
              )}
            </div>
          ))}
          {!data.accounts.length && <div className="surface-body">No bank accounts have been linked to your profile yet.</div>}
          </div>
        </section>
        <section className="surface">
          <SectionHeader title="Account activity" subtitle="Your actual activity from the last seven days." />
          <ActivityChart data={data.activity} />
        </section>
      </div>

      <TransactionsTable transactions={data.recent_transactions} />

      <OperationModal key={operation ? `${operation.account.id}-${operation.mode}` : 'closed'} account={operation?.account} mode={operation?.mode} loading={saving} error={operationError} onSubmit={submitOperation} onClose={() => setOperation(null)} />
    </div>
  )
}
