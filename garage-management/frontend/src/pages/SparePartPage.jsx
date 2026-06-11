import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { Plus, Package, AlertTriangle } from 'lucide-react'
import { sparePartAPI } from '../services/api'
import { Modal, Spinner, PageHeader, EmptyState, SearchInput, formatCurrency } from '../components/common'
import { catalogRules, getApiErrorMessage } from '../utils/validation'
import { matchesSearch } from '../utils/search'

export default function SparePartPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialKeyword = searchParams.get('keyword') || ''

  const [parts, setParts] = useState([])
  const [laborTypes, setLaborTypes] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [showLaborModal, setShowLaborModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [editingLabor, setEditingLabor] = useState(null)
  const [search, setSearch] = useState(initialKeyword)
  const [tab, setTab] = useState('parts')
  const [submitting, setSubmitting] = useState(false)
  const [filterCategory, setFilterCategory] = useState('')

  const form = useForm()
  const laborForm = useForm()

  const load = async (keyword = '') => {
    setLoading(true)
    try {
      const [pRes, lRes, cRes] = await Promise.all([
        sparePartAPI.getAll(keyword || undefined),
        sparePartAPI.getLaborTypes(),
        sparePartAPI.getCategories(),
      ])
      setParts(pRes.data.data || [])
      setLaborTypes(lRes.data.data || [])
      setCategories(cRes.data.data || [])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load(initialKeyword)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const keywordFromUrl = searchParams.get('keyword') || ''
    setSearch((prev) => (prev === keywordFromUrl ? prev : keywordFromUrl))
  }, [searchParams])

  useEffect(() => {
    const timer = setTimeout(() => {
      const keyword = search.trim()
      load(keyword)
      const currentKeyword = searchParams.get('keyword') || ''
      if (currentKeyword !== keyword) {
        const nextParams = new URLSearchParams(searchParams)
        if (keyword) nextParams.set('keyword', keyword)
        else nextParams.delete('keyword')
        setSearchParams(nextParams, { replace: true })
      }
    }, 350)
    return () => clearTimeout(timer)
  }, [search, searchParams, setSearchParams])

  const filteredParts = useMemo(() => parts.filter((p) => (
    (!filterCategory || p.category === filterCategory) &&
    matchesSearch(search, p.code, p.name, p.category, p.unit, p.stockQty, p.unitPrice)
  )), [parts, filterCategory, search])

  const filteredLaborTypes = useMemo(() => laborTypes.filter((l) => matchesSearch(
    search, l.code, l.name, l.description, l.price
  )), [laborTypes, search])

  const openPartModal = () => {
    setEditing(null)
    form.reset()
    setShowModal(true)
  }

  const openLaborModal = () => {
    setEditingLabor(null)
    laborForm.reset()
    setShowLaborModal(true)
  }

  const openEditPart = (part) => {
    setEditing(part)
    form.reset({
      code: part.code,
      name: part.name,
      unit: part.unit,
      unitPrice: part.unitPrice,
      stockQty: part.stockQty,
      category: part.category,
    })
    setShowModal(true)
  }

  const openEditLabor = (labor) => {
    setEditingLabor(labor)
    laborForm.reset({
      code: labor.code,
      name: labor.name,
      price: labor.price,
      description: labor.description,
    })
    setShowLaborModal(true)
  }

  const onSubmitPart = async (data) => {
    setSubmitting(true)
    try {
      if (editing) {
        await sparePartAPI.update(editing.id, data)
        toast.success('Cập nhật vật tư thành công!')
      } else {
        await sparePartAPI.create(data)
        toast.success('Thêm vật tư thành công!')
      }
      setShowModal(false)
      form.reset()
      setEditing(null)
      await load(search.trim())
    } catch (e) {
      toast.error(getApiErrorMessage(e, 'Lỗi lưu vật tư'))
    } finally {
      setSubmitting(false)
    }
  }

  const onSubmitLabor = async (data) => {
    setSubmitting(true)
    try {
      if (editingLabor) {
        await sparePartAPI.updateLaborType(editingLabor.id, data)
        toast.success('Cập nhật loại tiền công thành công!')
      } else {
        await sparePartAPI.createLaborType(data)
        toast.success('Thêm loại tiền công thành công!')
      }
      setShowLaborModal(false)
      laborForm.reset()
      setEditingLabor(null)
      await load(search.trim())
    } catch (e) {
      toast.error(getApiErrorMessage(e, 'Lỗi lưu loại tiền công'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title="Vật tư & Tiền công"
        subtitle="Quản lý danh mục vật tư và loại tiền công (QĐ2)"
        actions={(
          <button
            onClick={() => (tab === 'parts' ? openPartModal() : openLaborModal())}
            className="btn-primary text-sm"
          >
            <Plus size={16} />{tab === 'parts' ? 'Thêm vật tư' : 'Thêm loại công'}
          </button>
        )}
      />

      <div className="flex gap-1 bg-white rounded-xl p-1 border border-gray-100 w-fit shadow-sm">
        <button onClick={() => setTab('parts')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab === 'parts' ? 'bg-blue-600 text-white shadow-sm' : 'text-gray-600 hover:bg-gray-50'}`}>
          Vật tư phụ tùng ({parts.length})
        </button>
        <button onClick={() => setTab('labor')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab === 'labor' ? 'bg-blue-600 text-white shadow-sm' : 'text-gray-600 hover:bg-gray-50'}`}>
          Loại tiền công ({laborTypes.length})
        </button>
      </div>

      {tab === 'parts' && (
        <div className="card">
          <div className="p-4 border-b border-gray-100 flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <h2 className="section-title">Vật tư phụ tùng ({filteredParts.length})</h2>
              <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} className="input-field text-sm py-1.5 w-44">
                <option value="">Tất cả loại</option>
                {categories.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <SearchInput value={search} onChange={setSearch} placeholder="Mã, tên, loại vật tư..." />
          </div>

          {loading ? <Spinner /> : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    {['Mã', 'Tên vật tư', 'Phân loại', 'Đơn vị', 'Đơn giá', 'Tồn kho', 'Thao tác'].map((h) => (
                      <th key={h} className="table-header text-left">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredParts.length === 0 ? (
                    <tr><td colSpan={7}><EmptyState icon={Package} title="Không có vật tư" /></td></tr>
                  ) : filteredParts.map((p) => (
                    <tr key={p.id} className="hover:bg-gray-50">
                      <td className="table-cell font-mono text-xs text-blue-600">{p.code}</td>
                      <td className="table-cell font-medium">{p.name}</td>
                      <td className="table-cell"><span className="badge-blue">{p.category || '—'}</span></td>
                      <td className="table-cell text-gray-500">{p.unit}</td>
                      <td className="table-cell font-semibold">{formatCurrency(p.unitPrice)}</td>
                      <td className="table-cell">
                        <span className={`font-bold ${p.stockQty <= 5 ? 'text-red-500' : p.stockQty <= 20 ? 'text-amber-500' : 'text-gray-700'}`}>
                          {p.stockQty} {p.stockQty <= 5 && <AlertTriangle size={12} className="inline" />}
                        </span>
                      </td>
                      <td className="table-cell">
                        <button onClick={() => openEditPart(p)} className="text-xs px-2 py-1 bg-gray-50 text-gray-600 rounded hover:bg-gray-100">
                          Sửa
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'labor' && (
        <div className="card">
          <div className="p-4 border-b border-gray-100 flex items-center justify-between gap-3">
            <h2 className="section-title">Danh mục loại tiền công ({filteredLaborTypes.length})</h2>
            <SearchInput value={search} onChange={setSearch} placeholder="Mã, tên, mô tả loại công..." />
          </div>

          {loading ? <Spinner /> : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    {['Mã', 'Tên loại công', 'Giá tiền công', 'Mô tả', 'Thao tác'].map((h) => (
                      <th key={h} className="table-header text-left">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredLaborTypes.length === 0 ? (
                    <tr><td colSpan={5}><EmptyState icon={Package} title="Chưa có loại tiền công" /></td></tr>
                  ) : filteredLaborTypes.map((l) => (
                    <tr key={l.id} className="hover:bg-gray-50">
                      <td className="table-cell font-mono text-xs text-purple-600">{l.code}</td>
                      <td className="table-cell font-medium">{l.name}</td>
                      <td className="table-cell font-bold text-emerald-600">{formatCurrency(l.price)}</td>
                      <td className="table-cell text-gray-500 max-w-[220px] truncate">{l.description || '—'}</td>
                      <td className="table-cell">
                        <button onClick={() => openEditLabor(l)} className="text-xs px-2 py-1 bg-gray-50 text-gray-600 rounded hover:bg-gray-100">
                          Sửa
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editing ? 'Cập nhật vật tư' : 'Thêm vật tư phụ tùng'}>
        <form onSubmit={form.handleSubmit(onSubmitPart)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="form-label">Mã vật tư <span className="text-red-500">*</span></label>
              <input {...form.register('code', catalogRules.code)} className="input-field" readOnly={!!editing} />
              {form.formState.errors.code && <p className="form-error">{form.formState.errors.code.message}</p>}
            </div>
            <div>
              <label className="form-label">Phân loại</label>
              <input {...form.register('category')} placeholder="Động cơ, Phanh..." className="input-field" />
            </div>
          </div>
          <div>
            <label className="form-label">Tên vật tư <span className="text-red-500">*</span></label>
            <input {...form.register('name', catalogRules.name)} className="input-field" />
            {form.formState.errors.name && <p className="form-error">{form.formState.errors.name.message}</p>}
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="form-label">Đơn vị</label>
              <input {...form.register('unit')} placeholder="Cái, Lít..." className="input-field" />
            </div>
            <div>
              <label className="form-label">Đơn giá <span className="text-red-500">*</span></label>
              <input type="number" min="0" {...form.register('unitPrice', catalogRules.unitPrice)} className="input-field" />
              {form.formState.errors.unitPrice && <p className="form-error">{form.formState.errors.unitPrice.message}</p>}
            </div>
            <div>
              <label className="form-label">Tồn kho</label>
              <input type="number" min="0" {...form.register('stockQty', catalogRules.stockQty)} className="input-field" />
              {form.formState.errors.stockQty && <p className="form-error">{form.formState.errors.stockQty.message}</p>}
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Hủy</button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Đang lưu...' : editing ? 'Cập nhật' : 'Thêm mới'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={showLaborModal}
        onClose={() => {
          setShowLaborModal(false)
          setEditingLabor(null)
        }}
        title={editingLabor ? 'Cập nhật loại tiền công' : 'Thêm loại tiền công'}
      >
        <form onSubmit={laborForm.handleSubmit(onSubmitLabor)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="form-label">Mã loại công <span className="text-red-500">*</span></label>
              <input {...laborForm.register('code', catalogRules.code)} className="input-field" readOnly={!!editingLabor} />
              {laborForm.formState.errors.code && <p className="form-error">{laborForm.formState.errors.code.message}</p>}
            </div>
            <div>
              <label className="form-label">Giá tiền công <span className="text-red-500">*</span></label>
              <input type="number" min="0" {...laborForm.register('price', catalogRules.price)} className="input-field" />
              {laborForm.formState.errors.price && <p className="form-error">{laborForm.formState.errors.price.message}</p>}
            </div>
          </div>
          <div>
            <label className="form-label">Tên loại công <span className="text-red-500">*</span></label>
            <input {...laborForm.register('name', catalogRules.name)} className="input-field" />
            {laborForm.formState.errors.name && <p className="form-error">{laborForm.formState.errors.name.message}</p>}
          </div>
          <div>
            <label className="form-label">Mô tả</label>
            <textarea {...laborForm.register('description')} rows={3} className="input-field resize-none" />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                setShowLaborModal(false)
                setEditingLabor(null)
              }}
              className="btn-secondary"
            >
              Hủy
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Đang lưu...' : editingLabor ? 'Cập nhật' : 'Thêm mới'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
