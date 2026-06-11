const API_BASE = process.env.API_BASE || 'http://localhost:8080/api'
const DEFAULT_PASSWORD = process.env.SMOKE_PASSWORD || 'Admin@123'

const today = new Date().toISOString().slice(0, 10)
const uniqueSuffix = `${Date.now()}`.slice(-6)

async function parseResponse(res) {
  const text = await res.text()
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

async function request(path, { method = 'GET', token, body } = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })

  return {
    status: res.status,
    body: await parseResponse(res),
  }
}

function assert(condition, message, detail) {
  if (!condition) {
    throw new Error(detail ? `${message}\n${detail}` : message)
  }
}

async function login(username) {
  const response = await request('/auth/login', {
    method: 'POST',
    body: { username, password: DEFAULT_PASSWORD },
  })

  assert(response.status === 200, `Login failed for ${username}`, JSON.stringify(response.body))
  return response.body.data.token
}

async function expectStatus(label, path, expectedStatus, options = {}) {
  const response = await request(path, options)
  assert(
    response.status === expectedStatus,
    `${label} expected ${expectedStatus} but got ${response.status}`,
    JSON.stringify(response.body)
  )
}

async function main() {
  console.log(`Smoke test started against ${API_BASE}`)

  await expectStatus('Anonymous change password must be blocked', '/auth/change-password', 403, {
    method: 'PUT',
    body: { currentPassword: DEFAULT_PASSWORD, newPassword: 'Admin@1234' },
  })

  const tokens = {
    admin: await login('admin'),
    manager: await login('manager'),
    receptionist: await login('receptionist'),
    cashier: await login('cashier'),
  }

  console.log('Verified login for admin, manager, receptionist, cashier')

  await expectStatus('Admin can view configs', '/admin/configs', 200, { token: tokens.admin })
  await expectStatus('Manager cannot view configs', '/admin/configs', 403, { token: tokens.manager })
  await expectStatus('Receptionist cannot access payments module', '/payments', 403, { token: tokens.receptionist })
  await expectStatus('Cashier cannot access receptions module', '/receptions', 403, { token: tokens.cashier })
  await expectStatus('Receptionist cannot access detailed revenue reports', `/reports/monthly-revenue?year=${new Date().getFullYear()}&month=${new Date().getMonth() + 1}`, 403, { token: tokens.receptionist })
  await expectStatus('Cashier can access payments module', '/payments', 200, { token: tokens.cashier })
  await expectStatus('Dashboard remains available for receptionist', '/reports/dashboard', 200, { token: tokens.receptionist })

  const brands = await request('/car-brands', { token: tokens.admin })
  assert(brands.status === 200 && Array.isArray(brands.body.data) && brands.body.data.length > 0, 'Failed to load car brands', JSON.stringify(brands.body))

  const parts = await request('/spare-parts', { token: tokens.admin })
  const laborTypes = await request('/spare-parts/labor-types', { token: tokens.admin })
  assert(parts.status === 200 && Array.isArray(parts.body.data) && parts.body.data.length > 0, 'Failed to load spare parts', JSON.stringify(parts.body))
  assert(laborTypes.status === 200 && Array.isArray(laborTypes.body.data) && laborTypes.body.data.length > 0, 'Failed to load labor types', JSON.stringify(laborTypes.body))

  const customerPayload = {
    fullName: `Smoke Test ${uniqueSuffix}`,
    phone: `09${uniqueSuffix.padStart(8, '0')}`,
    email: `smoke${uniqueSuffix}@example.com`,
    address: 'Automation Test',
  }
  const customer = await request('/customers', {
    method: 'POST',
    token: tokens.receptionist,
    body: customerPayload,
  })
  assert(customer.status === 201, 'Failed to create customer', JSON.stringify(customer.body))

  const car = await request('/cars', {
    method: 'POST',
    token: tokens.receptionist,
    body: {
      licensePlate: `SMK-${uniqueSuffix}`,
      carBrandId: brands.body.data[0].id,
      carModel: 'Smoke Runner',
      carColor: 'White',
      yearMade: 2024,
      customerId: customer.body.data.id,
      notes: 'Automated smoke test',
    },
  })
  assert(car.status === 201, 'Failed to create car', JSON.stringify(car.body))

  const reception = await request('/receptions', {
    method: 'POST',
    token: tokens.receptionist,
    body: {
      carId: car.body.data.id,
      receptionDate: today,
      symptoms: 'Automated smoke test',
    },
  })
  assert(reception.status === 201, 'Failed to create reception', JSON.stringify(reception.body))

  const repairOrder = await request('/repair-orders', {
    method: 'POST',
    token: tokens.admin,
    body: {
      receptionId: reception.body.data.id,
      repairDate: today,
      discount: 0,
      notes: 'Automated smoke test',
      details: [
        {
          sparePartId: parts.body.data[0].id,
          laborTypeId: laborTypes.body.data[0].id,
          description: 'Automated smoke test item',
          quantity: 1,
          unitPrice: parts.body.data[0].unitPrice,
          laborCost: laborTypes.body.data[0].price,
        },
      ],
    },
  })
  assert(repairOrder.status === 201, 'Failed to create repair order', JSON.stringify(repairOrder.body))

  const completedOrder = await request(`/repair-orders/${repairOrder.body.data.id}/complete`, {
    method: 'PATCH',
    token: tokens.admin,
  })
  assert(completedOrder.status === 200, 'Failed to complete repair order', JSON.stringify(completedOrder.body))

  const payment = await request('/payments', {
    method: 'POST',
    token: tokens.cashier,
    body: {
      repairOrderId: repairOrder.body.data.id,
      customerId: customer.body.data.id,
      paymentDate: today,
      amount: 50000,
      paymentMethod: 'CASH',
      notes: 'Automated smoke test',
    },
  })
  assert(payment.status === 201, 'Failed to create payment', JSON.stringify(payment.body))

  const debtList = await request('/cars/debt-list', { token: tokens.admin })
  assert(debtList.status === 200, 'Failed to load debt list', JSON.stringify(debtList.body))

  console.log('Verified role matrix and core flows: customer -> car -> reception -> repair order -> payment')
  console.log('Smoke test passed')
}

main().catch((error) => {
  console.error(error.message)
  process.exit(1)
})
