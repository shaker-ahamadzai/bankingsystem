export function formatCurrency(value) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'AFN',
    minimumFractionDigits: 2,
  }).format(Number(value || 0))
}

export function formatDate(value) {
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

export function typeLabel(value) {
  return value.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
}

export function errorMessage(error, fallback = 'Something went wrong.') {
  const validation = error.response?.data?.errors
  return error.response?.data?.message || (validation ? Object.values(validation).flat()[0] : null) || fallback
}
