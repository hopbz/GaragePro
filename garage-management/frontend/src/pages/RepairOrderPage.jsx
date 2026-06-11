import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { Car, Plus, RefreshCw, Search, Trash2, Wrench } from 'lucide-react'
import { carAPI, repairAPI, receptionAPI, sparePartAPI } from '../services/api'
import { EmptyState, Modal, PageHeader, SearchInput, SearchableSelect, Spinner, StatusBadge, formatCurrency, formatDate } from '../components/common'
import { getApiErrorMessage, required } from '../utils/validation'
import { matchesSearch } from '../utils/search'

const emptyDetailItem = { description: '', sparePartId: '', laborTypeId: '', quantity: 1, unitPrice: 0, laborCost: 0 }

const hasActiveRepairOrder = (orders, receptionId) => orders.some((order) =>
  order.reception?.id === receptionId && order.status !== 'CANCELLED'
)

export default function RepairOrderPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const initialKeyword = searchParams.get('keyword') || ''

  const [orders, setOrders] = useState([])
  const [allOrders, setAllOrders] = useState([])
  const [receptions, setReceptions] = useState([])
  const [cars, setCars] = useState([])
  const [spareParts, setSpareParts] = useState([])
  const [laborTypes, setLaborTypes] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [orderDetails, setOrderDetails] = useState([])
  const [submitting, setSubmitting] = useState(false)
  const [search, setSearch] = useState(initialKeyword)
  const [receptionSearch, setReceptionSearch] = useState('')
  const [selectedReception, setSelectedReception] = useState(null)
  const [creatingQuickReception, setCreatingQuickReception] = useState(false)
  const [detailItems, setDetailItems] = useState([{ ...emptyDetailItem }])

  const form = useForm({
    defaultValues: {
      repairDate: new Date().toISOString().split('T')[0],
      discount: 0,
      receptionId: '',
    },
  })

  const load = async (keyword = '') => {
    setLoading(true)
    try {
      const [ordersRes, allOrdersRes, recRes, carsRes, partsRes, laborRes] = await Promise.all([
        repairAPI.getAll(keyword || undefined),
        keyword ? repairAPI.getAll() : Promise.resolve(null),
        receptionAPI.getActive(),
        carAPI.getAll(),
        sparePartAPI.getAll(),
        sparePartAPI.getLaborTypes(),
      ])
      setOrders(ordersRes.data.data || [])
      setAllOrders((allOrdersRes || ordersRes).data.data || [])
      setReceptions(recRes.data.data || [])
      setCars(carsRes.data.data || [])
      setSpareParts(partsRes.data.data || [])
      setLaborTypes(laborRes.data.data || [])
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

  const availableReceptions = useMemo(() => receptions.filter((reception) =>
    !hasActiveRepairOrder(allOrders, reception.id)
  ), [allOrders, receptions])

  const filteredReceptions = useMemo(() => {
    const keyword = receptionSearch.trim()
    if (!keyword) return availableReceptions
    return availableReceptions.filter((reception) => matchesSearch(
      keyword,
      reception.receptionCode,
      reception.car?.licensePlate,
      reception.car?.carBrand?.name,
      reception.car?.carModel,
      reception.car?.customer?.fullName,
      reception.car?.customer?.phone,
      reception.symptoms
    ))
  }, [availableReceptions, receptionSearch])

  const carSuggestions = useMemo(() => {
    const keyword = receptionSearch.trim()
    if (!keyword) return []

    const activeCarIds = new Set(receptions.map((reception) => reception.car?.id).filter(Boolean))
    return cars
      .filter((car) => !activeCarIds.has(car.id))
      .filter((car) => matchesSearch(
        keyword,
        car.licensePlate,
        car.carBrand?.name,
        car.carModel,
        car.carColor,
        car.customer?.fullName,
        car.customer?.phone,
        car.customer?.email,
        car.customer?.address
      ))
      .slice(0, 8)
  }, [cars, receptionSearch, receptions])

  const filteredOrders = useMemo(() => orders.filter((order) => matchesSearch(
    search,
    order.orderCode,
    order.reception?.receptionCode,
    order.reception?.car?.licensePlate,
    order.reception?.car?.carBrand?.name,
    order.reception?.car?.customer?.fullName,
    order.reception?.car?.customer?.phone,
    order.notes
  )), [orders, search])

  const subtotal = detailItems.reduce((sum, item) => sum + calcItemTotal(item), 0)

  function calcItemTotal(item) {
    const qty = Number(item.quantity) || 1
    const price = Number(item.unitPrice) || 0
    const labor = Number(item.laborCost) || 0
    return qty * price + labor
  }

  const openCreateModal = () => {
    setReceptionSearch('')
    setSelectedReception(null)
    form.reset({ repairDate: new Date().toISOString().split('T')[0], discount: 0, receptionId: '' })
    setDetailItems([{ ...emptyDetailItem }])
    setShowModal(true)
  }

  const selectReception = (reception) => {
    setSelectedReception(reception)
    form.setValue('receptionId', reception.id, { shouldValidate: true })
    setReceptionSearch(`${reception.receptionCode} - ${reception.car?.licensePlate || ''}`)
  }

  const createReceptionFromCar = async (car) => {
    setCreatingQuickReception(true)
    try {
      const repairDate = form.getValues('repairDate') || new Date().toISOString().split('T')[0]
      const response = await receptionAPI.create({
        carId: car.id,
        receptionDate: repairDate,
        symptoms: '',
      })
      const newReception = response.data.data
      setReceptions((prev) => [newReception, ...prev])
      selectReception(newReception)
      toast.success('Đã tạo phiếu tiếp nhận và chọn xe này')
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Không thể tạo nhanh phiếu tiếp nhận'))
    } finally {
      setCreatingQuickReception(false)
    }
  }

  const viewDetails = async (order) => {
    setSelectedOrder(order)
    const res = await repairAPI.getDetails(order.id)
    setOrderDetails(res.data.data || [])
    setShowDetailModal(true)
  }

  const onPartChange = (idx, partId) => {
    const part = spareParts.find((p) => p.id == partId)
    const updated = [...detailItems]
    updated[idx] = { ...updated[idx], sparePartId: partId, unitPrice: part?.unitPrice || 0 }
    setDetailItems(updated)
  }

  const onLaborChange = (idx, laborId) => {
    const labor = laborTypes.find((l) => l.id == laborId)
    const updated = [...detailItems]
    updated[idx] = { ...updated[idx], laborTypeId: laborId, laborCost: labor?.price || 0 }
    setDetailItems(updated)
  }

  const onSubmit = async (data) => {
    if (!selectedReception) {
      toast.error('Vui lòng chọn phiếu tiếp nhận', { id: 'repair-reception-required' })
      return
    }

    const normalizedDetails = detailItems
      .map((item) => ({
        ...item,
        description: item.description?.trim() || '',
        quantity: Number(item.quantity || 0),
        unitPrice: Number(item.unitPrice || 0),
        laborCost: Number(item.laborCost || 0),
      }))
      .filter((item) => item.description || item.sparePartId || item.laborTypeId || item.unitPrice > 0 || item.laborCost > 0)
      .map((item) => {
        if (item.description) return item
        const sparePart = spareParts.find((p) => p.id == item.sparePartId)
        const laborType = laborTypes.find((l) => l.id == item.laborTypeId)
        const autoDescription = [sparePart?.name, laborType?.name].filter(Boolean).join(' - ')
        return { ...item, description: autoDescription || 'Hạng mục sửa chữa' }
      })

    if (normalizedDetails.length === 0) {
      toast.error('Vui lòng thêm ít nhất một hạng mục', { id: 'repair-detail-required' })
      return
    }
    if (normalizedDetails.some((d) => d.quantity < 1 || d.unitPrice < 0 || d.laborCost < 0)) {
      toast.error('Số lượng, đơn giá hoặc tiền công không hợp lệ', { id: 'repair-detail-invalid-money' })
      return
    }
    if (normalizedDetails.some((d) => !d.sparePartId && !d.laborTypeId && d.unitPrice === 0 && d.laborCost === 0)) {
      toast.error('Mỗi hạng mục cần có vật tư, tiền công hoặc số tiền phát sinh', { id: 'repair-detail-content-required' })
      return
    }
    if (Number(data.discount || 0) > subtotal) {
      toast.error('Giảm giá không được lớn hơn tổng tiền', { id: 'repair-discount-invalid' })
      return
    }

    setSubmitting(true)
    try {
      await repairAPI.create({
        ...data,
        receptionId: selectedReception.id,
        details: normalizedDetails,
      })
      toast.success('Tạo phiếu sửa chữa thành công!')
      setShowModal(false)
      form.reset({ repairDate: new Date().toISOString().split('T')[0], discount: 0, receptionId: '' })
      setSelectedReception(null)
      setReceptionSearch('')
      setDetailItems([{ ...emptyDetailItem }])
      load(search.trim())
    } catch (e) {
      toast.error(getApiErrorMessage(e, 'Lỗi tạo phiếu sửa chữa'))
    } finally {
      setSubmitting(false)
    }
  }

  const completeOrder = async (id) => {
    try {
      await repairAPI.complete(id)
      toast.success('Hoàn thành phiếu sửa chữa!')
      load(search.trim())
    } catch (e) {
      toast.error(getApiErrorMessage(e, 'Không thể hoàn thành phiếu sửa chữa'))
    }
  }

  const cancelOrder = async (id) => {
    try {
      await repairAPI.cancel(id)
      toast.success('Đã hủy phiếu sửa chữa!')
      load(search.trim())
    } catch (e) {
      toast.error(getApiErrorMessage(e, 'Không thể hủy phiếu sửa chữa'))
    }
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title="Phiếu sửa chữa"
        subtitle="Quản lý phiếu sửa chữa xe (BM2 - QĐ2)"
        actions={(
          <div className="flex gap-2">
            <button onClick={() => load(search.trim())} className="btn-secondary text-sm py-1.5 px-3"><RefreshCw size={15} /></button>
            <button onClick={openCreateModal} className="btn-primary text-sm">
              <Plus size={16} />Tạo phiếu mới
            </button>
          </div>
        )}
      />

      <div className="card">
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="section-title">Danh sách phiếu sửa chữa ({filteredOrders.length})</h2>
          <SearchInput value={search} onChange={setSearch} placeholder="Mã phiếu, biển số, khách hàng..." />
        </div>
        {loading ? <Spinner /> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  {['Mã phiếu', 'Xe', 'Ngày sửa', 'Tổng tiền', 'Đã trả', 'Còn nợ', 'Trạng thái', ''].map((h) => (
                    <th key={h} className="table-header text-left">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredOrders.length === 0 ? (
                  <tr><td colSpan={8}><EmptyState icon={Wrench} title="Chưa có phiếu sửa chữa" /></td></tr>
                ) : filteredOrders.map((order) => (
                  <tr
                    key={order.id}
                    className="hover:bg-gray-50 transition-colors cursor-pointer"
                    onDoubleClick={() => viewDetails(order)}
                  >
                    <td className="table-cell font-mono text-blue-600 font-medium text-xs">{order.orderCode}</td>
                    <td className="table-cell">
                      <div className="font-semibold">{order.reception?.car?.licensePlate}</div>
                      <div className="text-xs text-gray-400">{order.reception?.car?.customer?.fullName}</div>
                    </td>
                    <td className="table-cell">{formatDate(order.repairDate)}</td>
                    <td className="table-cell font-semibold text-gray-900">{formatCurrency(order.finalAmount)}</td>
                    <td className="table-cell text-emerald-600">{formatCurrency(order.paidAmount)}</td>
                    <td className="table-cell">
                      <span className={`font-semibold ${order.debtAmount > 0 ? 'text-red-500' : 'text-gray-400'}`}>
                        {formatCurrency(order.debtAmount)}
                      </span>
                    </td>
                    <td className="table-cell"><StatusBadge status={order.status} /></td>
                    <td className="table-cell">
                      <div className="flex gap-1">
                        {order.status === 'DRAFT' && (
                          <>
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                completeOrder(order.id)
                              }}
                              className="text-xs px-2 py-1 bg-emerald-50 text-emerald-600 rounded hover:bg-emerald-100"
                            >
                              Hoàn thành
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                cancelOrder(order.id)
                              }}
                              className="text-xs px-2 py-1 bg-red-50 text-red-600 rounded hover:bg-red-100"
                            >
                              Hủy
                            </button>
                          </>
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

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Tạo phiếu sửa chữa (BM2)" size="xl">
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <input type="hidden" {...form.register('receptionId', { required: required('Phiếu tiếp nhận') })} />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="flex items-center justify-between">
                <label className="form-label">Phiếu tiếp nhận <span className="text-red-500">*</span></label>
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false)
                    navigate('/receptions')
                  }}
                  className="text-xs text-blue-600 hover:text-blue-700 font-medium"
                >
                  + Tiếp nhận xe mới
                </button>
              </div>

              <div className="relative">
                <Search size={16} className="absolute left-3 top-3 text-gray-400" />
                <input
                  value={receptionSearch}
                  onChange={(e) => {
                    setReceptionSearch(e.target.value)
                    setSelectedReception(null)
                    form.setValue('receptionId', '', { shouldValidate: true })
                  }}
                  placeholder="Tìm mã phiếu, biển số, SĐT, khách hàng..."
                  className="input-field pl-9"
                />
              </div>

              <div className="mt-2 max-h-72 overflow-y-auto rounded-lg border border-gray-200 bg-white">
                {filteredReceptions.length === 0 && carSuggestions.length === 0 ? (
                  <div className="p-3 text-sm text-gray-500">
                    Không có phiếu tiếp nhận phù hợp. Hãy tạo tiếp nhận xe mới trước khi lập phiếu sửa chữa.
                  </div>
                ) : filteredReceptions.map((reception) => (
                  <button
                    key={reception.id}
                    type="button"
                    onClick={() => selectReception(reception)}
                    className={`w-full border-b border-gray-100 px-3 py-2 text-left last:border-0 hover:bg-blue-50 ${selectedReception?.id === reception.id ? 'bg-blue-50' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="font-semibold text-gray-900">
                        {reception.receptionCode} - {reception.car?.licensePlate}
                      </div>
                      <StatusBadge status={reception.status} />
                    </div>
                    <div className="mt-1 text-xs text-gray-500">
                      {reception.car?.customer?.fullName || 'Chưa có tên'} · {reception.car?.customer?.phone || 'Chưa có SĐT'}
                    </div>
                    <div className="text-xs text-gray-400">
                      {reception.car?.carBrand?.name || 'Chưa có hiệu xe'}{reception.car?.carModel ? ` - ${reception.car.carModel}` : ''} · {formatDate(reception.receptionDate)}
                    </div>
                  </button>
                ))}

                {carSuggestions.length > 0 && (
                  <div className={filteredReceptions.length > 0 ? 'border-t border-gray-200' : ''}>
                    <div className="bg-amber-50 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-amber-700">
                      Xe/khách đã có trong hệ thống, chưa có phiếu tiếp nhận mở
                    </div>
                    {carSuggestions.map((car) => (
                      <button
                        key={car.id}
                        type="button"
                        disabled={creatingQuickReception}
                        onClick={() => createReceptionFromCar(car)}
                        className="w-full border-b border-gray-100 px-3 py-2 text-left last:border-0 hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="font-semibold text-gray-900">
                            {car.licensePlate} - {car.carBrand?.name || 'Chưa có hiệu xe'}
                          </div>
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">
                            Tạo tiếp nhận
                          </span>
                        </div>
                        <div className="mt-1 text-xs text-gray-500">
                          {car.customer?.fullName || 'Chưa có tên'} · {car.customer?.phone || 'Chưa có SĐT'}
                        </div>
                        <div className="text-xs text-gray-400">
                          {[car.carModel, car.carColor, car.customer?.email].filter(Boolean).join(' · ') || 'Bấm để tạo phiếu tiếp nhận cho xe này'}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {form.formState.errors.receptionId && <p className="form-error">{form.formState.errors.receptionId.message}</p>}
            </div>

            <div>
              <label className="form-label">Ngày sửa chữa <span className="text-red-500">*</span></label>
              <input type="date" {...form.register('repairDate', { required: required('Ngày sửa chữa') })} className="input-field" />
              {form.formState.errors.repairDate && <p className="form-error">{form.formState.errors.repairDate.message}</p>}

              {selectedReception ? (
                <div className="mt-3 rounded-lg border border-blue-100 bg-blue-50 p-3 text-sm">
                  <div className="mb-2 flex items-center gap-2 font-semibold text-blue-700">
                    <Car size={15} />Thông tin liên quan
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-gray-700">
                    <span className="text-gray-500">Biển số</span>
                    <span className="font-medium">{selectedReception.car?.licensePlate || '—'}</span>
                    <span className="text-gray-500">Khách hàng</span>
                    <span className="font-medium">{selectedReception.car?.customer?.fullName || '—'}</span>
                    <span className="text-gray-500">SĐT</span>
                    <span className="font-medium">{selectedReception.car?.customer?.phone || '—'}</span>
                    <span className="text-gray-500">Hiệu xe</span>
                    <span className="font-medium">{selectedReception.car?.carBrand?.name || '—'}</span>
                  </div>
                  {selectedReception.symptoms && (
                    <div className="mt-2 border-t border-blue-100 pt-2 text-gray-600">
                      {selectedReception.symptoms}
                    </div>
                  )}
                </div>
              ) : (
                <div className="mt-3 rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm text-gray-500">
                  Chọn một phiếu tiếp nhận để xem đầy đủ thông tin xe, khách hàng và triệu chứng.
                </div>
              )}
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="form-label mb-0">Hạng mục sửa chữa</label>
              <button
                type="button"
                onClick={() => setDetailItems([...detailItems, { ...emptyDetailItem }])}
                className="flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
              >
                <Plus size={13} /> Thêm hạng mục
              </button>
            </div>

            <div className="overflow-x-auto rounded-lg border border-gray-200">
              <table className="min-w-[980px] w-full text-xs">
                <thead className="bg-gray-50">
                  <tr>
                    {['Nội dung', 'Phụ tùng', 'Loại công', 'SL', 'Đơn giá', 'Tiền công', 'Thành tiền', ''].map((h) => (
                      <th key={h} className="px-2 py-2 text-left font-medium text-gray-500">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {detailItems.map((item, idx) => (
                    <tr key={idx} className="border-t border-gray-100">
                      <td className="px-2 py-1.5">
                        <input
                          value={item.description}
                          onChange={(e) => { const u = [...detailItems]; u[idx].description = e.target.value; setDetailItems(u) }}
                          placeholder="Nội dung..."
                          className="input-field py-1 text-xs"
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <SearchableSelect
                          value={item.sparePartId}
                          onChange={(value) => onPartChange(idx, value)}
                          options={spareParts}
                          placeholder="Tìm phụ tùng..."
                          emptyText="Không tìm thấy phụ tùng"
                          getOptionLabel={(part) => part.name}
                          getOptionMeta={(part) => `${part.partCode || ''}${part.unitPrice ? ` · ${formatCurrency(part.unitPrice)}` : ''}`}
                          getSearchFields={(part) => [part.name, part.partCode, part.category, part.unitPrice]}
                          className="w-44"
                          listClassName="max-h-36"
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <SearchableSelect
                          value={item.laborTypeId}
                          onChange={(value) => onLaborChange(idx, value)}
                          options={laborTypes}
                          placeholder="Tìm loại công..."
                          emptyText="Không tìm thấy loại công"
                          getOptionLabel={(labor) => labor.name}
                          getOptionMeta={(labor) => `${labor.code || ''}${labor.price ? ` · ${formatCurrency(labor.price)}` : ''}`}
                          getSearchFields={(labor) => [labor.name, labor.code, labor.description, labor.price]}
                          className="w-44"
                          listClassName="max-h-36"
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) => { const u = [...detailItems]; u[idx].quantity = e.target.value; setDetailItems(u) }}
                          className="input-field w-16 py-1 text-xs"
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          type="number"
                          min="0"
                          value={item.unitPrice}
                          onChange={(e) => { const u = [...detailItems]; u[idx].unitPrice = e.target.value; setDetailItems(u) }}
                          className="input-field w-24 py-1 text-xs"
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          type="number"
                          min="0"
                          value={item.laborCost}
                          onChange={(e) => { const u = [...detailItems]; u[idx].laborCost = e.target.value; setDetailItems(u) }}
                          className="input-field w-24 py-1 text-xs"
                        />
                      </td>
                      <td className="whitespace-nowrap px-2 py-1.5 font-semibold text-gray-700">{formatCurrency(calcItemTotal(item))}</td>
                      <td className="px-2 py-1.5">
                        {idx > 0 && (
                          <button
                            type="button"
                            onClick={() => setDetailItems(detailItems.filter((_, i) => i !== idx))}
                            className="text-red-400 hover:text-red-600"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-2 flex justify-end gap-4 text-sm">
              <span className="text-gray-500">Tổng cộng:</span>
              <span className="font-bold text-gray-900">{formatCurrency(subtotal)}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="form-label">Giảm giá (VNĐ)</label>
              <input
                type="number"
                min="0"
                {...form.register('discount', {
                  min: { value: 0, message: 'Giảm giá không được âm' },
                  validate: (value) => Number(value || 0) <= subtotal || 'Giảm giá không được lớn hơn tổng tiền',
                })}
                className="input-field"
              />
              {form.formState.errors.discount && <p className="form-error">{form.formState.errors.discount.message}</p>}
            </div>
            <div>
              <label className="form-label">Ghi chú</label>
              <input {...form.register('notes', { maxLength: { value: 1000, message: 'Ghi chú tối đa 1000 ký tự' } })} className="input-field" />
              {form.formState.errors.notes && <p className="form-error">{form.formState.errors.notes.message}</p>}
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t pt-2">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Hủy</button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Đang lưu...' : 'Tạo phiếu'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={showDetailModal} onClose={() => setShowDetailModal(false)} title={`Chi tiết: ${selectedOrder?.orderCode || ''}`} size="xl">
        {selectedOrder && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'Tổng tiền vật tư', value: formatCurrency(selectedOrder.totalParts), color: 'text-blue-600' },
                { label: 'Tổng tiền công', value: formatCurrency(selectedOrder.totalLabor), color: 'text-purple-600' },
                { label: 'Thành tiền', value: formatCurrency(selectedOrder.finalAmount), color: 'text-emerald-600' },
                { label: 'Đã thanh toán', value: formatCurrency(selectedOrder.paidAmount), color: 'text-gray-600' },
                { label: 'Còn nợ', value: formatCurrency(selectedOrder.debtAmount), color: 'text-red-600' },
                { label: 'Trạng thái', value: <StatusBadge status={selectedOrder.status} />, color: '' },
              ].map(({ label, value, color }) => (
                <div key={label} className="rounded-lg bg-gray-50 p-3">
                  <div className="mb-1 text-xs text-gray-500">{label}</div>
                  <div className={`text-sm font-semibold ${color}`}>{value}</div>
                </div>
              ))}
            </div>

            <div className="overflow-x-auto rounded-lg border border-gray-200">
              <table className="min-w-[920px] w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    {['#', 'Nội dung', 'Phụ tùng', 'Loại công', 'SL', 'Đơn giá', 'Tiền công', 'Thành tiền'].map((h) => (
                      <th key={h} className="table-header text-left">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {orderDetails.map((detail, idx) => (
                    <tr key={detail.id} className="border-t border-gray-50">
                      <td className="table-cell text-gray-400">{idx + 1}</td>
                      <td className="table-cell font-medium">{detail.description}</td>
                      <td className="table-cell text-gray-500">{detail.sparePart?.name || '—'}</td>
                      <td className="table-cell text-gray-500">{detail.laborType?.name || '—'}</td>
                      <td className="table-cell">{detail.quantity}</td>
                      <td className="table-cell">{formatCurrency(detail.unitPrice)}</td>
                      <td className="table-cell">{formatCurrency(detail.laborCost)}</td>
                      <td className="table-cell font-semibold">{formatCurrency(detail.totalAmount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
