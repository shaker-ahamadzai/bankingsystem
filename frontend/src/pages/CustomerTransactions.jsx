import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import api from '../api'
import TransactionsTable from '../components/TransactionsTable'
import { EmptyState, ErrorState, LoadingState, PageHeader, Pagination, SectionHeader } from '../components/Ui'
import { errorMessage } from '../utils'

export default function CustomerTransactions() {
  const [searchParams, setSearchParams] = useSearchParams()
  const appliedReference = searchParams.get('reference') || ''
  const [accounts, setAccounts] = useState([])
  const [data, setData] = useState(null)
  const [accountId, setAccountId] = useState('')
  const [reference, setReference] = useState(appliedReference)
  const [page, setPage] = useState(1)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setError('')
    try {
      const [accountResponse, transactionResponse] = await Promise.all([
        api.get('/customer/accounts'),
        api.get('/customer/transactions', { params: { account_id: accountId || undefined, reference: appliedReference || undefined, page } }),
      ])
      setAccounts(accountResponse.data)
      setData(transactionResponse.data)
    } catch (requestError) {
      setError(errorMessage(requestError))
    }
  }, [accountId, appliedReference, page])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    setReference(appliedReference)
    setPage(1)
  }, [appliedReference])

  const applyFilters = (event) => {
    event.preventDefault()
    setPage(1)
    const value = reference.trim()
    setSearchParams(value ? { reference: value } : {}, { replace: true })
  }

  if (!data && !error) return <LoadingState label="Loading your transaction history..." />

  return (
    <div className="page-stack">
      <PageHeader title="Transaction history" subtitle="Review your deposits, withdrawals, and transfers." eyebrow="Your activity" action={<span className="record-count">{data?.total || 0} records</span>} />
      {error && <ErrorState message={error} onRetry={load} />}
      <section className="surface">
        <SectionHeader title="Find a transaction" subtitle="Filter by account or search using a transaction or operation reference." />
        <form onSubmit={applyFilters} className="filter-row">
          <label className="field filter-control">
            <span className="field-label">Account</span>
            <select value={accountId} onChange={(event) => setAccountId(event.target.value)} className="control">
              <option value="">All my accounts</option>
              {accounts.map((account) => <option key={account.id} value={account.id}>{account.account_number}</option>)}
            </select>
          </label>
          <label className="field filter-control search-field">
            <span className="field-label">Transaction reference</span>
            <input value={reference} onChange={(event) => setReference(event.target.value)} placeholder="Search transaction or operation reference" className="control" maxLength="50" />
          </label>
          <button type="submit" className="btn btn-primary filter-submit">Apply filters</button>
        </form>
        {!data?.data?.length ? (
          <div className="surface-body"><EmptyState icon="activity" title="No transactions found" description="Your matching activity will appear here once posted." /></div>
        ) : <TransactionsTable transactions={data.data} compact />}
        <div className="table-footer"><Pagination data={data} onPage={setPage} /></div>
      </section>
    </div>
  )
}
