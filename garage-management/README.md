# 🚗 GaraPro - Hệ thống Quản lý Gara Ô Tô

Hệ thống quản lý gara ô tô đầy đủ tính năng, xây dựng với Spring Boot + React + MySQL.

## 📋 Yêu cầu hệ thống

- **Java 17+** (cho backend)
- **Node.js 20+** (cho frontend)
- **MySQL 8.0+** (database)
- **Maven 3.9+** (build backend)
- **Docker & Docker Compose** (tùy chọn - chạy toàn bộ)

---

## 🚀 CÁCH CHẠY NHANH (Docker Compose)

```bash
cd garage-management
docker-compose up -d
```

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8080/api
- **Swagger UI**: http://localhost:8080/api/swagger-ui.html

---

## 🔧 CHẠY THỦ CÔNG

### 1. Chuẩn bị Database

```bash
# Tạo DB và chạy schema
mysql -u root -p < database/schema.sql
```

### 2. Khởi chạy Backend

```bash
cd backend

# Cập nhật database credentials trong src/main/resources/application.yml
# spring.datasource.username: your_user
# spring.datasource.password: your_password

# Build và chạy
mvn spring-boot:run

# Hoặc build JAR
mvn package -DskipTests
java -jar target/garage-management-1.0.0.jar
```

Backend chạy tại: **http://localhost:8080/api**

### 3. Khởi chạy Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend chạy tại: **http://localhost:3000**

---

## 👤 Tài khoản mặc định

| Tài khoản | Mật khẩu | Vai trò |
|-----------|----------|---------|
| admin | Admin@123 | Quản trị viên (toàn quyền) |
| manager | Admin@123 | Quản lý (báo cáo, danh mục) |
| receptionist | Admin@123 | Lễ tân (tiếp nhận xe) |
| cashier | Admin@123 | Thu ngân (thu tiền) |

---

## 📁 Cấu trúc dự án

```
garage-management/
├── database/
│   └── schema.sql          # SQL schema đầy đủ
├── backend/                # Spring Boot 3.2 + Java 17
│   ├── src/main/java/com/garage/management/
│   │   ├── config/         # Security, CORS configuration
│   │   ├── controller/     # REST API controllers
│   │   ├── dto/            # Request/Response DTOs
│   │   ├── entity/         # JPA Entities
│   │   ├── exception/      # Global exception handling
│   │   ├── repository/     # Spring Data JPA repositories
│   │   ├── security/       # JWT authentication
│   │   └── service/        # Business logic
│   └── src/main/resources/
│       └── application.yml
├── frontend/               # React 18 + Vite + TailwindCSS
│   └── src/
│       ├── components/     # Reusable components
│       ├── context/        # Auth context
│       ├── pages/          # Page components
│       └── services/       # API service layer
└── docker-compose.yml
```

---

## 📌 API Endpoints chính

| Method | Endpoint | Mô tả |
|--------|----------|-------|
| POST | /api/auth/login | Đăng nhập |
| GET | /api/receptions | Danh sách tiếp nhận |
| POST | /api/receptions | Tiếp nhận xe mới (BM1-QĐ1) |
| GET | /api/repair-orders | Danh sách phiếu sửa chữa |
| POST | /api/repair-orders | Tạo phiếu sửa chữa (BM2-QĐ2) |
| GET | /api/cars/debt-list | Danh sách xe nợ tiền (BM3) |
| POST | /api/payments | Lập phiếu thu tiền (BM4-QĐ4) |
| GET | /api/reports/monthly-revenue | Báo cáo doanh số (BM5.1) |
| GET | /api/reports/monthly-inventory | Báo cáo tồn kho (BM5.2) |
| PUT | /api/admin/configs/{key} | Thay đổi cấu hình (QĐ6) |

**Swagger UI**: http://localhost:8080/api/swagger-ui.html

---

## 📊 Tính năng đã xây dựng

### Nghiệp vụ chính
- ✅ **BM1 + QĐ1**: Tiếp nhận xe sửa chữa (kiểm tra giới hạn xe/ngày)
- ✅ **BM2 + QĐ2**: Lập phiếu sửa chữa với vật tư & tiền công
- ✅ **BM3**: Tra cứu danh sách xe và tiền nợ
- ✅ **BM4 + QĐ4**: Lập phiếu thu tiền (kiểm tra không vượt quá nợ)
- ✅ **BM5.1**: Báo cáo doanh số theo hiệu xe
- ✅ **BM5.2**: Báo cáo tồn kho vật tư
- ✅ **QĐ6**: Thay đổi quy định hệ thống

### Tính năng kỹ thuật
- ✅ JWT Authentication & Role-based Authorization
- ✅ RESTful API với Swagger documentation
- ✅ Database triggers tự động tính toán
- ✅ Responsive UI (Desktop + Mobile)
- ✅ Real-time validation
- ✅ Docker containerization
