import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { Plus, Car } from 'lucide-react'
import { carAPI, carBrandAPI, customerAPI } from '../services/api'
import { EmptyState, Modal, PageHeader, SearchInput, SearchableSelect, Spinner, formatCurrency } from '../components/common'
import { carRules, getApiErrorMessage } from '../utils/validation'
import { matchesSearch } from '../utils/search'

export default function CarPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialKeyword = searchParams.get('keyword') || ''

  const [cars, setCars] = useState([])
  const [brands, setBrands] = useState([])
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [search, setSearch] = useState(initialKeyword)
  const [submitting, setSubmitting] = useState(false)
  const [selectedBrand, setSelectedBrand] = useState(null)
  const [selectedCustomer, setSelectedCustomer] = useState(null)

  const form = useForm()

  const load = async (keyword = '') => {
    setLoading(true)
    try {
      const [carRes, brandRes, customerRes] = await Promise.all([
        carAPI.getAll(keyword || undefined),
        carBrandAPI.getAll(),
        customerAPI.getAll(),
      ])
      setCars(carRes.data.data || [])
      setBrands(brandRes.data.data || [])
      setCustomers(customerRes.data.data || [])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load(initialKeyword) }, [])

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

  const filteredCars = useMemo(() => cars.filter((car) => matchesSearch(
    search,
    car.licensePlate,
    car.carBrand?.name,
    car.carModel,
    car.carColor,
    car.yearMade,
    car.customer?.fullName,
    car.customer?.phone
  )), [cars, search])

  const openCreateModal = () => {
    form.reset()
    setSelectedBrand(null)
    setSelectedCustomer(null)
    setShowModal(true)
  }

  const onSubmit = async (data) => {
    setSubmitting(true)
    try {
      await carAPI.create(data)
      toast.success('Thêm xe thành công!')
      setShowModal(false)
      form.reset()
      setSelectedBrand(null)
      setSelectedCustomer(null)
      await load(search.trim())
    } catch (e) {
      toast.error(getApiErrorMessage(e, 'Lỗi thêm xe'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title="Quản lý xe"
        subtitle="Danh sách xe và thông tin chủ xe (BM3)"
        actions={(
          <button onClick={openCreateModal} className="btn-primary text-sm">
            <Plus size={16} />Thêm xe mới
          </button>
        )}
      />

      <div className="card">
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="section-title">Danh sách xe ({filteredCars.length})</h2>
          <SearchInput value={search} onChange={setSearch} placeholder="Biển số, chủ xe, số điện thoại..." />
        </div>

        {loading ? <Spinner /> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  {['Biển số', 'Hiệu xe', 'Dòng xe', 'Màu', 'Năm', 'Chủ xe', 'Điện thoại', 'Tiền nợ'].map((h) => (
                    <th key={h} className="table-header text-left">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredCars.length === 0 ? (
                  <tr><td colSpan={8}><EmptyState icon={Car} title="Không có dữ liệu xe" /></td></tr>
                ) : filteredCars.map((car) => (
                  <tr key={car.id} className="hover:bg-gray-50">
                    <td className="table-cell font-bold text-blue-600">{car.licensePlate}</td>
                    <td className="table-cell">{car.carBrand?.name}</td>
                    <td className="table-cell text-gray-500">{car.carModel || '—'}</td>
                    <td className="table-cell text-gray-500">{car.carColor || '—'}</td>
                    <td className="table-cell text-gray-500">{car.yearMade || '—'}</td>
                    <td className="table-cell font-medium">{car.customer?.fullName}</td>
                    <td className="table-cell font-mono text-sm">{car.customer?.phone}</td>
                    <td className="table-cell">
                      {car.customer?.totalDebt > 0 ? (
                        <span className="font-bold text-red-500">{formatCurrency(car.customer?.totalDebt)}</span>
                      ) : (
                        <span className="text-gray-300 text-xs">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Thêm xe mới">
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="form-label">Biển số xe <span className="text-red-500">*</span></label>
            <input {...form.register('licensePlate', carRules.licensePlate)} placeholder="VD: 51A-12345" className="input-field" />
            {form.formState.errors.licensePlate && <p className="form-error">{form.formState.errors.licensePlate.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="form-label">Hiệu xe <span className="text-red-500">*</span></label>
              <input type="hidden" {...form.register('carBrandId', carRules.carBrandId)} />
              <SearchableSelect
                value={selectedBrand?.id || ''}
                onChange={(value, brand) => {
                  setSelectedBrand(brand || null)
                  form.setValue('carBrandId', value, { shouldValidate: true })
                }}
                options={brands}
                placeholder="Tìm hiệu xe..."
                emptyText="Không tìm thấy hiệu xe"
                getOptionLabel={(brand) => brand.name}
                listClassName="max-h-40"
              />
              {form.formState.errors.carBrandId && <p className="form-error">{form.formState.errors.carBrandId.message}</p>}
            </div>
            <div>
              <label className="form-label">Dòng xe</label>
              <input {...form.register('carModel')} placeholder="Camry, Civic..." className="input-field" />
            </div>
            <div>
              <label className="form-label">Năm SX</label>
              <input type="number" {...form.register('yearMade', carRules.yearMade)} className="input-field" />
              {form.formState.errors.yearMade && <p className="form-error">{form.formState.errors.yearMade.message}</p>}
            </div>
            <div>
              <label className="form-label">Màu xe</label>
              <input {...form.register('carColor')} className="input-field" />
            </div>
          </div>
          <div>
            <label className="form-label">Chủ xe <span className="text-red-500">*</span></label>
            <input type="hidden" {...form.register('customerId', carRules.customerId)} />
            <SearchableSelect
              value={selectedCustomer?.id || ''}
              onChange={(value, customer) => {
                setSelectedCustomer(customer || null)
                form.setValue('customerId', value, { shouldValidate: true })
              }}
              options={customers}
              placeholder="Tìm tên khách, SĐT, email..."
              emptyText="Không tìm thấy khách hàng"
              getOptionLabel={(customer) => customer.fullName}
              getOptionMeta={(customer) => `${customer.phone || 'Chưa có SĐT'}${customer.email ? ` · ${customer.email}` : ''}`}
              getSearchFields={(customer) => [customer.fullName, customer.phone, customer.email, customer.address]}
            />
            {form.formState.errors.customerId && <p className="form-error">{form.formState.errors.customerId.message}</p>}
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Hủy</button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Đang lưu...' : 'Thêm xe'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
