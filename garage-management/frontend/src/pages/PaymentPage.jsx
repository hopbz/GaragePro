import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { Plus, CreditCard, RefreshCw, Printer } from 'lucide-react'
import { paymentAPI, repairAPI } from '../services/api'
import { Modal, Spinner, PageHeader, EmptyState, SearchInput, SearchableSelect, formatCurrency, formatDate, StatusBadge } from '../components/common'
import { getApiErrorMessage, required } from '../utils/validation'
import { matchesSearch } from '../utils/search'

const paymentMethodLabel = (method) => {
  if (method === 'TRANSFER') return 'Chuyển khoản'
  if (method === 'CARD') return 'Thẻ ngân hàng'
  return 'Tiền mặt'
}

const toNumber = (value) => Number(value || 0)

export default function PaymentPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialKeyword = searchParams.get('keyword') || ''

  const [payments, setPayments] = useState([])
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [search, setSearch] = useState(initialKeyword)

  const [selectedReceipt, setSelectedReceipt] = useState(null)
  const [selectedRepairOrder, setSelectedRepairOrder] = useState(null)
  const [selectedOrderDetails, setSelectedOrderDetails] = useState([])
  const [selectedOrderPayments, setSelectedOrderPayments] = useState([])
  const [detailLoading, setDetailLoading] = useState(false)

  const form = useForm({
    defaultValues: {
      paymentDate: new Date().toISOString().split('T')[0],
      paymentMethod: 'CASH',
    },
  })

  const load = async (keyword = '') => {
    setLoading(true)
    try {
      const [paymentRes, orderRes] = await Promise.all([
        paymentAPI.getAll(keyword || undefined),
        repairAPI.getAll(),
      ])
      setPayments(paymentRes.data.data || [])
      setOrders((orderRes.data.data || []).filter((o) => o.status === 'COMPLETED' && toNumber(o.debtAmount) > 0))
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

  const onOrderSelect = (orderId) => {
    const order = orders.find((o) => o.id == orderId)
    setSelectedOrder(order || null)
    if (!order) return
    form.setValue('customerId', order.reception?.car?.customer?.id)
    form.setValue('amount', order.debtAmount)
  }

  const onSubmit = async (data) => {
    if (!selectedOrder) {
      toast.error('Vui lòng chọn phiếu sửa chữa')
      return
    }
    if (toNumber(data.amount) > toNumber(selectedOrder?.debtAmount)) {
      toast.error(`Số tiền không được vượt quá tiền nợ: ${formatCurrency(selectedOrder?.debtAmount)}`)
      return
    }

    setSubmitting(true)
    try {
      await paymentAPI.create({ ...data, repairOrderId: data.repairOrderId })
      toast.success('Lập phiếu thu tiền thành công!')
      setShowModal(false)
      form.reset({
        paymentDate: new Date().toISOString().split('T')[0],
        paymentMethod: 'CASH',
      })
      setSelectedOrder(null)
      load(search.trim())
    } catch (e) {
      toast.error(getApiErrorMessage(e, 'Lỗi lập phiếu thu'))
    } finally {
      setSubmitting(false)
    }
  }

  const openReceiptDetail = async (receipt) => {
    if (!receipt?.repairOrder?.id) return
    setDetailLoading(true)
    setSelectedReceipt(receipt)
    setShowDetailModal(true)
    try {
      const [orderRes, detailRes, paymentRes] = await Promise.all([
        repairAPI.getById(receipt.repairOrder.id),
        repairAPI.getDetails(receipt.repairOrder.id),
        paymentAPI.getByOrder(receipt.repairOrder.id),
      ])
      setSelectedRepairOrder(orderRes.data.data || receipt.repairOrder)
      setSelectedOrderDetails(detailRes.data.data || [])
      setSelectedOrderPayments(paymentRes.data.data || [])
    } catch (e) {
      toast.error(getApiErrorMessage(e, 'Không tải được chi tiết phiếu thu'))
    } finally {
      setDetailLoading(false)
    }
  }

  const printInvoice = () => {
    if (!selectedReceipt || !selectedRepairOrder) return

    const detailRows = selectedOrderDetails.map((item, index) => `
      <tr>
        <td style="padding:8px;border:1px solid #ddd;text-align:center;">${index + 1}</td>
        <td style="padding:8px;border:1px solid #ddd;">${item.description || ''}</td>
        <td style="padding:8px;border:1px solid #ddd;">${item.sparePart?.name || '—'}</td>
        <td style="padding:8px;border:1px solid #ddd;">${item.laborType?.name || '—'}</td>
        <td style="padding:8px;border:1px solid #ddd;text-align:right;">${item.quantity || 0}</td>
        <td style="padding:8px;border:1px solid #ddd;text-align:right;">${formatCurrency(item.totalAmount || 0)}</td>
      </tr>
    `).join('')

    const paymentRows = selectedOrderPayments.map((p, index) => `
      <tr>
        <td style="padding:8px;border:1px solid #ddd;text-align:center;">${index + 1}</td>
        <td style="padding:8px;border:1px solid #ddd;">${p.receiptCode}</td>
        <td style="padding:8px;border:1px solid #ddd;">${formatDate(p.paymentDate)}</td>
        <td style="padding:8px;border:1px solid #ddd;">${paymentMethodLabel(p.paymentMethod)}</td>
        <td style="padding:8px;border:1px solid #ddd;text-align:right;">${formatCurrency(p.amount || 0)}</td>
      </tr>
    `).join('')

    const html = `
      <html>
      <head>
        <meta charset="utf-8" />
        <title>Hóa đơn ${selectedReceipt.receiptCode}</title>
      </head>
      <body style="font-family: Arial, sans-serif; padding: 24px; color:#111827;">
        <h2 style="margin:0;">GaraPro - Quản lý Gara Ô Tô</h2>
        <p style="margin:4px 0 20px 0;color:#6b7280;">HÓA ĐƠN THANH TOÁN</p>
        <div style="display:flex;justify-content:space-between;gap:24px;margin-bottom:16px;">
          <div>
            <div><strong>Mã phiếu thu:</strong> ${selectedReceipt.receiptCode}</div>
            <div><strong>Ngày thu:</strong> ${formatDate(selectedReceipt.paymentDate)}</div>
            <div><strong>Phiếu sửa chữa:</strong> ${selectedRepairOrder.orderCode || ''}</div>
            <div><strong>Biển số:</strong> ${selectedRepairOrder.reception?.car?.licensePlate || ''}</div>
          </div>
          <div>
            <div><strong>Khách hàng:</strong> ${selectedReceipt.customer?.fullName || ''}</div>
            <div><strong>Số điện thoại:</strong> ${selectedReceipt.customer?.phone || ''}</div>
            <div><strong>Phương thức:</strong> ${paymentMethodLabel(selectedReceipt.paymentMethod)}</div>
          </div>
        </div>

        <h3 style="margin:20px 0 8px 0;">Danh sách hạng mục sửa chữa</h3>
        <table style="width:100%;border-collapse:collapse;font-size:13px;">
          <thead>
            <tr style="background:#f3f4f6;">
              <th style="padding:8px;border:1px solid #ddd;">#</th>
              <th style="padding:8px;border:1px solid #ddd;text-align:left;">Nội dung</th>
              <th style="padding:8px;border:1px solid #ddd;text-align:left;">Phụ tùng</th>
              <th style="padding:8px;border:1px solid #ddd;text-align:left;">Tiền công</th>
              <th style="padding:8px;border:1px solid #ddd;">SL</th>
              <th style="padding:8px;border:1px solid #ddd;text-align:right;">Thành tiền</th>
            </tr>
          </thead>
          <tbody>${detailRows || '<tr><td colspan="6" style="padding:8px;border:1px solid #ddd;text-align:center;">Không có dữ liệu</td></tr>'}</tbody>
        </table>

        <h3 style="margin:20px 0 8px 0;">Lịch sử thanh toán</h3>
        <table style="width:100%;border-collapse:collapse;font-size:13px;">
          <thead>
            <tr style="background:#f3f4f6;">
              <th style="padding:8px;border:1px solid #ddd;">#</th>
              <th style="padding:8px;border:1px solid #ddd;text-align:left;">Mã phiếu</th>
              <th style="padding:8px;border:1px solid #ddd;text-align:left;">Ngày thu</th>
              <th style="padding:8px;border:1px solid #ddd;text-align:left;">Phương thức</th>
              <th style="padding:8px;border:1px solid #ddd;text-align:right;">Số tiền</th>
            </tr>
          </thead>
          <tbody>${paymentRows}</tbody>
        </table>

        <div style="margin-top:16px;display:flex;justify-content:flex-end;">
          <table style="font-size:14px;">
            <tr><td style="padding:4px 12px;">Tổng hóa đơn:</td><td style="padding:4px 12px;text-align:right;"><strong>${formatCurrency(selectedRepairOrder.finalAmount || 0)}</strong></td></tr>
            <tr><td style="padding:4px 12px;">Đã thanh toán:</td><td style="padding:4px 12px;text-align:right;"><strong>${formatCurrency(selectedRepairOrder.paidAmount || 0)}</strong></td></tr>
            <tr><td style="padding:4px 12px;">Còn nợ:</td><td style="padding:4px 12px;text-align:right;color:#dc2626;"><strong>${formatCurrency(selectedRepairOrder.debtAmount || 0)}</strong></td></tr>
          </table>
        </div>

        <div style="margin-top:48px;display:flex;justify-content:space-between;text-align:center;">
          <div style="width:30%;">
            <div style="font-weight:600;font-size:15px;">Khách hàng</div>
            <div style="margin-top:8px;font-size:12px;">(Ký, ghi rõ họ tên)</div>
          </div>
          <div style="width:30%;">
            <div style="font-weight:600;font-size:15px;">Thu ngân</div>
            <div style="margin-top:8px;font-size:12px;">(Ký, ghi rõ họ tên)</div>
          </div>
          <div style="width:30%;">
            <div style="font-weight:600;font-size:15px;">Quản lý</div>
            <div style="margin-top:8px;font-size:12px;">(Ký, ghi rõ họ tên)</div>
          </div>
        </div>
      </body>
      </html>
    `

    const printWindow = window.open('', '_blank', 'width=1100,height=800')
    if (!printWindow) {
      toast.error('Không mở được cửa sổ in. Hãy kiểm tra popup blocker.')
      return
    }
    printWindow.document.open()
    printWindow.document.write(html)
    printWindow.document.close()
    printWindow.focus()
    printWindow.print()
  }

  const filteredPayments = useMemo(
    () => payments.filter((p) => matchesSearch(search, p.receiptCode, p.customer?.fullName, p.customer?.phone, p.repairOrder?.orderCode, p.notes)),
    [payments, search]
  )

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title="Thu tiền"
        subtitle="Lập phiếu thu tiền sửa chữa (BM4 - QĐ4)"
        actions={(
          <div className="flex gap-2">
            <button onClick={() => load(search.trim())} className="btn-secondary text-sm py-1.5 px-3"><RefreshCw size={15} /></button>
            <button onClick={() => setShowModal(true)} className="btn-primary text-sm">
              <Plus size={16} />Lập phiếu thu
            </button>
          </div>
        )}
      />

      <div className="card">
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="section-title">Danh sách phiếu thu ({filteredPayments.length})</h2>
          <SearchInput value={search} onChange={setSearch} placeholder="Mã phiếu, mã sửa chữa, khách hàng..." />
        </div>
        {loading ? <Spinner /> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  {['Mã phiếu', 'Khách hàng', 'Phiếu sửa chữa', 'Ngày thu', 'Số tiền', 'PT thanh toán', ''].map((h) => (
                    <th key={h} className="table-header text-left">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredPayments.length === 0 ? (
                  <tr><td colSpan={7}><EmptyState icon={CreditCard} title="Chưa có phiếu thu tiền" /></td></tr>
                ) : filteredPayments.map((p) => (
                  <tr
                    key={p.id}
                    className="hover:bg-gray-50 cursor-pointer transition-colors"
                    onDoubleClick={() => openReceiptDetail(p)}
                  >
                    <td className="table-cell font-mono text-blue-600 font-medium text-xs">{p.receiptCode}</td>
                    <td className="table-cell">
                      <div>{p.customer?.fullName}</div>
                      <div className="text-xs text-gray-400">{p.customer?.phone}</div>
                    </td>
                    <td className="table-cell text-xs font-mono">{p.repairOrder?.orderCode}</td>
                    <td className="table-cell">{formatDate(p.paymentDate)}</td>
                    <td className="table-cell font-bold text-emerald-600">{formatCurrency(p.amount)}</td>
                    <td className="table-cell"><span className="badge-blue">{paymentMethodLabel(p.paymentMethod)}</span></td>
                    <td className="table-cell">
                      <button
                        type="button"
                        onClick={(e) => e.stopPropagation()}
                        onDoubleClick={(e) => {
                          e.stopPropagation()
                          openReceiptDetail(p)
                        }}
                        className="text-xs px-2 py-1 bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
                      >
                        Chi tiết
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Lập phiếu thu tiền (BM4)">
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="form-label">Chọn phiếu sửa chữa <span className="text-red-500">*</span></label>
	            <SearchableSelect
	              value={selectedOrder?.id || ''}
	              onChange={(value) => {
	                form.setValue('repairOrderId', value, { shouldValidate: true })
	                onOrderSelect(value)
	              }}
	              options={orders}
	              placeholder="Tìm mã phiếu, biển số, khách hàng, SĐT..."
	              emptyText="Không có phiếu sửa chữa còn nợ phù hợp"
	              getOptionLabel={(order) => `${order.orderCode} - ${order.reception?.car?.licensePlate || ''}`}
	              getOptionMeta={(order) => `${order.reception?.car?.customer?.fullName || 'Chưa có khách hàng'} · ${order.reception?.car?.customer?.phone || 'Chưa có SĐT'} · Nợ: ${formatCurrency(order.debtAmount)}`}
	              getSearchFields={(order) => [
	                order.orderCode,
	                order.reception?.receptionCode,
	                order.reception?.car?.licensePlate,
	                order.reception?.car?.customer?.fullName,
	                order.reception?.car?.customer?.phone,
	                order.reception?.car?.carBrand?.name,
	              ]}
	            />
	            <select
              {...form.register('repairOrderId', { required: required('Phiếu sửa chữa') })}
              onChange={(e) => {
                form.setValue('repairOrderId', e.target.value)
                onOrderSelect(e.target.value)
              }}
	              className="hidden"
            >
              <option value="">-- Chọn phiếu sửa chữa còn nợ --</option>
              {orders.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.orderCode} - {o.reception?.car?.licensePlate} (Nợ: {formatCurrency(o.debtAmount)})
                </option>
              ))}
            </select>
            {form.formState.errors.repairOrderId && <p className="form-error">{form.formState.errors.repairOrderId.message}</p>}
          </div>

          {selectedOrder && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm">
              <div className="flex justify-between"><span className="text-amber-700 font-medium">Tổng tiền:</span><span>{formatCurrency(selectedOrder.finalAmount)}</span></div>
              <div className="flex justify-between"><span className="text-amber-700 font-medium">Đã trả:</span><span>{formatCurrency(selectedOrder.paidAmount)}</span></div>
              <div className="flex justify-between font-bold"><span className="text-red-600">Còn nợ:</span><span className="text-red-600">{formatCurrency(selectedOrder.debtAmount)}</span></div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="form-label">Số tiền thu <span className="text-red-500">*</span></label>
              <input
                type="number"
                min="1"
                {...form.register('amount', {
                  required: required('Số tiền thu'),
                  min: { value: 1, message: 'Số tiền thu phải lớn hơn 0' },
                  validate: (value) => !selectedOrder || toNumber(value) <= toNumber(selectedOrder.debtAmount) || 'Số tiền không được vượt quá tiền nợ',
                })}
                className="input-field"
              />
              {form.formState.errors.amount && <p className="form-error">{form.formState.errors.amount.message}</p>}
            </div>
            <div>
              <label className="form-label">Ngày thu <span className="text-red-500">*</span></label>
              <input type="date" {...form.register('paymentDate', { required: required('Ngày thu') })} className="input-field" />
              {form.formState.errors.paymentDate && <p className="form-error">{form.formState.errors.paymentDate.message}</p>}
            </div>
          </div>

          <div>
            <label className="form-label">Phương thức thanh toán</label>
            <select {...form.register('paymentMethod', { required: required('Phương thức thanh toán') })} className="input-field">
              <option value="CASH">Tiền mặt</option>
              <option value="TRANSFER">Chuyển khoản</option>
              <option value="CARD">Thẻ ngân hàng</option>
            </select>
            {form.formState.errors.paymentMethod && <p className="form-error">{form.formState.errors.paymentMethod.message}</p>}
          </div>

          <div>
            <label className="form-label">Ghi chú</label>
            <input {...form.register('notes', { maxLength: { value: 1000, message: 'Ghi chú tối đa 1000 ký tự' } })} className="input-field" />
            {form.formState.errors.notes && <p className="form-error">{form.formState.errors.notes.message}</p>}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Hủy</button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Đang lưu...' : 'Lập phiếu thu'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={showDetailModal} onClose={() => setShowDetailModal(false)} title={`Chi tiết phiếu thu: ${selectedReceipt?.receiptCode || ''}`} size="xl">
        {detailLoading ? <Spinner text="Đang tải dữ liệu chi tiết..." /> : (
          <div className="space-y-4">
            <div className="flex items-center justify-end">
              <button onClick={printInvoice} className="btn-secondary text-sm">
                <Printer size={15} />In hóa đơn
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-gray-50 rounded-lg p-3">
                <div className="text-xs text-gray-500 mb-1">Khách hàng</div>
                <div className="font-semibold">{selectedReceipt?.customer?.fullName || '—'}</div>
                <div className="text-sm text-gray-500">{selectedReceipt?.customer?.phone || '—'}</div>
              </div>
              <div className="bg-gray-50 rounded-lg p-3">
                <div className="text-xs text-gray-500 mb-1">Xe</div>
                <div className="font-semibold">{selectedRepairOrder?.reception?.car?.licensePlate || '—'}</div>
                <div className="text-sm text-gray-500">{selectedRepairOrder?.reception?.car?.carBrand?.name || '—'}</div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="bg-blue-50 rounded-lg p-3">
                <div className="text-xs text-gray-500 mb-1">Phiếu sửa chữa</div>
                <div className="font-semibold font-mono">{selectedRepairOrder?.orderCode || '—'}</div>
                <div className="text-xs mt-1"><StatusBadge status={selectedRepairOrder?.status} /></div>
              </div>
              <div className="bg-emerald-50 rounded-lg p-3">
                <div className="text-xs text-gray-500 mb-1">Tổng tiền</div>
                <div className="font-semibold">{formatCurrency(selectedRepairOrder?.finalAmount || 0)}</div>
              </div>
              <div className="bg-red-50 rounded-lg p-3">
                <div className="text-xs text-gray-500 mb-1">Còn nợ</div>
                <div className="font-semibold text-red-600">{formatCurrency(selectedRepairOrder?.debtAmount || 0)}</div>
              </div>
            </div>

            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <div className="px-4 py-3 bg-gray-50 border-b border-gray-200 font-semibold text-sm">Hạng mục đã sửa</div>
              <table className="w-full text-sm">
                <thead>
                  <tr>
                    {['#', 'Nội dung', 'Phụ tùng', 'Tiền công', 'SL', 'Thành tiền'].map((h) => (
                      <th key={h} className="table-header text-left">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {selectedOrderDetails.length === 0 ? (
                    <tr><td className="table-cell text-gray-400" colSpan={6}>Không có dữ liệu chi tiết sửa chữa</td></tr>
                  ) : selectedOrderDetails.map((d, idx) => (
                    <tr key={d.id || idx} className="border-t border-gray-100">
                      <td className="table-cell text-gray-400">{idx + 1}</td>
                      <td className="table-cell font-medium">{d.description}</td>
                      <td className="table-cell">{d.sparePart?.name || '—'}</td>
                      <td className="table-cell">{d.laborType?.name || '—'}</td>
                      <td className="table-cell">{d.quantity}</td>
                      <td className="table-cell font-semibold">{formatCurrency(d.totalAmount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <div className="px-4 py-3 bg-gray-50 border-b border-gray-200 font-semibold text-sm">Lịch sử thanh toán phiếu này</div>
              <table className="w-full text-sm">
                <thead>
                  <tr>
                    {['Mã phiếu', 'Ngày thu', 'Phương thức', 'Số tiền', 'Ghi chú'].map((h) => (
                      <th key={h} className="table-header text-left">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {selectedOrderPayments.map((p) => (
                    <tr key={p.id} className={`border-t border-gray-100 ${p.id === selectedReceipt?.id ? 'bg-blue-50/60' : ''}`}>
                      <td className="table-cell font-mono text-blue-600">{p.receiptCode}</td>
                      <td className="table-cell">{formatDate(p.paymentDate)}</td>
                      <td className="table-cell">{paymentMethodLabel(p.paymentMethod)}</td>
                      <td className="table-cell font-semibold text-emerald-600">{formatCurrency(p.amount)}</td>
                      <td className="table-cell text-gray-500">{p.notes || '—'}</td>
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
