import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import api from '../api'
import TransactionsTable from '../components/TransactionsTable'
import { EmptyState, ErrorState, LoadingState, PageHeader, Pagination, SectionHeader } from '../components/Ui'
import { errorMessage } from '../utils'

export default function AdminTransactions() {
  const [searchParams, setSearchParams] = useSearchParams()
  const appliedReference = searchParams.get('reference') || ''
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [type, setType] = useState('')
  const [reference, setReference] = useState(appliedReference)
  const [page, setPage] = useState(1)

  const load = useCallback(async () => {
    setError('')
    try {
      const response = await api.get('/admin/transactions', {
        params: { type: type || undefined, reference: appliedReference || undefined, page },
      })
      setData(response.data)
    } catch (requestError) {
      setError(errorMessage(requestError))
    }
  }, [type, appliedReference, page])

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

  const clearFilters = () => {
    setType('')
    setReference('')
    setPage(1)
    setSearchParams({}, { replace: true })
  }

  if (!data && !error) return <LoadingState label="Loading the transaction ledger..." />

  return (
    <div className="page-stack">
      <PageHeader title="Transaction history" subtitle="Search and review posted deposits, withdrawals, and transfers." eyebrow="Ledger" action={<span className="record-count">{data?.total || 0} matching records</span>} />
      {error && <ErrorState message={error} onRetry={load} />}
      <section className="surface">
        <SectionHeader title="Filter transactions" subtitle="Search by transaction or operation reference and optionally filter by type." />
        <form onSubmit={applyFilters} className="filter-row">
          <label className="field filter-control">
            <span className="field-label">Transaction type</span>
            <select value={type} onChange={(event) => setType(event.target.value)} className="control">
              <option value="">All transaction types</option>
              <option value="deposit">Deposit</option>
              <option value="withdrawal">Withdrawal</option>
              <option value="transfer_in">Transfer received</option>
              <option value="transfer_out">Transfer sent</option>
            </select>
          </label>
          <label className="field filter-control search-field">
            <span className="field-label">Transaction reference</span>
            <input value={reference} onChange={(event) => setReference(event.target.value)} placeholder="Search transaction or operation reference" className="control" maxLength="50" />
          </label>
          <div className="filter-actions">
            <button type="button" onClick={clearFilters} className="btn btn-secondary">Clear</button>
            <button type="submit" className="btn btn-primary"><span className="search-button-icon">⌕</span>Apply filters</button>
          </div>
        </form>
        {!data?.data?.length ? (
          <div className="surface-body"><EmptyState icon="activity" title="No transactions found" description="No ledger entries match these filters. Try broadening your search." /></div>
        ) : <TransactionsTable transactions={data.data} compact />}
        <div className="table-footer"><Pagination data={data} onPage={setPage} /></div>
      </section>
    </div>
  )
}
