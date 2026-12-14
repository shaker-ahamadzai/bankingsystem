import { formatCurrency } from '../utils'

function pointsFor(values, key, width = 620, height = 126, padding = 12, maxValue = 1) {
  const step = values.length > 1 ? (width - padding * 2) / (values.length - 1) : 0
  return values.map((value, index) => {
    const amount = Number(value[key] || 0)
    const y = height - padding - ((height - padding * 2) * amount / maxValue)
    return { x: padding + index * step, y, value: amount, date: value.date }
  })
}

function line(points) {
  return points.map((point) => `${point.x},${point.y}`).join(' ')
}

export default function ActivityChart({ data = [] }) {
  const maxValue = Math.max(1, ...data.flatMap((item) => [Number(item.credits || 0), Number(item.debits || 0)]))
  const credits = pointsFor(data, 'credits', 620, 126, 12, maxValue)
  const debits = pointsFor(data, 'debits', 620, 126, 12, maxValue)
  const total = data.reduce((sum, item) => sum + Number(item.credits || 0) + Number(item.debits || 0), 0)
  const count = data.reduce((sum, item) => sum + Number(item.count || 0), 0)

  return (
    <div className="activity-chart">
      <div className="chart-summary">
        <div><strong>{formatCurrency(total)}</strong><span>Transaction volume · 7 days</span></div>
        <div className="chart-legend"><span><i className="legend-dot" />Credits</span><span><i className="legend-dot debit" />Debits</span></div>
      </div>
      <svg className="activity-svg" viewBox="0 0 640 166" role="img" aria-label={`Banking activity chart showing ${count} transactions in the last seven days`}>
        <line x1="12" y1="13" x2="628" y2="13" className="chart-gridline" />
        <line x1="12" y1="63" x2="628" y2="63" className="chart-gridline" />
        <line x1="12" y1="113" x2="628" y2="113" className="chart-gridline" />
        <polyline points={line(debits)} className="chart-debit" />
        <polyline points={line(credits)} className="chart-credit" />
        {credits.map((point, index) => <circle key={point.date} cx={point.x} cy={point.y} r="3" className="chart-dot"><title>{point.date}: credits {formatCurrency(point.value)}, debits {formatCurrency(debits[index]?.value)}</title></circle>)}
        {data.map((item, index) => (
          <text key={item.date} x={credits[index]?.x} y="153" textAnchor="middle" className="chart-label">
            {new Intl.DateTimeFormat('en', { weekday: 'short' }).format(new Date(`${item.date}T12:00:00`))}
          </text>
        ))}
      </svg>
      <p className="chart-footnote">{count} recorded {count === 1 ? 'transaction' : 'transactions'} · values reflect completed ledger activity</p>
    </div>
  )
}
