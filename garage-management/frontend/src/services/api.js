import axios from 'axios'
import toast from 'react-hot-toast'

const API_BASE = '/api'

const createQueryString = (params = {}) => {
  const query = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null) return
    const normalized = String(value).trim()
    if (!normalized) return
    query.set(key, normalized)
  })
  const qs = query.toString()
  return qs ? `?${qs}` : ''
}

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
})

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
  },
  (error) => Promise.reject(error)
)

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const msg = error.response?.data?.message || 'Lỗi kết nối server'
    const toastId = status ? `api-error-${status}` : 'api-error-network'

    if (status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login'
      }
    } else if (status !== 400) {
      toast.error(msg, { id: toastId })
    }

    return Promise.reject(error)
  }
)

export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
  changePassword: (data) => api.put('/auth/change-password', data),
}

export const reportAPI = {
  dashboard: () => api.get('/reports/dashboard'),
  monthlyRevenue: (year, month) => api.get(`/reports/monthly-revenue?year=${year}&month=${month}`),
  monthlyInventory: (year, month) => api.get(`/reports/monthly-inventory?year=${year}&month=${month}`),
}

export const customerAPI = {
  getAll: (keyword) => api.get('/customers' + createQueryString({ keyword })),
  getById: (id) => api.get(`/customers/${id}`),
  create: (data) => api.post('/customers', data),
  update: (id, data) => api.put(`/customers/${id}`, data),
  getDebtors: () => api.get('/customers/debtors'),
}

export const carAPI = {
  getAll: (keyword) => api.get('/cars' + createQueryString({ keyword })),
  getById: (id) => api.get(`/cars/${id}`),
  create: (data) => api.post('/cars', data),
  getDebtList: () => api.get('/cars/debt-list'),
}

export const carBrandAPI = {
  getAll: () => api.get('/car-brands'),
  create: (data) => api.post('/car-brands', data),
  update: (id, data) => api.put(`/car-brands/${id}`, data),
  delete: (id) => api.delete(`/car-brands/${id}`),
}

export const receptionAPI = {
  getAll: ({ date, keyword } = {}) => api.get('/receptions' + createQueryString({ date, keyword })),
  getActive: () => api.get('/receptions/active'),
  getById: (id) => api.get(`/receptions/${id}`),
  create: (data) => api.post('/receptions', data),
  updateStatus: (id, status) => api.patch(`/receptions/${id}/status?status=${status}`),
  getTodayStats: () => api.get('/receptions/today-stats'),
}

export const repairAPI = {
  getAll: (keyword) => api.get('/repair-orders' + createQueryString({ keyword })),
  getById: (id) => api.get(`/repair-orders/${id}`),
  getDetails: (id) => api.get(`/repair-orders/${id}/details`),
  create: (data) => api.post('/repair-orders', data),
  addDetail: (id, data) => api.post(`/repair-orders/${id}/details`, data),
  deleteDetail: (detailId) => api.delete(`/repair-orders/details/${detailId}`),
  complete: (id) => api.patch(`/repair-orders/${id}/complete`),
  cancel: (id) => api.patch(`/repair-orders/${id}/cancel`),
}

export const paymentAPI = {
  getAll: (keyword) => api.get('/payments' + createQueryString({ keyword })),
  getByOrder: (orderId) => api.get(`/payments/order/${orderId}`),
  getByCustomer: (customerId) => api.get(`/payments/customer/${customerId}`),
  create: (data) => api.post('/payments', data),
}

export const sparePartAPI = {
  getAll: (keyword) => api.get('/spare-parts' + createQueryString({ keyword })),
  getById: (id) => api.get(`/spare-parts/${id}`),
  create: (data) => api.post('/spare-parts', data),
  update: (id, data) => api.put(`/spare-parts/${id}`, data),
  delete: (id) => api.delete(`/spare-parts/${id}`),
  getLowStock: (threshold = 5) => api.get(`/spare-parts/low-stock?threshold=${threshold}`),
  getCategories: () => api.get('/spare-parts/categories'),
  getLaborTypes: () => api.get('/spare-parts/labor-types'),
  createLaborType: (data) => api.post('/spare-parts/labor-types', data),
  updateLaborType: (id, data) => api.put(`/spare-parts/labor-types/${id}`, data),
}

export const configAPI = {
  getAll: () => api.get('/admin/configs'),
  update: (key, value) => api.put(`/admin/configs/${key}`, { value }),
  updateBatch: (data) => api.put('/admin/configs/batch', data),
}

export default api
