import { Outlet, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import {
  LayoutDashboard,
  Car,
  Wrench,
  CreditCard,
  Users,
  Package,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  Bell,
  Search,
  SlidersHorizontal,
} from 'lucide-react'
import toast from 'react-hot-toast'

const navItems = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { path: '/receptions', label: 'Tiếp nhận xe', icon: Car, roles: ['ADMIN', 'MANAGER', 'RECEPTIONIST'] },
  { path: '/repair-orders', label: 'Phiếu sửa chữa', icon: Wrench, roles: ['ADMIN', 'MANAGER', 'RECEPTIONIST'] },
  { path: '/payments', label: 'Thu tiền', icon: CreditCard, roles: ['ADMIN', 'MANAGER', 'CASHIER'] },
  { path: '/customers', label: 'Khách hàng', icon: Users, roles: ['ADMIN', 'MANAGER', 'RECEPTIONIST'] },
  { path: '/cars', label: 'Quản lý xe', icon: Car, roles: ['ADMIN', 'MANAGER', 'RECEPTIONIST'] },
  { path: '/spare-parts', label: 'Vật tư / Công', icon: Package, roles: ['ADMIN', 'MANAGER'] },
  { path: '/reports', label: 'Báo cáo', icon: BarChart3, roles: ['ADMIN', 'MANAGER'] },
  { path: '/rules', label: 'Quy định', icon: SlidersHorizontal, roles: ['ADMIN', 'MANAGER'] },
  { path: '/config', label: 'Cấu hình', icon: Settings, roles: ['ADMIN'] },
]

const roleLabel = {
  ADMIN: 'Quản trị viên',
  MANAGER: 'Quản lý',
  RECEPTIONIST: 'Lễ tân',
  CASHIER: 'Thu ngân',
}

const roleColor = {
  ADMIN: 'bg-purple-500',
  MANAGER: 'bg-blue-500',
  RECEPTIONIST: 'bg-emerald-500',
  CASHIER: 'bg-amber-500',
}

const searchablePaths = new Set([
  '/receptions',
  '/repair-orders',
  '/payments',
  '/customers',
  '/cars',
  '/spare-parts',
])

export default function Layout() {
  const { user, logout, hasRole } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [quickSearch, setQuickSearch] = useState('')

  const handleLogout = () => {
    logout()
    toast.success('Đã đăng xuất')
    navigate('/login')
  }

  const visibleItems = navItems.filter((item) =>
    !item.roles || item.roles.some((role) => hasRole(role))
  )

  useEffect(() => {
    const params = new URLSearchParams(location.search)
    setQuickSearch(params.get('keyword') || '')
  }, [location.pathname, location.search])

  const handleQuickSearchSubmit = (event) => {
    if (event.key !== 'Enter') return
    const keyword = quickSearch.trim()
    const targetPath = searchablePaths.has(location.pathname) ? location.pathname : '/receptions'
    navigate(keyword ? `${targetPath}?keyword=${encodeURIComponent(keyword)}` : targetPath)
  }

  return (
    <div className="flex h-screen overflow-hidden bg-slate-100">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`
          fixed inset-y-0 left-0 z-30 w-64 bg-slate-900 flex flex-col
          transform transition-transform duration-300 ease-in-out
          lg:relative lg:translate-x-0
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        <div className="flex items-center justify-between px-5 py-5 border-b border-slate-700">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg">
              <Wrench size={18} className="text-white" />
            </div>
            <div>
              <div className="text-white font-bold text-base tracking-tight">GaraPro</div>
              <div className="text-slate-400 text-xs">Quản lý Gara Ô Tô</div>
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-slate-400 hover:text-white">
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {visibleItems.map(({ path, label, icon: Icon, exact }) => (
            <NavLink
              key={path}
              to={path}
              end={exact}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                isActive ? 'sidebar-item-active' : 'sidebar-item-inactive'
              }
            >
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="px-3 py-4 border-t border-slate-700">
          <div className="flex items-center gap-3 px-2 py-2 rounded-lg">
            <div className={`w-8 h-8 ${roleColor[user?.role] || 'bg-slate-600'} rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0`}>
              {user?.fullName?.[0] || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-white text-sm font-medium truncate">{user?.fullName}</div>
              <div className="text-slate-400 text-xs">{roleLabel[user?.role] || user?.role}</div>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="mt-1 w-full flex items-center gap-2 px-3 py-2 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-lg transition-all text-sm"
          >
            <LogOut size={16} />
            <span>Đăng xuất</span>
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="bg-white border-b border-gray-100 px-4 py-3 flex items-center justify-between flex-shrink-0 shadow-sm">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg"
            >
              <Menu size={20} />
            </button>
            <div className="hidden sm:flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5">
              <Search size={15} className="text-gray-400" />
              <input
                value={quickSearch}
                onChange={(event) => setQuickSearch(event.target.value)}
                onKeyDown={handleQuickSearchSubmit}
                placeholder="Tìm kiếm nhanh..."
                className="bg-transparent text-sm outline-none w-48 text-gray-600 placeholder-gray-400"
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button className="relative p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg">
              <Bell size={18} />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full"></span>
            </button>
            <div className="flex items-center gap-2 pl-2 border-l border-gray-200">
              <div className={`w-8 h-8 ${roleColor[user?.role] || 'bg-blue-600'} rounded-full flex items-center justify-center text-white text-xs font-bold`}>
                {user?.fullName?.[0] || 'U'}
              </div>
              <span className="hidden sm:block text-sm font-medium text-gray-700">{user?.fullName}</span>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
