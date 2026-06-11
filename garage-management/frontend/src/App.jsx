import { Suspense, lazy } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider, useAuth } from './context/AuthContext'

const Layout = lazy(() => import('./components/layout/Layout'))
const LoginPage = lazy(() => import('./pages/LoginPage'))
const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const ReceptionPage = lazy(() => import('./pages/ReceptionPage'))
const RepairOrderPage = lazy(() => import('./pages/RepairOrderPage'))
const PaymentPage = lazy(() => import('./pages/PaymentPage'))
const CustomerPage = lazy(() => import('./pages/CustomerPage'))
const CarPage = lazy(() => import('./pages/CarPage'))
const SparePartPage = lazy(() => import('./pages/SparePartPage'))
const ReportPage = lazy(() => import('./pages/ReportPage'))
const RulesPage = lazy(() => import('./pages/RulesPage'))
const ConfigPage = lazy(() => import('./pages/ConfigPage'))

const RECEPTION_ROLES = ['ADMIN', 'MANAGER', 'RECEPTIONIST']
const PAYMENT_ROLES = ['ADMIN', 'MANAGER', 'CASHIER']
const MASTER_DATA_ROLES = ['ADMIN', 'MANAGER']

const LoadingScreen = () => (
  <div className="h-screen flex items-center justify-center">
    <div className="flex flex-col items-center gap-3">
      <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      <p className="text-gray-500 text-sm">Đang tải...</p>
    </div>
  </div>
)

const ProtectedRoute = ({ children, roles }) => {
  const { user, loading } = useAuth()

  if (loading) return <LoadingScreen />
  if (!user) return <Navigate to="/login" replace />
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />

  return children
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            style: { fontFamily: 'Plus Jakarta Sans, sans-serif', fontSize: '14px' },
            success: { iconTheme: { primary: '#10b981', secondary: '#fff' } },
            error: { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
          }}
        />
        <Suspense fallback={<LoadingScreen />}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
              <Route index element={<DashboardPage />} />
              <Route path="receptions" element={<ProtectedRoute roles={RECEPTION_ROLES}><ReceptionPage /></ProtectedRoute>} />
              <Route path="repair-orders" element={<ProtectedRoute roles={RECEPTION_ROLES}><RepairOrderPage /></ProtectedRoute>} />
              <Route path="payments" element={<ProtectedRoute roles={PAYMENT_ROLES}><PaymentPage /></ProtectedRoute>} />
              <Route path="customers" element={<ProtectedRoute roles={RECEPTION_ROLES}><CustomerPage /></ProtectedRoute>} />
              <Route path="cars" element={<ProtectedRoute roles={RECEPTION_ROLES}><CarPage /></ProtectedRoute>} />
              <Route path="spare-parts" element={<ProtectedRoute roles={MASTER_DATA_ROLES}><SparePartPage /></ProtectedRoute>} />
              <Route path="reports" element={<ProtectedRoute roles={MASTER_DATA_ROLES}><ReportPage /></ProtectedRoute>} />
              <Route path="rules" element={<ProtectedRoute roles={MASTER_DATA_ROLES}><RulesPage /></ProtectedRoute>} />
              <Route path="config" element={<ProtectedRoute roles={['ADMIN']}><ConfigPage /></ProtectedRoute>} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  )
}
