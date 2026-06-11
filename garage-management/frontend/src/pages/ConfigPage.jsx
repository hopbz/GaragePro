import { useState, useEffect } from 'react'
import { configAPI } from '../services/api'
import { Spinner, PageHeader } from '../components/common'
import { Settings, Save, AlertTriangle } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'
import { getApiErrorMessage } from '../utils/validation'

const CONFIG_LABELS = {
  MAX_CARS_PER_DAY: { label: 'Số xe tối đa mỗi ngày', desc: 'QĐ1 - Giới hạn xe tiếp nhận trong một ngày', icon: '🚗', min: 1, max: 100 },
  MAX_CAR_BRANDS: { label: 'Số hiệu xe tối đa', desc: 'QĐ1 - Số loại hiệu xe trong danh mục', icon: '🏷️', min: 1, max: 50 },
  MAX_SPARE_PARTS: { label: 'Số vật tư tối đa', desc: 'QĐ2 - Số loại vật tư phụ tùng trong danh mục', icon: '⚙️', min: 1, max: 1000 },
  MAX_LABOR_TYPES: { label: 'Số loại tiền công tối đa', desc: 'QĐ2 - Số loại tiền công trong danh mục', icon: '🔧', min: 1, max: 500 },
}

export default function ConfigPage() {
  const [configs, setConfigs] = useState([])
  const [values, setValues] = useState({})
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const { user } = useAuth()

  const load = async () => {
    setLoading(true)
    try {
      const res = await configAPI.getAll()
      const data = res.data.data || []
      setConfigs(data)
      const v = {}
      data.forEach(c => { v[c.configKey] = c.configValue })
      setValues(v)
    } finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const saveAll = async () => {
    const nextErrors = {}
    configs.forEach(config => {
      const info = CONFIG_LABELS[config.configKey] || { min: 1, max: 999 }
      const numericValue = Number(values[config.configKey])
      if (!Number.isInteger(numericValue) || numericValue < (info.min || 1) || numericValue > (info.max || 999)) {
        nextErrors[config.configKey] = `Giá trị phải là số nguyên từ ${info.min || 1} đến ${info.max || 999}`
      }
    })
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      toast.error('Vui lòng kiểm tra lại cấu hình')
      return
    }
    setSaving(true)
    try {
      await configAPI.updateBatch(values)
      toast.success('Lưu cấu hình thành công! (QĐ6)')
      load()
    } catch (e) {
      toast.error(getApiErrorMessage(e, 'Lỗi lưu cấu hình'))
    } finally { setSaving(false) }
  }

  const hasChanges = configs.some(c => values[c.configKey] !== c.configValue)

  if (loading) return <Spinner text="Đang tải cấu hình..." />

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title="Cấu hình hệ thống"
        subtitle="Thay đổi quy định nghiệp vụ của gara (QĐ6)"
        actions={
          hasChanges && (
            <button onClick={saveAll} disabled={saving} className="btn-primary">
              <Save size={16} />
              {saving ? 'Đang lưu...' : 'Lưu tất cả thay đổi'}
            </button>
          )
        }
      />

      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
        <AlertTriangle size={18} className="text-amber-500 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-amber-700 font-medium text-sm">Lưu ý quan trọng</p>
          <p className="text-amber-600 text-xs mt-1">
            Thay đổi cấu hình sẽ ảnh hưởng trực tiếp đến hoạt động của hệ thống.
            Các thay đổi có hiệu lực ngay lập tức sau khi lưu. Chỉ ADMIN mới có quyền thực hiện.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {configs.map(config => {
          const info = CONFIG_LABELS[config.configKey] || { label: config.configKey, desc: config.description, icon: '⚙️' }
          const changed = values[config.configKey] !== config.configValue
          return (
            <div key={config.configKey} className={`card p-5 transition-all ${changed ? 'ring-2 ring-blue-500' : ''}`}>
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{info.icon}</span>
                  <div>
                    <h3 className="font-semibold text-gray-900">{info.label}</h3>
                    <p className="text-xs text-gray-500 mt-0.5">{info.desc}</p>
                  </div>
                </div>
                {changed && <span className="badge-blue text-xs">Chưa lưu</span>}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span>Giá trị hiện tại: <span className="font-bold text-gray-700">{config.configValue}</span></span>
                  {config.updatedAt && <span>Cập nhật: {new Date(config.updatedAt).toLocaleDateString('vi-VN')}</span>}
                </div>

                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={info.min || 1}
                    max={info.max || 200}
                    value={values[config.configKey] || config.configValue}
                    onChange={e => {
                      setValues({ ...values, [config.configKey]: e.target.value })
                      setErrors({ ...errors, [config.configKey]: null })
                    }}
                    className="flex-1 accent-blue-600"
                  />
                  <input
                    type="number"
                    min={info.min || 1}
                    max={info.max || 999}
                    value={values[config.configKey] || config.configValue}
                    onChange={e => {
                      setValues({ ...values, [config.configKey]: e.target.value })
                      setErrors({ ...errors, [config.configKey]: null })
                    }}
                    className="w-20 input-field text-center font-bold"
                  />
                </div>
                {errors[config.configKey] && <p className="form-error">{errors[config.configKey]}</p>}
              </div>
            </div>
          )
        })}
      </div>

      {hasChanges && (
        <div className="card p-4 bg-blue-50 border-blue-200 flex items-center justify-between">
          <p className="text-blue-700 text-sm font-medium">Bạn có thay đổi chưa được lưu</p>
          <div className="flex gap-3">
            <button onClick={load} className="btn-secondary text-sm py-1.5">Hoàn tác</button>
            <button onClick={saveAll} disabled={saving} className="btn-primary text-sm">
              <Save size={15} />{saving ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
