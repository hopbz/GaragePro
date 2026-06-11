package com.garage.management.service;

import com.garage.management.dto.request.RepairOrderRequest;
import com.garage.management.entity.Customer;
import com.garage.management.entity.PaymentReceipt;
import com.garage.management.entity.RepairOrder;
import com.garage.management.entity.User;
import com.garage.management.exception.AppException;
import com.garage.management.repository.CustomerRepository;
import com.garage.management.repository.PaymentReceiptRepository;
import com.garage.management.repository.RepairOrderRepository;
import com.garage.management.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Objects;

@Service
@RequiredArgsConstructor
@Slf4j
public class PaymentService {

    private final PaymentReceiptRepository paymentRepository;
    private final RepairOrderRepository repairOrderRepository;
    private final CustomerRepository customerRepository;
    private final UserRepository userRepository;

    @Transactional
    public PaymentReceipt createPayment(RepairOrderRequest.CreatePayment request, String username) {
        RepairOrder order = repairOrderRepository.findById(request.getRepairOrderId())
                .orElseThrow(() -> AppException.notFound("Phiếu sửa chữa"));

        if (order.getStatus() != RepairOrder.OrderStatus.COMPLETED) {
            throw AppException.badRequest("Chỉ được thu tiền cho phiếu sửa chữa đã hoàn thành");
        }

        Customer customer = customerRepository.findById(request.getCustomerId())
                .orElseThrow(() -> AppException.notFound("Khách hàng"));

        Long orderCustomerId = order.getReception().getCar().getCustomer().getId();
        if (!Objects.equals(orderCustomerId, customer.getId())) {
            throw AppException.badRequest("Khách hàng không khớp với phiếu sửa chữa");
        }

        BigDecimal currentDebt = order.getDebtAmount() != null ? order.getDebtAmount() : BigDecimal.ZERO;
        if (request.getAmount().compareTo(currentDebt) > 0) {
            throw AppException.paymentExceedsDebt(currentDebt.doubleValue());
        }

        if (request.getAmount().compareTo(BigDecimal.ZERO) <= 0) {
            throw AppException.badRequest("Số tiền thanh toán phải lớn hơn 0");
        }

        User user = userRepository.findByUsername(username).orElse(null);
        LocalDate paymentDate = parseDate(request.getPaymentDate(), "Ngày thu");
        String code = generateReceiptCode(paymentDate);
        PaymentReceipt.PaymentMethod paymentMethod = parsePaymentMethod(request.getPaymentMethod());

        PaymentReceipt receipt = PaymentReceipt.builder()
                .receiptCode(code)
                .repairOrder(order)
                .customer(customer)
                .paymentDate(paymentDate)
                .amount(request.getAmount())
                .paymentMethod(paymentMethod)
                .notes(request.getNotes())
                .createdBy(user)
                .createdAt(LocalDateTime.now())
                .build();

        receipt = paymentRepository.save(receipt);

        BigDecimal newPaid = order.getPaidAmount().add(request.getAmount());
        BigDecimal newDebt = order.getFinalAmount().subtract(newPaid);
        order.setPaidAmount(newPaid);
        order.setDebtAmount(newDebt.max(BigDecimal.ZERO));
        repairOrderRepository.save(order);

        recalculateCustomerDebt(customer.getId());

        log.info("Created payment {} for order {} amount {}", code, order.getOrderCode(), request.getAmount());
        return receipt;
    }

    @Transactional
    public void recalculateCustomerDebt(Long customerId) {
        List<RepairOrder> orders = repairOrderRepository.findByCustomerId(customerId);
        BigDecimal totalDebt = orders.stream()
                .filter(o -> o.getStatus() == RepairOrder.OrderStatus.COMPLETED)
                .map(RepairOrder::getDebtAmount)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Customer customer = customerRepository.findById(customerId)
                .orElseThrow(() -> AppException.notFound("Khách hàng"));
        customer.setTotalDebt(totalDebt);
        customerRepository.save(customer);
    }

    @Transactional(readOnly = true)
    public List<PaymentReceipt> getAllPayments() {
        return paymentRepository.findAll();
    }

    @Transactional(readOnly = true)
    public List<PaymentReceipt> searchPayments(String keyword) {
        return paymentRepository.searchPayments(keyword.trim());
    }

    @Transactional(readOnly = true)
    public List<PaymentReceipt> getPaymentsByOrder(Long orderId) {
        return paymentRepository.findByRepairOrderId(orderId);
    }

    @Transactional(readOnly = true)
    public List<PaymentReceipt> getPaymentsByCustomer(Long customerId) {
        return paymentRepository.findByCustomerId(customerId);
    }

    private String generateReceiptCode(LocalDate date) {
        String prefix = "PT" + date.format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        long count = paymentRepository.count() + 1;
        return prefix + String.format("%04d", count);
    }

    private PaymentReceipt.PaymentMethod parsePaymentMethod(String value) {
        if (value == null) {
            return PaymentReceipt.PaymentMethod.CASH;
        }
        try {
            return PaymentReceipt.PaymentMethod.valueOf(value);
        } catch (IllegalArgumentException ex) {
            throw AppException.badRequest("Phương thức thanh toán không hợp lệ");
        }
    }

    private LocalDate parseDate(String value, String fieldName) {
        try {
            return LocalDate.parse(value);
        } catch (DateTimeParseException ex) {
            throw AppException.badRequest(fieldName + " không hợp lệ");
        }
    }
}
