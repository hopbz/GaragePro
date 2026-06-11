export const phonePattern = /^[0-9]{10,11}$/
export const licensePlatePattern = /^[A-Za-z0-9.-]{5,20}$/
export const codePattern = /^[A-Za-z0-9_-]+$/

export const required = (label) => `${label} không được để trống`

export const customerRules = {
  fullName: {
    required: required('Họ tên'),
    maxLength: { value: 100, message: 'Họ tên tối đa 100 ký tự' },
  },
  phone: {
    required: required('Số điện thoại'),
    pattern: { value: phonePattern, message: 'Số điện thoại phải có 10-11 chữ số' },
  },
  email: {
    maxLength: { value: 100, message: 'Email tối đa 100 ký tự' },
  },
  address: {
    maxLength: { value: 500, message: 'Địa chỉ tối đa 500 ký tự' },
  },
}

export const carRules = {
  licensePlate: {
    required: required('Biển số'),
    pattern: { value: licensePlatePattern, message: 'Biển số chỉ gồm chữ, số, dấu chấm hoặc gạch ngang' },
    maxLength: { value: 20, message: 'Biển số tối đa 20 ký tự' },
  },
  carBrandId: { required: required('Hiệu xe') },
  customerId: { required: required('Chủ xe') },
  yearMade: {
    min: { value: 1900, message: 'Năm sản xuất không hợp lệ' },
    max: { value: 2100, message: 'Năm sản xuất không hợp lệ' },
  },
}

export const catalogRules = {
  code: {
    required: required('Mã'),
    pattern: { value: codePattern, message: 'Mã chỉ gồm chữ, số, dấu gạch ngang hoặc gạch dưới' },
    maxLength: { value: 50, message: 'Mã tối đa 50 ký tự' },
  },
  name: {
    required: required('Tên'),
    maxLength: { value: 200, message: 'Tên tối đa 200 ký tự' },
  },
  unitPrice: {
    required: required('Đơn giá'),
    min: { value: 0, message: 'Đơn giá không được âm' },
  },
  stockQty: {
    min: { value: 0, message: 'Tồn kho không được âm' },
  },
  price: {
    required: required('Giá tiền công'),
    min: { value: 0, message: 'Giá tiền công không được âm' },
  },
}

export const getApiErrorMessage = (error, fallback = 'Có lỗi xảy ra') => {
  const validationErrors = error.response?.data?.validationErrors
  if (validationErrors && Object.keys(validationErrors).length > 0) {
    return Object.values(validationErrors)[0]
  }
  return error.response?.data?.message || fallback
}

export const fieldError = (errors, name) => errors[name]?.message
