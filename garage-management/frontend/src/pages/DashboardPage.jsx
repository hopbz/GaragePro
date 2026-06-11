import { useState, useEffect } from 'react'
import { reportAPI, receptionAPI } from '../services/api'
import { formatCurrency } from '../components/common'
import { Spinner } from '../components/common'
import { useAuth } from '../context/AuthContext'
import {
  Car, Wrench, Users, TrendingUp, AlertTriangle,
  Package, Calendar, ArrowUp, ArrowDown
} from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts'

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#84cc16', '#f43f5e']

export default function DashboardPage() {
  const { user } = useAuth()
  const [stats, setStats] = useState(null)
  const [revenueData, setRevenueData] = useState(null)
  const [todayStats, setTodayStats] = useState(null)
  const [loading, setLoading] = useState(true)

  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth() + 1
  const canViewReports = user?.role === 'ADMIN' || user?.role === 'MANAGER'

  useEffect(() => {
    Promise.allSettled([
      reportAPI.dashboard(),
      canViewReports ? reportAPI.monthlyRevenue(year, month) : Promise.resolve(null),
      receptionAPI.getTodayStats(),
    ]).then(([dashResult, revResult, todayResult]) => {
      if (dashResult.status === 'fulfilled') setStats(dashResult.value?.data?.data)
      if (revResult.status === 'fulfilled' && revResult.value) setRevenueData(revResult.value?.data?.data)
      if (todayResult.status === 'fulfilled') setTodayStats(todayResult.value?.data?.data)
    }).finally(() => setLoading(false))
  }, [])

  if (loading) return <Spinner text="Đang tải dữ liệu..." />

  const statCards = [
    {
      title: 'Xe tiếp nhận hôm nay',
      value: todayStats?.received || 0,
      sub: `Còn ${todayStats?.remaining || 0} chỗ / ${todayStats?.maxAllowed || 30}`,
      icon: Car, color: 'bg-blue-500', lightColor: 'bg-blue-50', textColor: 'text-blue-600'
    },
    {
      title: 'Xe đang trong xưởng',
      value: stats?.activeReceptions || 0,
      sub: 'Đang sửa chữa',
      icon: Wrench, color: 'bg-amber-500', lightColor: 'bg-amber-50', textColor: 'text-amber-600'
    },
    {
      title: 'Doanh thu tháng này',
      value: formatCurrency(stats?.currentMonthRevenue || 0),
      sub: `Tháng ${month}/${year}`,
      icon: TrendingUp, color: 'bg-emerald-500', lightColor: 'bg-emerald-50', textColor: 'text-emerald-600',
      isLarge: true
    },
    {
      title: 'Khách hàng còn nợ',
      value: stats?.totalDebtors || 0,
      sub: 'Cần thu tiền',
      icon: AlertTriangle, color: 'bg-red-500', lightColor: 'bg-red-50', textColor: 'text-red-600'
    },
    {
      title: 'Tổng khách hàng',
      value: stats?.totalCustomers || 0,
      sub: 'Trong hệ thống',
      icon: Users, color: 'bg-purple-500', lightColor: 'bg-purple-50', textColor: 'text-purple-600'
    },
    {
      title: 'Phụ tùng sắp hết',
      value: stats?.lowStockParts || 0,
      sub: 'Cần nhập thêm',
      icon: Package, color: 'bg-rose-500', lightColor: 'bg-rose-50', textColor: 'text-rose-600'
    },
  ]

  const pieData = revenueData?.brands?.map(b => ({
    name: b.carBrand,
    value: Number(b.revenue) || 0,
  })) || []

  const barData = revenueData?.brands?.map(b => ({
    name: b.carBrand,
    'Doanh thu': Number(b.revenue) || 0,
    'Lượt sửa': Number(b.repairCount) || 0,
  })) || []

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="text-gray-500 text-sm mt-1">
            {new Date().toLocaleDateString('vi-VN', { weekday:'long', year:'numeric', month:'long', day:'numeric' })}
          </p>
        </div>
        <div className="flex items-center gap-2 bg-blue-50 text-blue-700 px-3 py-2 rounded-lg text-sm font-medium border border-blue-100">
          <Calendar size={15} />
          <span>Tháng {month}/{year}</span>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {statCards.map((card, i) => {
          const Icon = card.icon
          return (
            <div key={i} className="stat-card" style={{ animationDelay: `${i * 50}ms` }}>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <p className="text-gray-500 text-xs font-medium mb-2">{card.title}</p>
                  <p className={`font-bold ${card.isLarge ? 'text-lg' : 'text-2xl'} text-gray-900 mb-1`}>
                    {card.value}
                  </p>
                  <p className="text-gray-400 text-xs">{card.sub}</p>
                </div>
                <div className={`${card.lightColor} p-2.5 rounded-xl`}>
                  <Icon size={20} className={card.textColor} />
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Bar Chart */}
        <div className="card p-5 lg:col-span-3">
          <h2 className="section-title mb-4">Doanh thu theo hiệu xe - Tháng {month}/{year}</h2>
          {barData.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={barData} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${(v/1000000).toFixed(0)}M`} />
                <Tooltip
                  formatter={(value, name) => [
                    name === 'Doanh thu' ? formatCurrency(value) : value,
                    name
                  ]}
                />
                <Bar dataKey="Doanh thu" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center text-gray-400 text-sm">
              Chưa có dữ liệu tháng này
            </div>
          )}
        </div>

        {/* Pie Chart */}
        <div className="card p-5 lg:col-span-2">
          <h2 className="section-title mb-4">Tỉ lệ doanh thu</h2>
          {pieData.filter(d => d.value > 0).length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={pieData.filter(d => d.value > 0)} cx="50%" cy="45%"
                  outerRadius={75} innerRadius={35} dataKey="value" paddingAngle={2}>
                  {pieData.map((_, idx) => (
                    <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => formatCurrency(v)} />
                <Legend iconSize={10} iconType="circle" wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center text-gray-400 text-sm">
              Chưa có dữ liệu
            </div>
          )}
        </div>
      </div>

      {/* Today capacity bar */}
      {todayStats && (
        <div className="card p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="section-title">Công suất tiếp nhận hôm nay</h2>
            <span className="text-sm text-gray-500">
              <span className="font-bold text-gray-900">{todayStats.received}</span> / {todayStats.maxAllowed} xe
            </span>
          </div>
          <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ${
                todayStats.received / todayStats.maxAllowed >= 0.9
                  ? 'bg-red-500' : todayStats.received / todayStats.maxAllowed >= 0.7
                  ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
              style={{ width: `${Math.min((todayStats.received / todayStats.maxAllowed) * 100, 100)}%` }}
            />
          </div>
          <div className="flex justify-between mt-2 text-xs text-gray-400">
            <span>0</span>
            <span>{todayStats.remaining > 0 ? `Còn ${todayStats.remaining} chỗ` : 'Đã đầy'}</span>
            <span>{todayStats.maxAllowed}</span>
          </div>
        </div>
      )}
    </div>
  )
}
