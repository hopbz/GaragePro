import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { Plus, Car, RefreshCw } from 'lucide-react'
import { receptionAPI, carAPI, customerAPI, carBrandAPI } from '../services/api'
import { Modal, Spinner, PageHeader, StatusBadge, SearchInput, SearchableSelect, EmptyState, formatDate } from '../components/common'
import { carRules, customerRules, getApiErrorMessage, required } from '../utils/validation'
import { matchesSearch } from '../utils/search'

export default function ReceptionPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialKeyword = searchParams.get('keyword') || ''
  const [receptions, setReceptions] = useState([])
  const [todayStats, setTodayStats] = useState(null)
  const [cars, setCars] = useState([])
  const [customers, setCustomers] = useState([])
  const [brands, setBrands] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [showCarModal, setShowCarModal] = useState(false)
  const [showCustomerModal, setShowCustomerModal] = useState(false)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [selectedReception, setSelectedReception] = useState(null)
  const [selectedCar, setSelectedCar] = useState(null)
  const [selectedBrand, setSelectedBrand] = useState(null)
  const [selectedCustomer, setSelectedCustomer] = useState(null)
  const [search, setSearch] = useState(initialKeyword)
  const [submitting, setSubmitting] = useState(false)

  const receptionForm = useForm({ defaultValues: { receptionDate: new Date().toISOString().split('T')[0], carId: '' } })
  const carForm = useForm()
  const customerForm = useForm()

  const load = async (keyword = '') => {
    setLoading(true)
    try {
      const [recRes, statsRes] = await Promise.all([
        receptionAPI.getAll({ keyword: keyword || undefined }),
        receptionAPI.getTodayStats(),
      ])
      setReceptions(recRes.data.data || [])
      setTodayStats(statsRes.data.data)
    } finally {
      setLoading(false)
    }
  }

  const loadFormData = async () => {
    const [carRes, brandRes, customerRes] = await Promise.all([
      carAPI.getAll(),
      carBrandAPI.getAll(),
      customerAPI.getAll(),
    ])
    setCars(carRes.data.data || [])
    setBrands(brandRes.data.data || [])
    setCustomers(customerRes.data.data || [])
  }

  useEffect(() => {
    load(initialKeyword)
    loadFormData()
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

  const filtered = useMemo(() => receptions.filter((reception) => matchesSearch(
    search,
    reception.receptionCode,
    reception.car?.licensePlate,
    reception.car?.carBrand?.name,
    reception.car?.customer?.fullName,
    reception.car?.customer?.phone,
    reception.symptoms
  )), [receptions, search])

  const openReceptionModal = () => {
    receptionForm.reset({ receptionDate: new Date().toISOString().split('T')[0], carId: '' })
    setSelectedCar(null)
    setShowModal(true)
  }

  const onCreateReception = async (data) => {
    setSubmitting(true)
    try {
      await receptionAPI.create(data)
      toast.success('Tiếp nhận xe thành công!')
      setShowModal(false)
      setSelectedCar(null)
      receptionForm.reset({ receptionDate: new Date().toISOString().split('T')[0], carId: '' })
      await load(search.trim())
    } catch (e) {
      toast.error(getApiErrorMessage(e, 'Lỗi tiếp nhận xe'))
    } finally {
      setSubmitting(false)
    }
  }

  const onCreateCustomer = async (data) => {
    setSubmitting(true)
    try {
      await customerAPI.create(data)
      toast.success('Thêm khách hàng thành công!')
      setShowCustomerModal(false)
      customerForm.reset()
      await loadFormData()
    } catch (e) {
      toast.error(getApiErrorMessage(e, 'Lỗi thêm khách hàng'))
    } finally {
      setSubmitting(false)
    }
  }

  const onCreateCar = async (data) => {
    setSubmitting(true)
    try {
      await carAPI.create(data)
      toast.success('Thêm xe thành công!')
      setShowCarModal(false)
      carForm.reset()
      setSelectedBrand(null)
      setSelectedCustomer(null)
      await loadFormData()
    } catch (e) {
      toast.error(getApiErrorMessage(e, 'Lỗi thêm xe'))
    } finally {
      setSubmitting(false)
    }
  }

  const updateStatus = async (id, status) => {
    try {
      await receptionAPI.updateStatus(id, status)
      toast.success('Cập nhật trạng thái thành công!')
      load(search.trim())
    } catch (e) {
      toast.error(getApiErrorMessage(e, 'Lỗi cập nhật trạng thái'))
    }
  }

  const openReceptionDetail = (reception) => {
    setSelectedReception(reception)
    setShowDetailModal(true)
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title="Tiếp nhận xe"
        subtitle="Quản lý xe vào xưởng sửa chữa (BM1 - QĐ1)"
        actions={(
          <div className="flex gap-2">
            <button onClick={() => load(search.trim())} className="btn-secondary text-sm py-1.5 px-3"><RefreshCw size={15} /></button>
            <button onClick={openReceptionModal} className="btn-primary text-sm">
              <Plus size={16} />Tiếp nhận xe mới
            </button>
          </div>
        )}
      />

      {todayStats && (
        <div className="card p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700">Công suất hôm nay</span>
            <span className="text-sm font-bold text-gray-900">{todayStats.received}/{todayStats.maxAllowed}</span>
          </div>
          <div className="w-full bg-gray-100 rounded-full h-2">
            <div
              className={`h-full rounded-full transition-all ${
                todayStats.received >= todayStats.maxAllowed ? 'bg-red-500'
                : todayStats.received / todayStats.maxAllowed >= 0.8 ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
              style={{ width: `${Math.min((todayStats.received / todayStats.maxAllowed) * 100, 100)}%` }}
            />
          </div>
          {todayStats.received >= todayStats.maxAllowed && (
            <p className="text-red-500 text-xs mt-1 font-medium">Đã đạt công suất tối đa</p>
          )}
        </div>
      )}

      <div className="card">
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="section-title">Danh sách tiếp nhận</h2>
          <SearchInput value={search} onChange={setSearch} placeholder="Biển số, tên khách, SĐT..." />
        </div>

        {loading ? <Spinner /> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  {['Mã phiếu', 'Biển số', 'Hiệu xe', 'Chủ xe', 'Ngày tiếp nhận', 'Triệu chứng', 'Trạng thái', 'Thao tác'].map((h) => (
                    <th key={h} className="table-header text-left">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={8}><EmptyState icon={Car} title="Chưa có phiếu tiếp nhận" /></td></tr>
                ) : filtered.map((reception) => (
                  <tr
                    key={reception.id}
                    className="hover:bg-gray-50 transition-colors cursor-pointer"
                    onDoubleClick={() => openReceptionDetail(reception)}
                  >
                    <td className="table-cell font-mono text-blue-600 font-medium">{reception.receptionCode}</td>
                    <td className="table-cell font-semibold">{reception.car?.licensePlate}</td>
                    <td className="table-cell">{reception.car?.carBrand?.name}</td>
                    <td className="table-cell">
                      <div>{reception.car?.customer?.fullName}</div>
                      <div className="text-xs text-gray-400">{reception.car?.customer?.phone}</div>
                    </td>
                    <td className="table-cell">{formatDate(reception.receptionDate)}</td>
                    <td className="table-cell text-gray-500 max-w-[150px] truncate">{reception.symptoms || '—'}</td>
                    <td className="table-cell"><StatusBadge status={reception.status} /></td>
                    <td className="table-cell">
                      <div className="flex gap-1">
                        {reception.status === 'WAITING' && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              updateStatus(reception.id, 'IN_PROGRESS')
                            }}
                            className="text-xs px-2 py-1 bg-blue-50 text-blue-600 rounded hover:bg-blue-100 transition-colors"
                          >
                            Bắt đầu
                          </button>
                        )}
                        {reception.status === 'COMPLETED' && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              updateStatus(reception.id, 'DELIVERED')
                            }}
                            className="text-xs px-2 py-1 bg-emerald-50 text-emerald-600 rounded hover:bg-emerald-100 transition-colors"
                          >
                            Giao xe
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal isOpen={showDetailModal} onClose={() => setShowDetailModal(false)} title={`Chi tiết tiếp nhận: ${selectedReception?.receptionCode || ''}`}>
        {selectedReception && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-gray-50 rounded-lg p-3">
                <div className="text-xs text-gray-500 mb-1">Mã phiếu</div>
                <div className="font-semibold font-mono text-blue-600">{selectedReception.receptionCode}</div>
              </div>
              <div className="bg-gray-50 rounded-lg p-3">
                <div className="text-xs text-gray-500 mb-1">Ngày tiếp nhận</div>
                <div className="font-semibold">{formatDate(selectedReception.receptionDate)}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-gray-50 rounded-lg p-3">
                <div className="text-xs text-gray-500 mb-1">Khách hàng</div>
                <div className="font-semibold">{selectedReception.car?.customer?.fullName || '—'}</div>
                <div className="text-sm text-gray-500">{selectedReception.car?.customer?.phone || '—'}</div>
              </div>
              <div className="bg-gray-50 rounded-lg p-3">
                <div className="text-xs text-gray-500 mb-1">Xe</div>
                <div className="font-semibold">{selectedReception.car?.licensePlate || '—'}</div>
                <div className="text-sm text-gray-500">
                  {selectedReception.car?.carBrand?.name || '—'}
                  {selectedReception.car?.carModel ? ` - ${selectedReception.car.carModel}` : ''}
                </div>
              </div>
            </div>

            <div className="bg-gray-50 rounded-lg p-3">
              <div className="text-xs text-gray-500 mb-1">Triệu chứng / mô tả</div>
              <div className="text-sm text-gray-700 whitespace-pre-wrap">{selectedReception.symptoms || '—'}</div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500">Trạng thái</span>
              <StatusBadge status={selectedReception.status} />
            </div>
          </div>
        )}
      </Modal>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Tiếp nhận xe mới (BM1)">
        <form onSubmit={receptionForm.handleSubmit(onCreateReception)} className="space-y-4">
          <div>
            <label className="form-label">Chọn xe <span className="text-red-500">*</span></label>
            <input type="hidden" {...receptionForm.register('carId', { required: 'Vui lòng chọn xe' })} />
            <div className="flex gap-2">
              <SearchableSelect
                className="flex-1"
                value={selectedCar?.id || ''}
                onChange={(value, car) => {
                  setSelectedCar(car || null)
                  receptionForm.setValue('carId', value, { shouldValidate: true })
                }}
                options={cars}
                placeholder="Tìm biển số, chủ xe, SĐT..."
                emptyText="Không tìm thấy xe phù hợp"
                getOptionLabel={(car) => `${car.licensePlate} - ${car.carBrand?.name || ''}`}
                getOptionMeta={(car) => `${car.customer?.fullName || 'Chưa có chủ xe'} · ${car.customer?.phone || 'Chưa có SĐT'}`}
                getSearchFields={(car) => [car.licensePlate, car.carBrand?.name, car.carModel, car.customer?.fullName, car.customer?.phone]}
              />
              <button type="button" onClick={() => setShowCarModal(true)} className="btn-secondary h-12 text-xs px-3">
                <Plus size={14} /> Thêm xe
              </button>
            </div>
            {selectedCar && (
              <div className="mt-2 rounded-lg border border-blue-100 bg-blue-50 p-3 text-sm">
                <div className="grid grid-cols-2 gap-2">
                  <span className="text-gray-500">Biển số</span><span className="font-medium">{selectedCar.licensePlate}</span>
                  <span className="text-gray-500">Khách hàng</span><span className="font-medium">{selectedCar.customer?.fullName || '—'}</span>
                  <span className="text-gray-500">SĐT</span><span className="font-medium">{selectedCar.customer?.phone || '—'}</span>
                  <span className="text-gray-500">Hiệu xe</span><span className="font-medium">{selectedCar.carBrand?.name || '—'}</span>
                </div>
              </div>
            )}
            {receptionForm.formState.errors.carId && <p className="form-error">{receptionForm.formState.errors.carId.message}</p>}
          </div>

          <div>
            <label className="form-label">Ngày tiếp nhận <span className="text-red-500">*</span></label>
            <input type="date" {...receptionForm.register('receptionDate', { required: required('Ngày tiếp nhận') })} className="input-field" />
            {receptionForm.formState.errors.receptionDate && <p className="form-error">{receptionForm.formState.errors.receptionDate.message}</p>}
          </div>

          <div>
            <label className="form-label">Triệu chứng / Mô tả vấn đề</label>
            <textarea
              {...receptionForm.register('symptoms', { maxLength: { value: 1000, message: 'Triệu chứng tối đa 1000 ký tự' } })}
              rows={3}
              placeholder="Mô tả vấn đề của xe..."
              className="input-field resize-none"
            />
            {receptionForm.formState.errors.symptoms && <p className="form-error">{receptionForm.formState.errors.symptoms.message}</p>}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Hủy</button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Đang lưu...' : 'Tiếp nhận'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={showCarModal} onClose={() => setShowCarModal(false)} title="Thêm xe mới">
        <form onSubmit={carForm.handleSubmit(onCreateCar)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="form-label">Biển số xe <span className="text-red-500">*</span></label>
              <input {...carForm.register('licensePlate', carRules.licensePlate)} placeholder="VD: 51A-12345" className="input-field" />
              {carForm.formState.errors.licensePlate && <p className="form-error">{carForm.formState.errors.licensePlate.message}</p>}
            </div>
            <div>
              <label className="form-label">Hiệu xe <span className="text-red-500">*</span></label>
              <input type="hidden" {...carForm.register('carBrandId', carRules.carBrandId)} />
              <SearchableSelect
                value={selectedBrand?.id || ''}
                onChange={(value, brand) => {
                  setSelectedBrand(brand || null)
                  carForm.setValue('carBrandId', value, { shouldValidate: true })
                }}
                options={brands}
                placeholder="Tìm hiệu xe..."
                emptyText="Không tìm thấy hiệu xe"
                getOptionLabel={(brand) => brand.name}
                listClassName="max-h-40"
              />
              {carForm.formState.errors.carBrandId && <p className="form-error">{carForm.formState.errors.carBrandId.message}</p>}
            </div>
            <div>
              <label className="form-label">Dòng xe</label>
              <input {...carForm.register('carModel')} placeholder="Camry, Civic..." className="input-field" />
            </div>
            <div>
              <label className="form-label">Năm sản xuất</label>
              <input type="number" {...carForm.register('yearMade', carRules.yearMade)} placeholder="2020" className="input-field" />
              {carForm.formState.errors.yearMade && <p className="form-error">{carForm.formState.errors.yearMade.message}</p>}
            </div>
            <div>
              <label className="form-label">Màu xe</label>
              <input {...carForm.register('carColor')} placeholder="Trắng, Đen..." className="input-field" />
            </div>
            <div className="col-span-2">
              <label className="form-label">Chủ xe <span className="text-red-500">*</span></label>
              <input type="hidden" {...carForm.register('customerId', carRules.customerId)} />
              <div className="flex gap-2">
                <SearchableSelect
                  className="flex-1"
                  value={selectedCustomer?.id || ''}
                  onChange={(value, customer) => {
                    setSelectedCustomer(customer || null)
                    carForm.setValue('customerId', value, { shouldValidate: true })
                  }}
                  options={customers}
                  placeholder="Tìm tên khách, SĐT, email..."
                  emptyText="Không tìm thấy khách hàng"
                  getOptionLabel={(customer) => customer.fullName}
                  getOptionMeta={(customer) => `${customer.phone || 'Chưa có SĐT'}${customer.email ? ` · ${customer.email}` : ''}`}
                  getSearchFields={(customer) => [customer.fullName, customer.phone, customer.email, customer.address]}
                />
                <button type="button" onClick={() => setShowCustomerModal(true)} className="btn-secondary h-12 text-xs px-3">
                  <Plus size={14} />
                </button>
              </div>
              {carForm.formState.errors.customerId && <p className="form-error">{carForm.formState.errors.customerId.message}</p>}
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setShowCarModal(false)} className="btn-secondary">Hủy</button>
            <button type="submit" disabled={submitting} className="btn-primary">Lưu xe</button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={showCustomerModal} onClose={() => setShowCustomerModal(false)} title="Thêm khách hàng mới">
        <form onSubmit={customerForm.handleSubmit(onCreateCustomer)} className="space-y-4">
          <div>
            <label className="form-label">Họ và tên <span className="text-red-500">*</span></label>
            <input {...customerForm.register('fullName', customerRules.fullName)} className="input-field" />
            {customerForm.formState.errors.fullName && <p className="form-error">{customerForm.formState.errors.fullName.message}</p>}
          </div>
          <div>
            <label className="form-label">Số điện thoại <span className="text-red-500">*</span></label>
            <input {...customerForm.register('phone', customerRules.phone)} className="input-field" />
            {customerForm.formState.errors.phone && <p className="form-error">{customerForm.formState.errors.phone.message}</p>}
          </div>
          <div>
            <label className="form-label">Email</label>
            <input type="email" {...customerForm.register('email', customerRules.email)} className="input-field" />
            {customerForm.formState.errors.email && <p className="form-error">{customerForm.formState.errors.email.message}</p>}
          </div>
          <div>
            <label className="form-label">Địa chỉ</label>
            <input {...customerForm.register('address', customerRules.address)} className="input-field" />
            {customerForm.formState.errors.address && <p className="form-error">{customerForm.formState.errors.address.message}</p>}
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setShowCustomerModal(false)} className="btn-secondary">Hủy</button>
            <button type="submit" disabled={submitting} className="btn-primary">Lưu</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
