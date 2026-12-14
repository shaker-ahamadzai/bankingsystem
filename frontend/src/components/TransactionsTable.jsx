import { formatCurrency, formatDate, typeLabel } from '../utils'
import { EmptyState, SectionHeader, StatusBadge } from './Ui'

export default function TransactionsTable({ transactions, compact = false }) {
  if (!transactions?.length) {
    return <EmptyState title="No transactions yet" description="Completed banking activity will appear here." />
  }

  return (
    <div className="table-frame">
      {!compact && <SectionHeader title="Recent transactions" subtitle="Latest posted activity across your banking profile." />}
      <div className="table-scroll">
      <table className="data-table">
        <thead>
          <tr>
            <th>Transaction</th>
            <th>Type</th>
            <th>Account</th>
            <th>Amount</th>
            <th>Date</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((transaction) => (
            <tr key={transaction.id}>
              <td><span className="table-primary">{transaction.reference}</span><span className="table-secondary">{transaction.operation_reference}</span></td>
              <td>{typeLabel(transaction.type)}</td>
              <td><span className="table-primary">{transaction.account?.account_number || '—'}</span>{transaction.account?.user?.name && <span className="table-secondary">{transaction.account.user.name}</span>}</td>
              <td>
                <span className="table-number" style={{ color: transaction.type === 'withdrawal' || transaction.type === 'transfer_out' ? 'var(--negative)' : 'var(--positive)' }}>
                  {transaction.type === 'withdrawal' || transaction.type === 'transfer_out' ? '−' : '+'}{formatCurrency(transaction.amount)}
                </span>
              </td>
              <td>{formatDate(transaction.created_at)}</td>
              <td><StatusBadge status={transaction.status} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </div>
  )
}
