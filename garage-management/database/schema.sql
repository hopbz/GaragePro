-- ============================================================
-- QUẢN LÝ GARA Ô TÔ - DATABASE SCHEMA
-- Database: MySQL 8.0+
-- ============================================================

-- Đảm bảo kết nối dùng utf8mb4 để tránh lỗi encoding tiếng Việt
SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;
SET character_set_client = utf8mb4;
SET character_set_connection = utf8mb4;
SET character_set_results = utf8mb4;

CREATE DATABASE IF NOT EXISTS garage_management
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE garage_management;

-- ============================================================
-- BẢNG CẤU HÌNH HỆ THỐNG (QĐ6)
-- ============================================================
CREATE TABLE system_config (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    config_key  VARCHAR(100) NOT NULL UNIQUE,
    config_value VARCHAR(500) NOT NULL,
    description VARCHAR(255),
    updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    updated_by  VARCHAR(100)
) COMMENT='Cấu hình hệ thống - QĐ6';

INSERT INTO system_config (config_key, config_value, description) VALUES
('MAX_CARS_PER_DAY', '30', 'Số xe sửa chữa tối đa trong ngày - QĐ1'),
('MAX_CAR_BRANDS', '10', 'Số hiệu xe tối đa - QĐ1'),
('MAX_SPARE_PARTS', '200', 'Số loại vật tư phụ tùng tối đa - QĐ2'),
('MAX_LABOR_TYPES', '100', 'Số loại tiền công tối đa - QĐ2');

-- ============================================================
-- BẢNG PHÂN QUYỀN & NGƯỜI DÙNG
-- ============================================================
CREATE TABLE roles (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(50) NOT NULL UNIQUE,
    description VARCHAR(255),
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
) COMMENT='Vai trò người dùng';

INSERT INTO roles (name, description) VALUES
('ADMIN', 'Quản trị viên - toàn quyền'),
('MANAGER', 'Quản lý - xem báo cáo, quản lý dữ liệu'),
('RECEPTIONIST', 'Lễ tân - tiếp nhận xe, lập phiếu'),
('CASHIER', 'Thu ngân - lập phiếu thu tiền');

CREATE TABLE users (
    id           BIGINT AUTO_INCREMENT PRIMARY KEY,
    username     VARCHAR(50) NOT NULL UNIQUE,
    password     VARCHAR(255) NOT NULL,
    full_name    VARCHAR(100) NOT NULL,
    email        VARCHAR(100) UNIQUE,
    phone        VARCHAR(20),
    role_id      BIGINT NOT NULL,
    is_active    BOOLEAN DEFAULT TRUE,
    last_login   DATETIME,
    created_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at   DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (role_id) REFERENCES roles(id)
) COMMENT='Tài khoản người dùng hệ thống';

-- Password placeholder - DefaultDataInitializer sẽ tự reset thành Admin@123 khi backend khởi động
INSERT INTO users (username, password, full_name, email, role_id, is_active) VALUES
('admin',        'RESET_ON_STARTUP', 'Quản Trị Viên',     'admin@garage.com',    1, 1),
('manager',      'RESET_ON_STARTUP', 'Người Quản Lý',     'manager@garage.com',  2, 1),
('receptionist', 'RESET_ON_STARTUP', 'Nhân Viên Lễ Tân',  'reception@garage.com',3, 1),
('cashier',      'RESET_ON_STARTUP', 'Nhân Viên Thu Ngân', 'cashier@garage.com',  4, 1);

-- ============================================================
-- BẢNG HIỆU XE (QĐ1)
-- ============================================================
CREATE TABLE car_brands (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(100) NOT NULL UNIQUE,
    country     VARCHAR(100),
    is_active   BOOLEAN DEFAULT TRUE,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) COMMENT='Danh mục hiệu xe - QĐ1 tối đa 10 hiệu';

INSERT INTO car_brands (name, country) VALUES
('Toyota', 'Nhật Bản'),
('Honda', 'Nhật Bản'),
('Suzuki', 'Nhật Bản'),
('Ford', 'Mỹ'),
('Hyundai', 'Hàn Quốc'),
('Kia', 'Hàn Quốc'),
('Mazda', 'Nhật Bản'),
('Mitsubishi', 'Nhật Bản'),
('Mercedes-Benz', 'Đức'),
('BMW', 'Đức');

-- ============================================================
-- BẢNG KHÁCH HÀNG & XE
-- ============================================================
CREATE TABLE customers (
    id           BIGINT AUTO_INCREMENT PRIMARY KEY,
    full_name    VARCHAR(100) NOT NULL,
    phone        VARCHAR(20) NOT NULL,
    email        VARCHAR(100),
    address      VARCHAR(500),
    total_debt   DECIMAL(15,2) DEFAULT 0.00 COMMENT 'Tổng tiền nợ hiện tại',
    created_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at   DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) COMMENT='Thông tin khách hàng';

CREATE TABLE cars (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    license_plate   VARCHAR(20) NOT NULL UNIQUE COMMENT 'Biển số xe',
    car_brand_id    BIGINT NOT NULL,
    car_model       VARCHAR(100) COMMENT 'Dòng xe',
    car_color       VARCHAR(50),
    year_made       SMALLINT,
    customer_id     BIGINT NOT NULL,
    notes           TEXT,
    is_active       BOOLEAN DEFAULT TRUE,
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (car_brand_id) REFERENCES car_brands(id),
    FOREIGN KEY (customer_id) REFERENCES customers(id)
) COMMENT='Hồ sơ xe - BM1';

-- ============================================================
-- BẢNG TIẾP NHẬN XE (BM1 - QĐ1)
-- ============================================================
CREATE TABLE car_receptions (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    reception_code  VARCHAR(20) NOT NULL UNIQUE COMMENT 'Mã phiếu tiếp nhận',
    car_id          BIGINT NOT NULL,
    reception_date  DATE NOT NULL COMMENT 'Ngày tiếp nhận',
    symptoms        TEXT COMMENT 'Triệu chứng, mô tả vấn đề',
    status          ENUM('WAITING','IN_PROGRESS','COMPLETED','DELIVERED','CANCELLED') DEFAULT 'WAITING',
    created_by      BIGINT,
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (car_id) REFERENCES cars(id),
    FOREIGN KEY (created_by) REFERENCES users(id)
) COMMENT='Phiếu tiếp nhận xe - BM1, QĐ1';

-- Index để kiểm tra số xe trong ngày (QĐ1: tối đa 30 xe/ngày)
CREATE INDEX idx_reception_date ON car_receptions(reception_date);

-- ============================================================
-- BẢNG VẬT TƯ PHỤ TÙNG (QĐ2)
-- ============================================================
CREATE TABLE spare_parts (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    code        VARCHAR(50) NOT NULL UNIQUE COMMENT 'Mã phụ tùng',
    name        VARCHAR(200) NOT NULL,
    unit        VARCHAR(50) COMMENT 'Đơn vị tính',
    unit_price  DECIMAL(15,2) NOT NULL DEFAULT 0 COMMENT 'Đơn giá niêm yết',
    stock_qty   INT DEFAULT 0 COMMENT 'Số lượng tồn kho',
    category    VARCHAR(100) COMMENT 'Phân loại phụ tùng',
    is_active   BOOLEAN DEFAULT TRUE,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) COMMENT='Danh mục vật tư phụ tùng - QĐ2 tối đa 200 loại';

-- ============================================================
-- BẢNG LOẠI TIỀN CÔNG (QĐ2)
-- ============================================================
CREATE TABLE labor_types (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    code        VARCHAR(50) NOT NULL UNIQUE COMMENT 'Mã loại công',
    name        VARCHAR(200) NOT NULL,
    price       DECIMAL(15,2) NOT NULL DEFAULT 0 COMMENT 'Giá tiền công',
    description TEXT,
    is_active   BOOLEAN DEFAULT TRUE,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) COMMENT='Danh mục loại tiền công - QĐ2 tối đa 100 loại';

-- Data mẫu
INSERT INTO spare_parts (code, name, unit, unit_price, stock_qty, category) VALUES
('PT001', 'Nhớt động cơ 5W-30', 'Lít', 120000, 100, 'Dầu nhớt'),
('PT002', 'Lọc nhớt', 'Cái', 85000, 50, 'Lọc'),
('PT003', 'Lọc gió động cơ', 'Cái', 120000, 40, 'Lọc'),
('PT004', 'Má phanh trước', 'Bộ', 450000, 30, 'Phanh'),
('PT005', 'Má phanh sau', 'Bộ', 380000, 30, 'Phanh'),
('PT006', 'Bình ắc quy 45Ah', 'Cái', 1200000, 15, 'Điện'),
('PT007', 'Bugi', 'Cái', 95000, 80, 'Động cơ'),
('PT008', 'Dây curoa', 'Cái', 280000, 25, 'Động cơ'),
('PT009', 'Lọc nhiên liệu', 'Cái', 95000, 45, 'Lọc'),
('PT010', 'Dầu phanh', 'Chai', 65000, 60, 'Phanh'),
('PT011', 'Nước làm mát', 'Lít', 45000, 80, 'Làm mát'),
('PT012', 'Bơm nước', 'Cái', 850000, 10, 'Làm mát'),
('PT013', 'Vành xe 17 inch', 'Cái', 2500000, 8, 'Lốp xe'),
('PT014', 'Lốp xe 205/55R16', 'Cái', 1800000, 20, 'Lốp xe'),
('PT015', 'Đèn pha LED', 'Cái', 1500000, 12, 'Điện'),
('PT016', 'Cảm biến oxy', 'Cái', 650000, 15, 'Cảm biến'),
('PT017', 'Thanh nối lái', 'Cái', 750000, 10, 'Lái xe'),
('PT018', 'Gioăng máy', 'Bộ', 1200000, 8, 'Động cơ'),
('PT019', 'Bộ dây cu roa cam', 'Bộ', 850000, 15, 'Động cơ'),
('PT020', 'Piston + xéc măng', 'Bộ', 3500000, 5, 'Động cơ');

INSERT INTO labor_types (code, name, price, description) VALUES
('LB001', 'Thay nhớt và lọc nhớt', 80000, 'Thay dầu nhớt động cơ và lọc nhớt'),
('LB002', 'Kiểm tra và điều chỉnh phanh', 150000, 'Kiểm tra, điều chỉnh hệ thống phanh'),
('LB003', 'Thay má phanh', 200000, 'Thay thế má phanh trước/sau'),
('LB004', 'Kiểm tra hệ thống điện', 120000, 'Kiểm tra toàn bộ hệ thống điện'),
('LB005', 'Thay bình ắc quy', 50000, 'Tháo lắp bình ắc quy'),
('LB006', 'Cân chỉnh vô lăng', 250000, 'Cân chỉnh góc đặt bánh xe'),
('LB007', 'Vệ sinh kim phun', 300000, 'Tháo rửa vệ sinh kim phun nhiên liệu'),
('LB008', 'Thay dây curoa', 150000, 'Thay dây curoa cam, dây kéo máy nổ'),
('LB009', 'Kiểm tra và nạp gas điều hòa', 350000, 'Kiểm tra rò rỉ, nạp gas điều hòa'),
('LB010', 'Thay lọc gió cabin', 50000, 'Thay thế lọc gió trong cabin'),
('LB011', 'Bảo dưỡng định kỳ 5.000km', 150000, 'Gói bảo dưỡng cơ bản'),
('LB012', 'Bảo dưỡng định kỳ 10.000km', 250000, 'Gói bảo dưỡng tiêu chuẩn'),
('LB013', 'Bảo dưỡng định kỳ 30.000km', 500000, 'Gói bảo dưỡng toàn diện'),
('LB014', 'Sửa điều hòa', 400000, 'Sửa chữa hệ thống điều hòa không khí'),
('LB015', 'Thay lốp xe (1 bánh)', 100000, 'Tháo lắp và thay lốp mới');

-- ============================================================
-- BẢNG PHIẾU SỬA CHỮA (BM2 - QĐ2)
-- ============================================================
CREATE TABLE repair_orders (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    order_code      VARCHAR(20) NOT NULL UNIQUE COMMENT 'Mã phiếu sửa chữa',
    reception_id    BIGINT NOT NULL,
    repair_date     DATE NOT NULL COMMENT 'Ngày sửa chữa',
    total_parts     DECIMAL(15,2) DEFAULT 0 COMMENT 'Tổng tiền vật tư',
    total_labor     DECIMAL(15,2) DEFAULT 0 COMMENT 'Tổng tiền công',
    total_amount    DECIMAL(15,2) DEFAULT 0 COMMENT 'Tổng thành tiền',
    discount        DECIMAL(15,2) DEFAULT 0 COMMENT 'Giảm giá',
    final_amount    DECIMAL(15,2) DEFAULT 0 COMMENT 'Thành tiền sau giảm giá',
    paid_amount     DECIMAL(15,2) DEFAULT 0 COMMENT 'Đã thanh toán',
    debt_amount     DECIMAL(15,2) DEFAULT 0 COMMENT 'Còn nợ',
    status          ENUM('DRAFT','CONFIRMED','COMPLETED','CANCELLED') DEFAULT 'DRAFT',
    notes           TEXT,
    created_by      BIGINT,
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (reception_id) REFERENCES car_receptions(id),
    FOREIGN KEY (created_by) REFERENCES users(id)
) COMMENT='Phiếu sửa chữa - BM2';

-- Chi tiết phiếu sửa chữa
CREATE TABLE repair_order_details (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    repair_order_id BIGINT NOT NULL,
    spare_part_id   BIGINT COMMENT 'Vật tư sử dụng (có thể null nếu chỉ có tiền công)',
    labor_type_id   BIGINT COMMENT 'Loại tiền công (có thể null nếu chỉ có vật tư)',
    description     VARCHAR(500) NOT NULL COMMENT 'Nội dung sửa chữa',
    quantity        INT DEFAULT 1 COMMENT 'Số lượng vật tư',
    unit_price      DECIMAL(15,2) DEFAULT 0 COMMENT 'Đơn giá vật tư',
    labor_cost      DECIMAL(15,2) DEFAULT 0 COMMENT 'Tiền công',
    total_amount    DECIMAL(15,2) DEFAULT 0 COMMENT 'Thành tiền = (SL * Đơn giá) + Tiền công - QĐ2',
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (repair_order_id) REFERENCES repair_orders(id) ON DELETE CASCADE,
    FOREIGN KEY (spare_part_id) REFERENCES spare_parts(id),
    FOREIGN KEY (labor_type_id) REFERENCES labor_types(id)
) COMMENT='Chi tiết phiếu sửa chữa - BM2, QĐ2';

-- ============================================================
-- BẢNG PHIẾU THU TIỀN (BM4 - QĐ4)
-- ============================================================
CREATE TABLE payment_receipts (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    receipt_code    VARCHAR(20) NOT NULL UNIQUE COMMENT 'Mã phiếu thu',
    repair_order_id BIGINT NOT NULL,
    customer_id     BIGINT NOT NULL,
    payment_date    DATE NOT NULL,
    amount          DECIMAL(15,2) NOT NULL COMMENT 'Số tiền thu - QĐ4: không vượt quá tiền nợ',
    payment_method  ENUM('CASH','TRANSFER','CARD') DEFAULT 'CASH',
    notes           TEXT,
    created_by      BIGINT,
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (repair_order_id) REFERENCES repair_orders(id),
    FOREIGN KEY (customer_id) REFERENCES customers(id),
    FOREIGN KEY (created_by) REFERENCES users(id)
) COMMENT='Phiếu thu tiền - BM4, QĐ4';

-- ============================================================
-- BẢNG QUẢN LÝ TỒN KHO PHỤ TÙNG
-- ============================================================
CREATE TABLE inventory_transactions (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    spare_part_id   BIGINT NOT NULL,
    transaction_type ENUM('IMPORT','EXPORT','ADJUST') NOT NULL,
    quantity        INT NOT NULL,
    balance_before  INT NOT NULL COMMENT 'Tồn trước khi giao dịch',
    balance_after   INT NOT NULL COMMENT 'Tồn sau khi giao dịch',
    reference_id    BIGINT COMMENT 'ID phiếu sửa chữa liên quan',
    notes           TEXT,
    transaction_date DATE NOT NULL,
    created_by      BIGINT,
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (spare_part_id) REFERENCES spare_parts(id),
    FOREIGN KEY (created_by) REFERENCES users(id)
) COMMENT='Lịch sử biến động tồn kho';

-- ============================================================
-- VIEW: DANH SÁCH XE & TIỀN NỢ (BM3)
-- ============================================================
CREATE OR REPLACE VIEW v_car_debt_list AS
SELECT
    c.id AS car_id,
    c.license_plate,
    cb.name AS car_brand,
    cu.full_name AS owner_name,
    cu.phone AS owner_phone,
    cu.address AS owner_address,
    cu.total_debt AS debt_amount,
    COUNT(DISTINCT ro.id) AS total_repairs,
    MAX(ro.repair_date) AS last_repair_date
FROM cars c
JOIN car_brands cb ON c.car_brand_id = cb.id
JOIN customers cu ON c.customer_id = cu.id
LEFT JOIN car_receptions cr ON cr.car_id = c.id
LEFT JOIN repair_orders ro ON ro.reception_id = cr.id AND ro.status = 'COMPLETED'
WHERE c.is_active = TRUE
GROUP BY c.id, c.license_plate, cb.name, cu.full_name, cu.phone, cu.address, cu.total_debt;

-- ============================================================
-- VIEW: BÁO CÁO DOANH SỐ THEO HIỆU XE (BM5.1)
-- ============================================================
CREATE OR REPLACE VIEW v_monthly_revenue_by_brand AS
SELECT
    YEAR(ro.repair_date) AS year,
    MONTH(ro.repair_date) AS month,
    cb.id AS brand_id,
    cb.name AS car_brand,
    COUNT(ro.id) AS total_repairs,
    SUM(ro.final_amount) AS total_revenue
FROM repair_orders ro
JOIN car_receptions cr ON ro.reception_id = cr.id
JOIN cars c ON cr.car_id = c.id
JOIN car_brands cb ON c.car_brand_id = cb.id
WHERE ro.status = 'COMPLETED'
GROUP BY YEAR(ro.repair_date), MONTH(ro.repair_date), cb.id, cb.name;

-- ============================================================
-- TRIGGERS
-- ============================================================

-- Trigger: Cập nhật thành tiền khi insert/update chi tiết phiếu sửa (QĐ2)
DELIMITER //
CREATE TRIGGER tr_repair_detail_total_insert
BEFORE INSERT ON repair_order_details
FOR EACH ROW
BEGIN
    SET NEW.total_amount = (NEW.quantity * NEW.unit_price) + NEW.labor_cost;
END//

CREATE TRIGGER tr_repair_detail_total_update
BEFORE UPDATE ON repair_order_details
FOR EACH ROW
BEGIN
    SET NEW.total_amount = (NEW.quantity * NEW.unit_price) + NEW.labor_cost;
END//

-- Trigger: Cập nhật tổng tiền phiếu sửa chữa
CREATE TRIGGER tr_update_repair_order_totals
AFTER INSERT ON repair_order_details
FOR EACH ROW
BEGIN
    UPDATE repair_orders
    SET
        total_parts = (SELECT COALESCE(SUM(quantity * unit_price), 0) FROM repair_order_details WHERE repair_order_id = NEW.repair_order_id),
        total_labor = (SELECT COALESCE(SUM(labor_cost), 0) FROM repair_order_details WHERE repair_order_id = NEW.repair_order_id),
        total_amount = (SELECT COALESCE(SUM(total_amount), 0) FROM repair_order_details WHERE repair_order_id = NEW.repair_order_id),
        final_amount = (SELECT COALESCE(SUM(total_amount), 0) FROM repair_order_details WHERE repair_order_id = NEW.repair_order_id) - discount,
        debt_amount = final_amount - paid_amount
    WHERE id = NEW.repair_order_id;
END//

-- Trigger: Cập nhật tiền nợ khách hàng khi thanh toán (QĐ4)
CREATE TRIGGER tr_update_customer_debt_on_payment
AFTER INSERT ON payment_receipts
FOR EACH ROW
BEGIN
    -- Cap nhat tong no khach hang sau khi da ghi nhan phieu thu
    UPDATE customers
    SET total_debt = (
        SELECT COALESCE(SUM(debt_amount), 0)
        FROM repair_orders ro
        JOIN car_receptions cr ON ro.reception_id = cr.id
        JOIN cars c ON cr.car_id = c.id
        WHERE c.customer_id = NEW.customer_id
        AND ro.status = 'COMPLETED'
    )
    WHERE id = NEW.customer_id;
END//

DELIMITER ;

-- ============================================================
-- INDEXES TỐI ƯU HIỆU NĂNG
-- ============================================================
CREATE INDEX idx_cars_license_plate ON cars(license_plate);
CREATE INDEX idx_cars_customer ON cars(customer_id);
CREATE INDEX idx_reception_car ON car_receptions(car_id);
CREATE INDEX idx_reception_status ON car_receptions(status);
CREATE INDEX idx_repair_reception ON repair_orders(reception_id);
CREATE INDEX idx_repair_date ON repair_orders(repair_date);
CREATE INDEX idx_repair_status ON repair_orders(status);
CREATE INDEX idx_payment_repair ON payment_receipts(repair_order_id);
CREATE INDEX idx_payment_customer ON payment_receipts(customer_id);
CREATE INDEX idx_inventory_part ON inventory_transactions(spare_part_id);
CREATE INDEX idx_inventory_date ON inventory_transactions(transaction_date);

