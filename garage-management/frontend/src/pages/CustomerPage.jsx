import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { Plus, Users, TrendingDown } from 'lucide-react'
import { customerAPI } from '../services/api'
import { Modal, Spinner, PageHeader, EmptyState, SearchInput, formatCurrency } from '../components/common'
import { customerRules, getApiErrorMessage } from '../utils/validation'
import { matchesSearch } from '../utils/search'

export default function CustomerPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialKeyword = searchParams.get('keyword') || ''

  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [search, setSearch] = useState(initialKeyword)
  const [submitting, setSubmitting] = useState(false)
  const [showDebtors, setShowDebtors] = useState(false)

  const form = useForm()

  const load = async (keyword = '') => {
    setLoading(true)
    try {
      const res = await customerAPI.getAll(keyword || undefined)
      setCustomers(res.data.data || [])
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

  const debtors = useMemo(() => customers.filter((c) => c.totalDebt > 0), [customers])
  const baseList = showDebtors ? debtors : customers
  const displayList = useMemo(() => baseList.filter((c) => matchesSearch(
    search,
    c.fullName,
    c.phone,
    c.email,
    c.address
  )), [baseList, search])

  const openEdit = (customer) => {
    setEditing(customer)
    form.reset({
      fullName: customer.fullName,
      phone: customer.phone,
      email: customer.email,
      address: customer.address,
    })
    setShowModal(true)
  }

  const openNew = () => {
    setEditing(null)
    form.reset()
    setShowModal(true)
  }

  const onSubmit = async (data) => {
    setSubmitting(true)
    try {
      if (editing) {
        await customerAPI.update(editing.id, data)
        toast.success('Cập nhật thành công!')
      } else {
        await customerAPI.create(data)
        toast.success('Thêm khách hàng thành công!')
      }
      setShowModal(false)
      await load(search.trim())
    } catch (e) {
      toast.error(getApiErrorMessage(e, 'Lỗi lưu khách hàng'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title="Khách hàng"
        subtitle="Quản lý danh sách khách hàng và công nợ"
        actions={(
          <div className="flex gap-2">
            <button
              onClick={() => setShowDebtors(!showDebtors)}
              className={`btn-secondary text-sm ${showDebtors ? 'bg-red-50 border-red-200 text-red-600' : ''}`}
            >
              <TrendingDown size={15} />Còn nợ ({debtors.length})
            </button>
            <button onClick={openNew} className="btn-primary text-sm">
              <Plus size={16} />Thêm khách hàng
            </button>
          </div>
        )}
      />

      <div className="card">
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="section-title">
            {showDebtors ? 'Khách hàng còn nợ' : 'Tất cả khách hàng'} ({displayList.length})
          </h2>
          <SearchInput value={search} onChange={setSearch} placeholder="Tên, số điện thoại, email..." />
        </div>

        {loading ? <Spinner /> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  {['#', 'Họ và tên', 'Số điện thoại', 'Email', 'Địa chỉ', 'Tiền nợ', 'Thao tác'].map((h) => (
                    <th key={h} className="table-header text-left">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {displayList.length === 0 ? (
                  <tr><td colSpan={7}><EmptyState icon={Users} title="Không có khách hàng" /></td></tr>
                ) : displayList.map((c, i) => (
                  <tr key={c.id} className="hover:bg-gray-50">
                    <td className="table-cell text-gray-400 text-xs">{i + 1}</td>
                    <td className="table-cell font-semibold">{c.fullName}</td>
                    <td className="table-cell font-mono text-sm">{c.phone}</td>
                    <td className="table-cell text-gray-500">{c.email || '—'}</td>
                    <td className="table-cell text-gray-500 max-w-[180px] truncate">{c.address || '—'}</td>
                    <td className="table-cell">
                      {c.totalDebt > 0 ? (
                        <span className="font-bold text-red-500">{formatCurrency(c.totalDebt)}</span>
                      ) : (
                        <span className="text-gray-400 text-xs">Không nợ</span>
                      )}
                    </td>
                    <td className="table-cell">
                      <button onClick={() => openEdit(c)} className="text-xs px-2 py-1 bg-gray-50 text-gray-600 rounded hover:bg-gray-100">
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

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editing ? 'Cập nhật khách hàng' : 'Thêm khách hàng mới'}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="form-label">Họ và tên <span className="text-red-500">*</span></label>
            <input {...form.register('fullName', customerRules.fullName)} className="input-field" />
            {form.formState.errors.fullName && <p className="form-error">{form.formState.errors.fullName.message}</p>}
          </div>
          <div>
            <label className="form-label">Số điện thoại <span className="text-red-500">*</span></label>
            <input {...form.register('phone', customerRules.phone)} className="input-field" />
            {form.formState.errors.phone && <p className="form-error">{form.formState.errors.phone.message}</p>}
          </div>
          <div>
            <label className="form-label">Email</label>
            <input type="email" {...form.register('email', customerRules.email)} className="input-field" />
            {form.formState.errors.email && <p className="form-error">{form.formState.errors.email.message}</p>}
          </div>
          <div>
            <label className="form-label">Địa chỉ</label>
            <input {...form.register('address', customerRules.address)} className="input-field" />
            {form.formState.errors.address && <p className="form-error">{form.formState.errors.address.message}</p>}
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Hủy</button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Đang lưu...' : editing ? 'Cập nhật' : 'Thêm mới'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
