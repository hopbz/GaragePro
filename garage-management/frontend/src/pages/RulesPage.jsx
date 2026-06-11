import { useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import {
  Car,
  ClipboardList,
  Package,
  Plus,
  RefreshCw,
  Save,
  SlidersHorizontal,
  Trash2,
  Wrench,
} from 'lucide-react'
import { carBrandAPI, configAPI, sparePartAPI } from '../services/api'
import { EmptyState, PageHeader, SearchInput, Spinner, formatCurrency } from '../components/common'
import { getApiErrorMessage } from '../utils/validation'
import { matchesSearch } from '../utils/search'
import { useAuth } from '../context/AuthContext'

const CONFIG_RULES = {
  MAX_CARS_PER_DAY: {
    label: 'Số xe tiếp nhận tối đa mỗi ngày',
    description: 'Áp dụng khi tạo phiếu tiếp nhận xe.',
    min: 1,
    max: 100,
  },
  MAX_CAR_BRANDS: {
    label: 'Số hãng xe tối đa',
    description: 'Áp dụng khi thêm hãng xe mới.',
    min: 1,
    max: 100,
  },
  MAX_SPARE_PARTS: {
    label: 'Số vật tư tối đa',
    description: 'Áp dụng khi thêm vật tư / phụ tùng mới.',
    min: 1,
    max: 2000,
  },
  MAX_LABOR_TYPES: {
    label: 'Số loại tiền công tối đa',
    description: 'Áp dụng khi thêm loại công sửa chữa mới.',
    min: 1,
    max: 1000,
  },
}

const emptyLaborForm = {
  code: '',
  name: '',
  price: '',
  description: '',
}

export default function RulesPage() {
  const { user } = useAuth()
  const canManageLimits = user?.role === 'ADMIN'
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [brands, setBrands] = useState([])
  const [laborTypes, setLaborTypes] = useState([])
  const [categories, setCategories] = useState([])
  const [configs, setConfigs] = useState([])
  const [configValues, setConfigValues] = useState({})
  const [brandSearch, setBrandSearch] = useState('')
  const [laborSearch, setLaborSearch] = useState('')
  const [brandForm, setBrandForm] = useState({ name: '', country: '' })
  const [editingBrandId, setEditingBrandId] = useState(null)
  const [brandDraft, setBrandDraft] = useState({ name: '', country: '' })
  const [laborForm, setLaborForm] = useState(emptyLaborForm)
  const [editingLaborId, setEditingLaborId] = useState(null)

  const load = async () => {
    setLoading(true)
    try {
      const [brandRes, laborRes, categoryRes, configRes] = await Promise.all([
        carBrandAPI.getAll(),
        sparePartAPI.getLaborTypes(),
        sparePartAPI.getCategories(),
        canManageLimits ? configAPI.getAll() : Promise.resolve({ data: { data: [] } }),
      ])
      const nextConfigs = configRes.data.data || []
      const values = {}
      nextConfigs.forEach((item) => {
        values[item.configKey] = item.configValue
      })
      setBrands(brandRes.data.data || [])
      setLaborTypes(laborRes.data.data || [])
      setCategories(categoryRes.data.data || [])
      setConfigs(nextConfigs)
      setConfigValues(values)
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Không thể tải quy định'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [canManageLimits])

  const filteredBrands = useMemo(
    () => brands.filter((brand) => matchesSearch(brandSearch, brand.name, brand.country)),
    [brands, brandSearch]
  )

  const filteredLaborTypes = useMemo(
    () => laborTypes.filter((labor) => matchesSearch(laborSearch, labor.code, labor.name, labor.price, labor.description)),
    [laborTypes, laborSearch]
  )

  const editableConfigs = useMemo(
    () => configs.filter((config) => CONFIG_RULES[config.configKey]),
    [configs]
  )

  const hasConfigChanges = editableConfigs.some(
    (config) => String(configValues[config.configKey] ?? '') !== String(config.configValue ?? '')
  )

  const submitBrand = async (event) => {
    event.preventDefault()
    const name = brandForm.name.trim()
    if (!name) {
      toast.error('Vui lòng nhập tên hãng xe')
      return
    }
    setSaving(true)
    try {
      await carBrandAPI.create({
        name,
        country: brandForm.country.trim() || null,
      })
      setBrandForm({ name: '', country: '' })
      toast.success('Đã thêm hãng xe mới')
      await load()
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Không thể thêm hãng xe'))
    } finally {
      setSaving(false)
    }
  }

  const startEditBrand = (brand) => {
    setEditingBrandId(brand.id)
    setBrandDraft({ name: brand.name || '', country: brand.country || '' })
  }

  const saveBrand = async (brandId) => {
    const name = brandDraft.name.trim()
    if (!name) {
      toast.error('Tên hãng xe không được để trống')
      return
    }
    setSaving(true)
    try {
      await carBrandAPI.update(brandId, {
        name,
        country: brandDraft.country.trim() || null,
      })
      setEditingBrandId(null)
      toast.success('Đã cập nhật hãng xe')
      await load()
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Không thể cập nhật hãng xe'))
    } finally {
      setSaving(false)
    }
  }

  const deleteBrand = async (brand) => {
    if (!window.confirm(`Xóa hãng xe "${brand.name}" khỏi danh mục?`)) return
    setSaving(true)
    try {
      await carBrandAPI.delete(brand.id)
      toast.success('Đã xóa hãng xe')
      await load()
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Không thể xóa hãng xe'))
    } finally {
      setSaving(false)
    }
  }

  const submitLabor = async (event) => {
    event.preventDefault()
    const payload = {
      code: laborForm.code.trim().toUpperCase(),
      name: laborForm.name.trim(),
      price: Number(laborForm.price),
      description: laborForm.description.trim() || null,
    }
    if (!payload.code || !payload.name || Number.isNaN(payload.price) || payload.price < 0) {
      toast.error('Vui lòng nhập đủ mã, tên và giá tiền công hợp lệ')
      return
    }
    setSaving(true)
    try {
      if (editingLaborId) {
        await sparePartAPI.updateLaborType(editingLaborId, payload)
        toast.success('Đã cập nhật loại tiền công')
      } else {
        await sparePartAPI.createLaborType(payload)
        toast.success('Đã thêm loại tiền công')
      }
      setEditingLaborId(null)
      setLaborForm(emptyLaborForm)
      await load()
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Không thể lưu loại tiền công'))
    } finally {
      setSaving(false)
    }
  }

  const startEditLabor = (labor) => {
    setEditingLaborId(labor.id)
    setLaborForm({
      code: labor.code || '',
      name: labor.name || '',
      price: labor.price ?? '',
      description: labor.description || '',
    })
  }

  const saveConfigs = async () => {
    const payload = {}
    for (const config of editableConfigs) {
      const meta = CONFIG_RULES[config.configKey]
      const value = Number(configValues[config.configKey])
      if (!Number.isInteger(value) || value < meta.min || value > meta.max) {
        toast.error(`${meta.label} phải từ ${meta.min} đến ${meta.max}`)
        return
      }
      payload[config.configKey] = String(value)
    }
    setSaving(true)
    try {
      await configAPI.updateBatch(payload)
      toast.success('Đã lưu giới hạn quy định')
      await load()
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Không thể lưu giới hạn quy định'))
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <Spinner text="Đang tải quy định..." />

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title="Quy định"
        subtitle="Thiết lập danh mục và giới hạn nghiệp vụ dùng chung cho gara"
        actions={(
          <button onClick={load} className="btn-secondary text-sm">
            <RefreshCw size={16} />
            Tải lại
          </button>
        )}
      />

      <div className="grid grid-cols-1 xl:grid-cols-[1.1fr_0.9fr] gap-5">
        <section className="card">
          <div className="p-4 border-b border-gray-100 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Car className="text-blue-600" size={20} />
              <div>
                <h2 className="section-title">Hãng xe</h2>
                <p className="text-xs text-gray-500">Thêm hãng xe mới để dùng ngay ở màn thêm xe.</p>
              </div>
            </div>
            <SearchInput value={brandSearch} onChange={setBrandSearch} placeholder="Tìm hãng, quốc gia..." className="w-56" />
          </div>

          <form onSubmit={submitBrand} className="p-4 border-b border-gray-100 grid grid-cols-1 md:grid-cols-[1fr_1fr_auto] gap-3">
            <input
              value={brandForm.name}
              onChange={(event) => setBrandForm({ ...brandForm, name: event.target.value })}
              className="input-field"
              placeholder="Tên hãng xe, ví dụ: Mazda"
            />
            <input
              value={brandForm.country}
              onChange={(event) => setBrandForm({ ...brandForm, country: event.target.value })}
              className="input-field"
              placeholder="Quốc gia, ví dụ: Nhật Bản"
            />
            <button type="submit" disabled={saving} className="btn-primary justify-center">
              <Plus size={16} />
              Thêm hãng
            </button>
          </form>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="table-header text-left">Tên hãng</th>
                  <th className="table-header text-left">Quốc gia</th>
                  <th className="table-header text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredBrands.length === 0 ? (
                  <tr>
                    <td colSpan={3}>
                      <EmptyState icon={Car} title="Chưa có hãng xe phù hợp" />
                    </td>
                  </tr>
                ) : filteredBrands.map((brand) => {
                  const editing = editingBrandId === brand.id
                  return (
                    <tr key={brand.id} className="hover:bg-gray-50">
                      <td className="table-cell font-semibold">
                        {editing ? (
                          <input
                            value={brandDraft.name}
                            onChange={(event) => setBrandDraft({ ...brandDraft, name: event.target.value })}
                            className="input-field"
                          />
                        ) : brand.name}
                      </td>
                      <td className="table-cell text-gray-500">
                        {editing ? (
                          <input
                            value={brandDraft.country}
                            onChange={(event) => setBrandDraft({ ...brandDraft, country: event.target.value })}
                            className="input-field"
                          />
                        ) : brand.country || 'Chưa thiết lập'}
                      </td>
                      <td className="table-cell">
                        <div className="flex justify-end gap-2">
                          {editing ? (
                            <>
                              <button type="button" onClick={() => setEditingBrandId(null)} className="btn-secondary text-xs py-1.5">Hủy</button>
                              <button type="button" onClick={() => saveBrand(brand.id)} disabled={saving} className="btn-primary text-xs py-1.5">
                                <Save size={14} />
                                Lưu
                              </button>
                            </>
                          ) : (
                            <>
                              <button type="button" onClick={() => startEditBrand(brand)} className="btn-secondary text-xs py-1.5">Sửa</button>
                              <button type="button" onClick={() => deleteBrand(brand)} disabled={saving} className="btn-danger text-xs py-1.5">
                                <Trash2 size={14} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card">
          <div className="p-4 border-b border-gray-100 flex items-center gap-3">
            <SlidersHorizontal className="text-indigo-600" size={20} />
            <div>
              <h2 className="section-title">Giới hạn nghiệp vụ</h2>
              <p className="text-xs text-gray-500">Các giá trị này được backend dùng để validate khi tạo dữ liệu.</p>
            </div>
          </div>

          {canManageLimits ? (
            <div className="p-4 space-y-4">
              {editableConfigs.map((config) => {
                const meta = CONFIG_RULES[config.configKey]
                const changed = String(configValues[config.configKey] ?? '') !== String(config.configValue ?? '')
                return (
                  <div key={config.configKey} className="border-b border-gray-100 pb-4 last:border-0 last:pb-0">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-gray-900">{meta.label}</p>
                        <p className="mt-1 text-xs text-gray-500">{meta.description}</p>
                      </div>
                      {changed && <span className="badge-blue">Chưa lưu</span>}
                    </div>
                    <div className="mt-3 flex items-center gap-3">
                      <input
                        type="range"
                        min={meta.min}
                        max={meta.max}
                        value={configValues[config.configKey] || config.configValue}
                        onChange={(event) => setConfigValues({ ...configValues, [config.configKey]: event.target.value })}
                        className="flex-1 accent-blue-600"
                      />
                      <input
                        type="number"
                        min={meta.min}
                        max={meta.max}
                        value={configValues[config.configKey] || config.configValue}
                        onChange={(event) => setConfigValues({ ...configValues, [config.configKey]: event.target.value })}
                        className="input-field w-24 text-center font-bold"
                      />
                    </div>
                  </div>
                )
              })}

              <button onClick={saveConfigs} disabled={saving || !hasConfigChanges} className="btn-primary w-full justify-center">
                <Save size={16} />
                {saving ? 'Đang lưu...' : 'Lưu giới hạn quy định'}
              </button>
            </div>
          ) : (
            <div className="p-4 text-sm text-gray-500">
              Chỉ tài khoản ADMIN được thay đổi giới hạn nghiệp vụ. MANAGER vẫn có thể quản lý hãng xe và loại tiền công.
            </div>
          )}
        </section>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1.1fr_0.9fr] gap-5">
        <section className="card">
          <div className="p-4 border-b border-gray-100 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Wrench className="text-emerald-600" size={20} />
              <div>
                <h2 className="section-title">Loại tiền công</h2>
                <p className="text-xs text-gray-500">Thiết lập công sửa chữa dùng khi tạo phiếu sửa chữa.</p>
              </div>
            </div>
            <SearchInput value={laborSearch} onChange={setLaborSearch} placeholder="Tìm mã, tên, mô tả..." className="w-56" />
          </div>

          <form onSubmit={submitLabor} className="p-4 border-b border-gray-100 grid grid-cols-1 md:grid-cols-[120px_1fr_150px] gap-3">
            <input
              value={laborForm.code}
              onChange={(event) => setLaborForm({ ...laborForm, code: event.target.value })}
              className="input-field uppercase"
              placeholder="Mã"
              readOnly={!!editingLaborId}
            />
            <input
              value={laborForm.name}
              onChange={(event) => setLaborForm({ ...laborForm, name: event.target.value })}
              className="input-field"
              placeholder="Tên loại công"
            />
            <input
              type="number"
              min="0"
              value={laborForm.price}
              onChange={(event) => setLaborForm({ ...laborForm, price: event.target.value })}
              className="input-field"
              placeholder="Giá"
            />
            <textarea
              value={laborForm.description}
              onChange={(event) => setLaborForm({ ...laborForm, description: event.target.value })}
              className="input-field resize-none md:col-span-2"
              rows={2}
              placeholder="Mô tả"
            />
            <div className="flex gap-2">
              {editingLaborId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingLaborId(null)
                    setLaborForm(emptyLaborForm)
                  }}
                  className="btn-secondary justify-center flex-1"
                >
                  Hủy
                </button>
              )}
              <button type="submit" disabled={saving} className="btn-primary justify-center flex-1">
                <Save size={16} />
                {editingLaborId ? 'Lưu' : 'Thêm'}
              </button>
            </div>
          </form>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="table-header text-left">Mã</th>
                  <th className="table-header text-left">Tên loại công</th>
                  <th className="table-header text-left">Giá</th>
                  <th className="table-header text-left">Mô tả</th>
                  <th className="table-header text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredLaborTypes.length === 0 ? (
                  <tr>
                    <td colSpan={5}>
                      <EmptyState icon={Wrench} title="Chưa có loại tiền công phù hợp" />
                    </td>
                  </tr>
                ) : filteredLaborTypes.map((labor) => (
                  <tr key={labor.id} className="hover:bg-gray-50">
                    <td className="table-cell font-mono text-xs text-blue-600">{labor.code}</td>
                    <td className="table-cell font-semibold">{labor.name}</td>
                    <td className="table-cell font-bold text-emerald-600">{formatCurrency(labor.price)}</td>
                    <td className="table-cell text-gray-500 max-w-[260px] truncate">{labor.description || 'Chưa có mô tả'}</td>
                    <td className="table-cell text-right">
                      <button type="button" onClick={() => startEditLabor(labor)} className="btn-secondary text-xs py-1.5 inline-flex">
                        Sửa
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card">
          <div className="p-4 border-b border-gray-100 flex items-center gap-3">
            <Package className="text-amber-600" size={20} />
            <div>
              <h2 className="section-title">Nhóm vật tư</h2>
              <p className="text-xs text-gray-500">Nhóm được lấy từ trường phân loại của vật tư hiện có.</p>
            </div>
          </div>

          <div className="p-4">
            {categories.length === 0 ? (
              <EmptyState icon={Package} title="Chưa có nhóm vật tư" description="Thêm hoặc sửa vật tư để thiết lập phân loại." />
            ) : (
              <div className="flex flex-wrap gap-2">
                {categories.map((category) => (
                  <span key={category} className="badge-yellow">
                    {category}
                  </span>
                ))}
              </div>
            )}
            <div className="mt-4 rounded-lg border border-blue-100 bg-blue-50 p-3 text-sm text-blue-700">
              Muốn thêm nhóm vật tư mới, vào “Vật tư / Công” và nhập phân loại mới khi thêm hoặc sửa vật tư.
            </div>
          </div>
        </section>
      </div>

      <section className="card p-4">
        <div className="flex items-start gap-3">
          <ClipboardList className="mt-0.5 text-slate-500" size={18} />
          <div>
            <h2 className="text-sm font-semibold text-gray-900">Các quy định đang được áp dụng</h2>
            <p className="mt-1 text-sm text-gray-500">
              Hãng xe dùng ở màn thêm xe và tiếp nhận xe. Loại tiền công và vật tư dùng ở phiếu sửa chữa.
              Các giới hạn phía trên được kiểm tra trực tiếp ở backend nên dữ liệu vẫn đúng khi chạy nhiều máy.
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
