import { useMemo, useState } from 'react'
import { X, Loader2, AlertTriangle } from 'lucide-react'

// ===== MODAL =====
export function Modal({ isOpen, onClose, title, children, size = 'md' }) {
  if (!isOpen) return null
  const sizes = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' }
  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal-content ${sizes[size]}`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
          <button onClick={onClose} className="p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
            <X size={20} />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  )
}

// ===== LOADING SPINNER =====
export function Spinner({ size = 'md', text }) {
  const sizes = { sm: 'w-4 h-4', md: 'w-8 h-8', lg: 'w-12 h-12' }
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-10">
      <Loader2 className={`${sizes[size]} text-blue-600 animate-spin`} />
      {text && <p className="text-gray-500 text-sm">{text}</p>}
    </div>
  )
}

// ===== EMPTY STATE =====
export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mb-4">
        {Icon && <Icon size={28} className="text-gray-400" />}
      </div>
      <h3 className="text-base font-semibold text-gray-900 mb-1">{title}</h3>
      {description && <p className="text-gray-500 text-sm mb-4 max-w-xs">{description}</p>}
      {action}
    </div>
  )
}

// ===== CONFIRM DIALOG =====
export function ConfirmDialog({ isOpen, onClose, onConfirm, title, message, confirmLabel = 'Xác nhận', danger = false }) {
  if (!isOpen) return null
  return (
    <div className="modal-overlay">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 animate-fade-in">
        <div className="flex items-center gap-3 mb-4">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${danger ? 'bg-red-100' : 'bg-amber-100'}`}>
            <AlertTriangle size={20} className={danger ? 'text-red-500' : 'text-amber-500'} />
          </div>
          <h3 className="font-semibold text-gray-900">{title}</h3>
        </div>
        <p className="text-gray-600 text-sm mb-6">{message}</p>
        <div className="flex gap-3 justify-end">
          <button onClick={onClose} className="btn-secondary text-sm py-1.5">Hủy</button>
          <button
            onClick={() => { onConfirm(); onClose() }}
            className={`${danger ? 'btn-danger' : 'btn-primary'} text-sm py-1.5`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

// ===== PAGE HEADER =====
export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="flex items-start justify-between mb-6">
      <div>
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="text-gray-500 text-sm mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  )
}

// ===== STATUS BADGE =====
export function StatusBadge({ status }) {
  const map = {
    WAITING: { label: 'Chờ sửa', cls: 'badge-yellow' },
    IN_PROGRESS: { label: 'Đang sửa', cls: 'badge-blue' },
    COMPLETED: { label: 'Hoàn thành', cls: 'badge-green' },
    DELIVERED: { label: 'Đã giao', cls: 'badge-gray' },
    CANCELLED: { label: 'Hủy', cls: 'badge-red' },
    DRAFT: { label: 'Nháp', cls: 'badge-gray' },
    CONFIRMED: { label: 'Xác nhận', cls: 'badge-blue' },
  }
  const s = map[status] || { label: status, cls: 'badge-gray' }
  return <span className={s.cls}>{s.label}</span>
}

// ===== FORMAT CURRENCY =====
export const formatCurrency = (amount) => {
  if (!amount && amount !== 0) return '—'
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount)
}

export const formatDate = (date) => {
  if (!date) return '—'
  return new Date(date).toLocaleDateString('vi-VN')
}

// ===== SEARCH INPUT =====
export function SearchInput({
  value,
  onChange,
  placeholder = 'Tìm kiếm...',
  className = 'w-64',
  onKeyDown,
}) {
  return (
    <div className="relative">
      <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
      </svg>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        className={`input-field pl-9 pr-8 ${className}`}
      />
      {!!value && (
        <button
          type="button"
          onClick={() => onChange('')}
          className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
          aria-label="Xóa tìm kiếm"
        >
          <X size={14} />
        </button>
      )}
    </div>
  )
}

// ===== FORM FIELD =====
export function FormField({ label, error, required, children }) {
  return (
    <div>
      {label && (
        <label className="form-label">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      {children}
      {error && <p className="form-error">{error}</p>}
    </div>
  )
}

// ===== SEARCHABLE SELECT =====
const normalizeOptionText = (value) => {
  if (value === null || value === undefined) return ''
  return String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

export function SearchableSelect({
  value,
  onChange,
  options = [],
  placeholder = 'Tìm kiếm...',
  emptyText = 'Không có dữ liệu phù hợp',
  getOptionValue = (option) => option?.id,
  getOptionLabel = (option) => option?.name || '',
  getOptionMeta,
  getSearchFields,
  renderOption,
  className = '',
  listClassName = 'max-h-52',
}) {
  const [query, setQuery] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const selectedOption = options.find((option) => String(getOptionValue(option)) === String(value || ''))

  const filteredOptions = useMemo(() => {
    const keyword = normalizeOptionText(query)
    if (!keyword) return options
    return options.filter((option) => {
      const fields = getSearchFields
        ? getSearchFields(option)
        : [getOptionLabel(option), getOptionMeta?.(option)]
      return normalizeOptionText(fields.filter(Boolean).join(' ')).includes(keyword)
    })
  }, [getOptionLabel, getOptionMeta, getSearchFields, options, query])

  return (
    <div className={className}>
      <div className="relative">
        <svg className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <input
          value={query}
          onFocus={() => setIsOpen(true)}
          onBlur={() => setTimeout(() => setIsOpen(false), 120)}
          onChange={(e) => {
            setQuery(e.target.value)
            setIsOpen(true)
          }}
          placeholder={selectedOption ? getOptionLabel(selectedOption) : placeholder}
          className="input-field pl-9"
        />
        {!!value && (
          <button
            type="button"
            onClick={() => {
              onChange('')
              setQuery('')
              setIsOpen(false)
            }}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            aria-label="Xóa lựa chọn"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {selectedOption && !query && (
        <div className="mt-2 rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-sm">
          <div className="font-semibold text-blue-700">{getOptionLabel(selectedOption)}</div>
          {getOptionMeta && <div className="mt-0.5 text-xs text-blue-600">{getOptionMeta(selectedOption)}</div>}
        </div>
      )}

      {isOpen && (
        <div className={`mt-2 overflow-y-auto rounded-lg border border-gray-200 bg-white ${listClassName}`}>
          {filteredOptions.length === 0 ? (
            <div className="p-3 text-sm text-gray-500">{emptyText}</div>
          ) : filteredOptions.map((option) => {
            const optionValue = getOptionValue(option)
            const isSelected = String(optionValue) === String(value || '')
            return (
              <button
                key={optionValue}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onChange(optionValue, option)
                  setQuery('')
                  setIsOpen(false)
                }}
                className={`w-full border-b border-gray-100 px-3 py-2 text-left last:border-0 hover:bg-blue-50 ${isSelected ? 'bg-blue-50' : ''}`}
              >
                {renderOption ? renderOption(option, isSelected) : (
                  <>
                    <div className="font-semibold text-gray-900">{getOptionLabel(option)}</div>
                    {getOptionMeta && <div className="mt-1 text-xs text-gray-500">{getOptionMeta(option)}</div>}
                  </>
                )}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
