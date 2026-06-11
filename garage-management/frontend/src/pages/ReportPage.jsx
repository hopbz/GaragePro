import { useState, useEffect } from 'react'
import { reportAPI } from '../services/api'
import { Spinner, PageHeader, formatCurrency } from '../components/common'
import { BarChart3, Download } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'

export default function ReportPage() {
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [revenueData, setRevenueData] = useState(null)
  const [inventoryData, setInventoryData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [tab, setTab] = useState('revenue')

  const load = async () => {
    setLoading(true)
    try {
      const [revRes, invRes] = await Promise.all([
        reportAPI.monthlyRevenue(year, month),
        reportAPI.monthlyInventory(year, month),
      ])
      setRevenueData(revRes.data.data)
      setInventoryData(invRes.data.data)
    } finally { setLoading(false) }
  }

  useEffect(() => { load() }, [year, month])

  const chartData = revenueData?.brands?.map(b => ({
    name: b.carBrand,
    'Doanh thu': Number(b.revenue) || 0,
    'Lượt sửa': Number(b.repairCount) || 0,
    'Tỉ lệ (%)': Number(b.ratio) || 0,
  })) || []

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader title="Báo cáo thống kê" subtitle="Báo cáo doanh số và tồn kho hàng tháng" />

      {/* Filter */}
      <div className="card p-4 flex items-center gap-4">
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-gray-700">Tháng:</label>
          <select value={month} onChange={e => setMonth(Number(e.target.value))} className="input-field w-24">
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i + 1} value={i + 1}>Tháng {i + 1}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-gray-700">Năm:</label>
          <select value={year} onChange={e => setYear(Number(e.target.value))} className="input-field w-28">
            {[2023, 2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        {revenueData && (
          <div className="ml-auto text-sm">
            <span className="text-gray-500">Tổng doanh thu:</span>
            <span className="font-bold text-emerald-600 ml-2">{formatCurrency(revenueData.totalRevenue)}</span>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-white rounded-xl p-1 border border-gray-100 w-fit shadow-sm">
        <button onClick={() => setTab('revenue')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab === 'revenue' ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-50'}`}>
          Doanh số theo hiệu xe (BM5.1)
        </button>
        <button onClick={() => setTab('inventory')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab === 'inventory' ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-50'}`}>
          Tồn kho vật tư (BM5.2)
        </button>
      </div>

      {loading ? <Spinner text="Đang tải báo cáo..." /> : (
        <>
          {tab === 'revenue' && (
            <div className="space-y-4">
              {/* Chart */}
              <div className="card p-5">
                <h2 className="section-title mb-4">Biểu đồ doanh thu - Tháng {month}/{year}</h2>
                {chartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                      <YAxis yAxisId="left" tick={{ fontSize: 11 }} tickFormatter={v => `${(v/1000000).toFixed(0)}M`} />
                      <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(v, n) => n === 'Doanh thu' ? formatCurrency(v) : v} />
                      <Legend />
                      <Bar yAxisId="left" dataKey="Doanh thu" fill="#3b82f6" radius={[4,4,0,0]} />
                      <Bar yAxisId="right" dataKey="Lượt sửa" fill="#10b981" radius={[4,4,0,0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-48 flex items-center justify-center text-gray-400">
                    Không có dữ liệu tháng {month}/{year}
                  </div>
                )}
              </div>

              {/* Table BM5.1 */}
              <div className="card overflow-hidden">
                <div className="p-4 border-b border-gray-100 flex items-center justify-between">
                  <h2 className="section-title">BM5.1 - Doanh số theo hiệu xe</h2>
                  <div className="text-xs text-gray-400">Tháng {month}/{year}</div>
                </div>
                <table className="w-full">
                  <thead>
                    <tr>
                      {['STT','Hiệu xe','Số lượt sửa','Thành tiền','Tỉ lệ'].map(h => (
                        <th key={h} className="table-header text-left">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {revenueData?.brands?.length === 0 ? (
                      <tr><td colSpan={5} className="text-center py-8 text-gray-400">Không có dữ liệu</td></tr>
                    ) : revenueData?.brands?.map((b, i) => (
                      <tr key={i} className="hover:bg-gray-50">
                        <td className="table-cell text-gray-400">{i + 1}</td>
                        <td className="table-cell font-semibold">{b.carBrand}</td>
                        <td className="table-cell">{b.repairCount}</td>
                        <td className="table-cell font-bold text-emerald-600">{formatCurrency(b.revenue)}</td>
                        <td className="table-cell">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 bg-gray-100 rounded-full h-1.5">
                              <div className="bg-blue-500 h-full rounded-full" style={{ width: `${b.ratio}%` }} />
                            </div>
                            <span className="text-xs font-medium text-gray-600">{b.ratio}%</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {revenueData?.brands?.length > 0 && (
                      <tr className="bg-gray-50 font-bold">
                        <td className="table-cell" colSpan={2}>Tổng</td>
                        <td className="table-cell">{revenueData.brands.reduce((s, b) => s + Number(b.repairCount), 0)}</td>
                        <td className="table-cell text-emerald-600">{formatCurrency(revenueData.totalRevenue)}</td>
                        <td className="table-cell">100%</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'inventory' && (
            <div className="card overflow-hidden">
              <div className="p-4 border-b border-gray-100">
                <h2 className="section-title">BM5.2 - Báo cáo tồn kho vật tư - Tháng {month}/{year}</h2>
              </div>
              <table className="w-full">
                <thead>
                  <tr>
                    {['STT','Mã VT','Tên vật tư','Tồn đầu','Phát sinh (xuất)','Tồn cuối'].map(h => (
                      <th key={h} className="table-header text-left">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {inventoryData?.inventory?.length === 0 ? (
                    <tr><td colSpan={6} className="text-center py-8 text-gray-400">Không có dữ liệu</td></tr>
                  ) : inventoryData?.inventory?.map((item, i) => (
                    <tr key={i} className="hover:bg-gray-50">
                      <td className="table-cell text-gray-400">{i + 1}</td>
                      <td className="table-cell font-mono text-xs text-blue-600">{item.partCode}</td>
                      <td className="table-cell font-medium">{item.partName}</td>
                      <td className="table-cell">{item.openingStock} {item.unit}</td>
                      <td className="table-cell text-red-500">{item.usedInMonth > 0 ? `- ${item.usedInMonth}` : 0} {item.unit}</td>
                      <td className="table-cell font-bold">
                        <span className={item.closingStock <= 5 ? 'text-red-500' : 'text-gray-700'}>
                          {item.closingStock} {item.unit}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  )
}
