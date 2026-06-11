package com.garage.management.service;

import com.garage.management.dto.request.CarReceptionRequest;
import com.garage.management.entity.Car;
import com.garage.management.entity.CarBrand;
import com.garage.management.entity.CarReception;
import com.garage.management.entity.Customer;
import com.garage.management.entity.RepairOrder;
import com.garage.management.entity.User;
import com.garage.management.exception.AppException;
import com.garage.management.repository.CarBrandRepository;
import com.garage.management.repository.CarReceptionRepository;
import com.garage.management.repository.CarRepository;
import com.garage.management.repository.CustomerRepository;
import com.garage.management.repository.RepairOrderRepository;
import com.garage.management.repository.SystemConfigRepository;
import com.garage.management.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

@Service
@RequiredArgsConstructor
@Slf4j
public class CarReceptionService {

    private final CarReceptionRepository receptionRepository;
    private final CarRepository carRepository;
    private final CustomerRepository customerRepository;
    private final CarBrandRepository brandRepository;
    private final SystemConfigRepository configRepository;
    private final UserRepository userRepository;
    private final RepairOrderRepository repairOrderRepository;

    // ===== CUSTOMER =====
    @Transactional
    public Customer createCustomer(CarReceptionRequest.CreateCustomer request) {
        if (customerRepository.existsByPhone(request.getPhone())) {
            throw AppException.conflict("Số điện thoại " + request.getPhone() + " đã được đăng ký");
        }
        Customer customer = Customer.builder()
                .fullName(request.getFullName())
                .phone(request.getPhone())
                .email(request.getEmail())
                .address(request.getAddress())
                .totalDebt(BigDecimal.ZERO)
                .build();
        return customerRepository.save(customer);
    }

    @Transactional(readOnly = true)
    public List<Customer> getAllCustomers() {
        return customerRepository.findAll();
    }

    @Transactional(readOnly = true)
    public Customer getCustomerById(Long id) {
        return customerRepository.findById(id)
                .orElseThrow(() -> AppException.notFound("Khách hàng"));
    }

    @Transactional(readOnly = true)
    public List<Customer> searchCustomers(String keyword) {
        return customerRepository.searchCustomers(keyword);
    }

    @Transactional
    public Customer updateCustomer(Long id, CarReceptionRequest.CreateCustomer request) {
        Customer customer = getCustomerById(id);
        List<Customer> samePhone = customerRepository.findByPhone(request.getPhone());
        boolean phoneBelongsToOtherCustomer = samePhone.stream()
                .anyMatch(existing -> !Objects.equals(existing.getId(), id));
        if (phoneBelongsToOtherCustomer) {
            throw AppException.conflict("Số điện thoại " + request.getPhone() + " đã được đăng ký");
        }
        customer.setFullName(request.getFullName());
        customer.setPhone(request.getPhone());
        customer.setEmail(request.getEmail());
        customer.setAddress(request.getAddress());
        return customerRepository.save(customer);
    }

    // ===== CAR =====
    @Transactional
    public Car createCar(CarReceptionRequest.CreateCar request) {
        String licensePlate = request.getLicensePlate().toUpperCase();
        if (carRepository.existsByLicensePlate(licensePlate)) {
            throw AppException.conflict("Biển số xe " + request.getLicensePlate() + " đã tồn tại");
        }
        Customer customer = customerRepository.findById(request.getCustomerId())
                .orElseThrow(() -> AppException.notFound("Khách hàng"));
        CarBrand brand = brandRepository.findById(request.getCarBrandId())
                .orElseThrow(() -> AppException.notFound("Hiệu xe"));

        Car car = Car.builder()
                .licensePlate(licensePlate)
                .carBrand(brand)
                .carModel(request.getCarModel())
                .carColor(request.getCarColor())
                .yearMade(request.getYearMade())
                .customer(customer)
                .notes(request.getNotes())
                .isActive(true)
                .build();
        return carRepository.save(car);
    }

    @Transactional(readOnly = true)
    public List<Car> getAllCars() {
        return carRepository.findByIsActiveTrue();
    }

    @Transactional(readOnly = true)
    public Car getCarById(Long id) {
        return carRepository.findById(id)
                .orElseThrow(() -> AppException.notFound("Xe"));
    }

    @Transactional(readOnly = true)
    public List<Car> searchCars(String keyword) {
        return carRepository.searchCars(keyword);
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getCarDebtList() {
        List<Car> carsWithDebt = carRepository.findCarsWithDebt();
        List<Map<String, Object>> result = new ArrayList<>();
        for (Car car : carsWithDebt) {
            Map<String, Object> item = new HashMap<>();
            item.put("carId", car.getId());
            item.put("licensePlate", car.getLicensePlate());
            item.put("carBrand", car.getCarBrand().getName());
            item.put("ownerName", car.getCustomer().getFullName());
            item.put("ownerPhone", car.getCustomer().getPhone());
            item.put("debtAmount", car.getCustomer().getTotalDebt());
            result.add(item);
        }
        return result;
    }

    // ===== RECEPTION (BM1 - QĐ1) =====
    @Transactional
    public CarReception createReception(CarReceptionRequest.CreateReception request, String username) {
        LocalDate receptionDate = parseDate(request.getReceptionDate(), "Ngày tiếp nhận");

        int maxCarsPerDay = getConfigValue("MAX_CARS_PER_DAY", 30);
        long todayCount = receptionRepository.countActiveByDate(receptionDate);
        if (todayCount >= maxCarsPerDay) {
            throw AppException.maxCarsPerDayExceeded(maxCarsPerDay);
        }

        Car car = carRepository.findById(request.getCarId())
                .orElseThrow(() -> AppException.notFound("Xe"));
        if (receptionRepository.existsOpenReceptionByCarId(car.getId())) {
            throw AppException.conflict("Xe " + car.getLicensePlate() + " đang có phiếu tiếp nhận chưa đóng");
        }

        User user = userRepository.findByUsername(username).orElse(null);

        String code = generateReceptionCode(receptionDate);
        CarReception reception = CarReception.builder()
                .receptionCode(code)
                .car(car)
                .receptionDate(receptionDate)
                .symptoms(request.getSymptoms())
                .status(CarReception.ReceptionStatus.WAITING)
                .createdBy(user)
                .build();

        log.info("Created reception {} for car {}", code, car.getLicensePlate());
        return receptionRepository.save(reception);
    }

    @Transactional(readOnly = true)
    public List<CarReception> getAllReceptions() {
        return receptionRepository.findAll();
    }

    @Transactional(readOnly = true)
    public List<CarReception> searchReceptions(String keyword) {
        return receptionRepository.searchReceptions(keyword.trim());
    }

    @Transactional(readOnly = true)
    public List<CarReception> getActiveReceptions() {
        return receptionRepository.findActiveReceptions();
    }

    @Transactional(readOnly = true)
    public CarReception getReceptionById(Long id) {
        return receptionRepository.findById(id)
                .orElseThrow(() -> AppException.notFound("Phiếu tiếp nhận"));
    }

    @Transactional
    public CarReception updateReceptionStatus(Long id, String status) {
        CarReception reception = getReceptionById(id);
        CarReception.ReceptionStatus currentStatus = reception.getStatus();
        CarReception.ReceptionStatus newStatus;
        try {
            newStatus = CarReception.ReceptionStatus.valueOf(status);
        } catch (IllegalArgumentException ex) {
            throw AppException.badRequest("Trạng thái tiếp nhận không hợp lệ");
        }

        validateReceptionStatusTransition(reception, currentStatus, newStatus);
        reception.setStatus(newStatus);
        return receptionRepository.save(reception);
    }

    @Transactional(readOnly = true)
    public List<CarReception> getReceptionsByDate(LocalDate date) {
        return receptionRepository.findByReceptionDateOrderByCreatedAtDesc(date);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getTodayStats() {
        LocalDate today = LocalDate.now();
        int maxCarsPerDay = getConfigValue("MAX_CARS_PER_DAY", 30);
        long todayCount = receptionRepository.countActiveByDate(today);

        Map<String, Object> stats = new HashMap<>();
        stats.put("date", today);
        stats.put("received", todayCount);
        stats.put("maxAllowed", maxCarsPerDay);
        stats.put("remaining", maxCarsPerDay - todayCount);
        return stats;
    }

    private void validateReceptionStatusTransition(
            CarReception reception,
            CarReception.ReceptionStatus currentStatus,
            CarReception.ReceptionStatus newStatus) {
        if (currentStatus == newStatus) {
            return;
        }

        boolean allowedTransition = switch (currentStatus) {
            case WAITING -> newStatus == CarReception.ReceptionStatus.IN_PROGRESS
                    || newStatus == CarReception.ReceptionStatus.CANCELLED;
            case IN_PROGRESS -> newStatus == CarReception.ReceptionStatus.COMPLETED
                    || newStatus == CarReception.ReceptionStatus.CANCELLED;
            case COMPLETED -> newStatus == CarReception.ReceptionStatus.DELIVERED;
            case DELIVERED, CANCELLED -> false;
        };

        if (!allowedTransition) {
            throw AppException.badRequest("Không thể chuyển trạng thái từ " + currentStatus + " sang " + newStatus);
        }

        if (newStatus == CarReception.ReceptionStatus.COMPLETED
                || newStatus == CarReception.ReceptionStatus.DELIVERED) {
            RepairOrder order = repairOrderRepository.findTopByReceptionIdOrderByCreatedAtDesc(reception.getId())
                    .orElseThrow(() -> AppException.badRequest("Phiếu tiếp nhận chưa có phiếu sửa chữa"));

            if (order.getStatus() != RepairOrder.OrderStatus.COMPLETED) {
                throw AppException.badRequest("Phiếu sửa chữa phải hoàn thành trước khi cập nhật trạng thái tiếp nhận");
            }

            if (newStatus == CarReception.ReceptionStatus.DELIVERED
                    && order.getDebtAmount() != null
                    && order.getDebtAmount().compareTo(BigDecimal.ZERO) > 0) {
                throw AppException.badRequest("Không thể giao xe khi phiếu sửa chữa còn công nợ");
            }
        }
    }

    // ===== HELPERS =====
    private String generateReceptionCode(LocalDate date) {
        String prefix = "TN" + date.format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        long count = receptionRepository.countByReceptionDate(date) + 1;
        return prefix + String.format("%03d", count);
    }

    private int getConfigValue(String key, int defaultValue) {
        return configRepository.findByConfigKey(key)
                .map(c -> Integer.parseInt(c.getConfigValue()))
                .orElse(defaultValue);
    }

    private LocalDate parseDate(String value, String fieldName) {
        try {
            return LocalDate.parse(value);
        } catch (DateTimeParseException ex) {
            throw AppException.badRequest(fieldName + " không hợp lệ");
        }
    }
}
