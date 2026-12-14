import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import { useAuth } from './context/AuthContext'
import Accounts from './pages/Accounts'
import AdminDashboard from './pages/AdminDashboard'
import AdminTransactions from './pages/AdminTransactions'
import Customers from './pages/Customers'
import CustomerDashboard from './pages/CustomerDashboard'
import CustomerTransactions from './pages/CustomerTransactions'
import Login from './pages/Login'
import Transfer from './pages/Transfer'

function RootRedirect() {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  return <Navigate to={user.role === 'admin' ? '/admin/dashboard' : '/customer/dashboard'} replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<RootRedirect />} />

      <Route element={<ProtectedRoute role="admin" />}>
        <Route element={<Layout />}>
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/customers" element={<Customers />} />
          <Route path="/admin/accounts" element={<Accounts />} />
          <Route path="/admin/transactions" element={<AdminTransactions />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute role="customer" />}>
        <Route element={<Layout />}>
          <Route path="/customer/dashboard" element={<CustomerDashboard />} />
          <Route path="/customer/transactions" element={<CustomerTransactions />} />
          <Route path="/customer/transfer" element={<Transfer />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
