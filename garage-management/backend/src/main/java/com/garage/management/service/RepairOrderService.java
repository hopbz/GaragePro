package com.garage.management.service;

import com.garage.management.dto.request.RepairOrderRequest;
import com.garage.management.entity.CarReception;
import com.garage.management.entity.Customer;
import com.garage.management.entity.LaborType;
import com.garage.management.entity.RepairOrder;
import com.garage.management.entity.RepairOrderDetail;
import com.garage.management.entity.SparePart;
import com.garage.management.entity.User;
import com.garage.management.exception.AppException;
import com.garage.management.repository.CarReceptionRepository;
import com.garage.management.repository.CustomerRepository;
import com.garage.management.repository.LaborTypeRepository;
import com.garage.management.repository.RepairOrderDetailRepository;
import com.garage.management.repository.RepairOrderRepository;
import com.garage.management.repository.SparePartRepository;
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
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class RepairOrderService {

    private final RepairOrderRepository repairOrderRepository;
    private final RepairOrderDetailRepository repairDetailRepository;
    private final CarReceptionRepository receptionRepository;
    private final SparePartRepository sparePartRepository;
    private final LaborTypeRepository laborTypeRepository;
    private final CustomerRepository customerRepository;
    private final UserRepository userRepository;

    @Transactional
    public RepairOrder createRepairOrder(RepairOrderRequest.CreateRepairOrder request, String username) {
        CarReception reception = receptionRepository.findById(request.getReceptionId())
                .orElseThrow(() -> AppException.notFound("Phiếu tiếp nhận"));

        boolean hasNonCancelledOrder = repairOrderRepository.findByReceptionId(reception.getId()).stream()
                .anyMatch(order -> order.getStatus() != RepairOrder.OrderStatus.CANCELLED);
        if (hasNonCancelledOrder) {
            throw AppException.conflict("Phiếu tiếp nhận này đã có phiếu sửa chữa");
        }

        User user = userRepository.findByUsername(username).orElse(null);
        LocalDate repairDate = parseDate(request.getRepairDate(), "Ngày sửa chữa");
        String code = generateOrderCode(repairDate);

        BigDecimal discount = request.getDiscount() != null ? request.getDiscount() : BigDecimal.ZERO;

        RepairOrder order = RepairOrder.builder()
                .orderCode(code)
                .reception(reception)
                .repairDate(repairDate)
                .discount(discount)
                .status(RepairOrder.OrderStatus.DRAFT)
                .notes(request.getNotes())
                .createdBy(user)
                .totalParts(BigDecimal.ZERO)
                .totalLabor(BigDecimal.ZERO)
                .totalAmount(BigDecimal.ZERO)
                .finalAmount(BigDecimal.ZERO)
                .paidAmount(BigDecimal.ZERO)
                .debtAmount(BigDecimal.ZERO)
                .build();

        order = repairOrderRepository.save(order);

        if (request.getDetails() != null && !request.getDetails().isEmpty()) {
            for (RepairOrderRequest.DetailItem item : request.getDetails()) {
                addDetailToOrder(order, item);
            }
            recalculateTotals(order.getId());
        }

        reception.setStatus(CarReception.ReceptionStatus.IN_PROGRESS);
        receptionRepository.save(reception);

        log.info("Created repair order {} for reception {}", code, reception.getReceptionCode());
        return repairOrderRepository.findById(order.getId()).orElse(order);
    }

    @Transactional
    public RepairOrder addDetailItem(Long orderId, RepairOrderRequest.DetailItem item) {
        RepairOrder order = repairOrderRepository.findById(orderId)
                .orElseThrow(() -> AppException.notFound("Phiếu sửa chữa"));

        if (!isEditableOrder(order.getStatus())) {
            throw AppException.badRequest("Không thể chỉnh sửa phiếu đã hoàn thành hoặc hủy");
        }

        addDetailToOrder(order, item);
        recalculateTotals(orderId);
        return repairOrderRepository.findById(orderId).orElse(order);
    }

    @Transactional
    public RepairOrder completeOrder(Long id) {
        RepairOrder order = repairOrderRepository.findById(id)
                .orElseThrow(() -> AppException.notFound("Phiếu sửa chữa"));

        if (order.getStatus() == RepairOrder.OrderStatus.COMPLETED) {
            return order;
        }
        if (order.getStatus() == RepairOrder.OrderStatus.CANCELLED) {
            throw AppException.badRequest("Không thể hoàn thành phiếu đã hủy");
        }

        List<RepairOrderDetail> details = repairDetailRepository.findByRepairOrderId(id);
        if (details.isEmpty()) {
            throw AppException.badRequest("Phiếu sửa chữa cần ít nhất một hạng mục");
        }

        for (RepairOrderDetail detail : details) {
            if (Boolean.TRUE.equals(detail.getInventoryCommitted())) {
                continue;
            }
            detail.setInventoryCommitted(true);
            repairDetailRepository.save(detail);
        }

        order.setStatus(RepairOrder.OrderStatus.COMPLETED);

        CarReception reception = order.getReception();
        reception.setStatus(CarReception.ReceptionStatus.COMPLETED);
        receptionRepository.save(reception);

        updateCustomerDebt(reception.getCar().getCustomer().getId());
        return repairOrderRepository.save(order);
    }

    @Transactional
    public RepairOrder cancelOrder(Long id) {
        RepairOrder order = repairOrderRepository.findById(id)
                .orElseThrow(() -> AppException.notFound("Phiếu sửa chữa"));

        if (order.getStatus() == RepairOrder.OrderStatus.CANCELLED) {
            return order;
        }
        if (order.getStatus() == RepairOrder.OrderStatus.COMPLETED) {
            throw AppException.badRequest("Không thể hủy phiếu đã hoàn thành");
        }

        List<RepairOrderDetail> details = repairDetailRepository.findByRepairOrderId(order.getId());
        for (RepairOrderDetail detail : details) {
            releaseStockReservation(detail);
        }

        order.setStatus(RepairOrder.OrderStatus.CANCELLED);
        RepairOrder saved = repairOrderRepository.save(order);

        CarReception reception = saved.getReception();
        if (reception.getStatus() == CarReception.ReceptionStatus.IN_PROGRESS) {
            reception.setStatus(CarReception.ReceptionStatus.WAITING);
            receptionRepository.save(reception);
        }

        updateCustomerDebt(reception.getCar().getCustomer().getId());
        return saved;
    }

    @Transactional
    public void recalculateTotals(Long orderId) {
        RepairOrder order = repairOrderRepository.findById(orderId)
                .orElseThrow(() -> AppException.notFound("Phiếu sửa chữa"));

        List<RepairOrderDetail> details = repairDetailRepository.findByRepairOrderId(orderId);

        BigDecimal totalParts = BigDecimal.ZERO;
        BigDecimal totalLabor = BigDecimal.ZERO;

        for (RepairOrderDetail d : details) {
            totalParts = totalParts.add(d.getUnitPrice().multiply(BigDecimal.valueOf(d.getQuantity())));
            totalLabor = totalLabor.add(d.getLaborCost());
        }

        BigDecimal totalAmount = totalParts.add(totalLabor);
        BigDecimal discount = order.getDiscount() != null ? order.getDiscount() : BigDecimal.ZERO;
        if (discount.compareTo(totalAmount) > 0) {
            throw AppException.badRequest("Giảm giá không được lớn hơn tổng tiền phiếu sửa chữa");
        }
        BigDecimal finalAmount = totalAmount.subtract(discount);
        BigDecimal debtAmount = finalAmount.subtract(order.getPaidAmount());

        order.setTotalParts(totalParts);
        order.setTotalLabor(totalLabor);
        order.setTotalAmount(totalAmount);
        order.setFinalAmount(finalAmount);
        order.setDebtAmount(debtAmount.max(BigDecimal.ZERO));

        repairOrderRepository.save(order);
    }

    @Transactional
    public void updateCustomerDebt(Long customerId) {
        List<RepairOrder> orders = repairOrderRepository.findByCustomerId(customerId);
        BigDecimal totalDebt = orders.stream()
                .filter(o -> o.getStatus() == RepairOrder.OrderStatus.COMPLETED)
                .map(RepairOrder::getDebtAmount)
                .filter(d -> d != null && d.compareTo(BigDecimal.ZERO) > 0)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Customer customer = customerRepository.findById(customerId)
                .orElseThrow(() -> AppException.notFound("Khách hàng"));
        customer.setTotalDebt(totalDebt);
        customerRepository.save(customer);
    }

    @Transactional(readOnly = true)
    public List<RepairOrder> getAllOrders() {
        return repairOrderRepository.findAll();
    }

    @Transactional(readOnly = true)
    public List<RepairOrder> searchOrders(String keyword) {
        return repairOrderRepository.searchOrders(keyword.trim());
    }

    @Transactional(readOnly = true)
    public RepairOrder getOrderById(Long id) {
        return repairOrderRepository.findById(id)
                .orElseThrow(() -> AppException.notFound("Phiếu sửa chữa"));
    }

    @Transactional(readOnly = true)
    public List<RepairOrderDetail> getOrderDetails(Long orderId) {
        return repairDetailRepository.findByRepairOrderId(orderId);
    }

    @Transactional
    public void deleteDetail(Long detailId) {
        RepairOrderDetail detail = repairDetailRepository.findById(detailId)
                .orElseThrow(() -> AppException.notFound("Chi tiết phiếu"));
        RepairOrder order = detail.getRepairOrder();
        if (!isEditableOrder(order.getStatus())) {
            throw AppException.badRequest("Không thể xóa chi tiết của phiếu đã hoàn thành hoặc hủy");
        }

        releaseStockReservation(detail);

        Long orderId = order.getId();
        repairDetailRepository.deleteById(detailId);
        recalculateTotals(orderId);
    }

    private void addDetailToOrder(RepairOrder order, RepairOrderRequest.DetailItem item) {
        SparePart sparePart = null;
        LaborType laborType = null;
        BigDecimal unitPrice = item.getUnitPrice() != null ? item.getUnitPrice() : BigDecimal.ZERO;
        BigDecimal laborCost = item.getLaborCost() != null ? item.getLaborCost() : BigDecimal.ZERO;
        int quantity = item.getQuantity() != null ? item.getQuantity() : 1;
        int reservedQty = 0;

        if (item.getSparePartId() != null) {
            sparePart = sparePartRepository.findById(item.getSparePartId())
                    .orElseThrow(() -> AppException.notFound("Vật tư phụ tùng"));
            if (unitPrice.compareTo(BigDecimal.ZERO) == 0) {
                unitPrice = sparePart.getUnitPrice();
            }

            Integer currentStock = sparePart.getStockQty() != null ? sparePart.getStockQty() : 0;
            if (currentStock < quantity) {
                throw AppException.badRequest("Vật tư " + sparePart.getName() + " không đủ tồn kho");
            }
            sparePart.setStockQty(currentStock - quantity);
            sparePartRepository.save(sparePart);
            reservedQty = quantity;
        }

        if (item.getLaborTypeId() != null) {
            laborType = laborTypeRepository.findById(item.getLaborTypeId())
                    .orElseThrow(() -> AppException.notFound("Loại tiền công"));
            if (laborCost.compareTo(BigDecimal.ZERO) == 0) {
                laborCost = laborType.getPrice();
            }
        }

        if (item.getSparePartId() == null && item.getLaborTypeId() == null
                && unitPrice.compareTo(BigDecimal.ZERO) == 0
                && laborCost.compareTo(BigDecimal.ZERO) == 0) {
            throw AppException.badRequest("Mỗi hạng mục cần có vật tư, tiền công hoặc số tiền phát sinh");
        }

        String description = item.getDescription() != null ? item.getDescription().trim() : "";
        if (description.isBlank()) {
            List<String> autoParts = new ArrayList<>();
            if (sparePart != null) autoParts.add(sparePart.getName());
            if (laborType != null) autoParts.add(laborType.getName());
            description = autoParts.isEmpty() ? "Hạng mục sửa chữa" : String.join(" - ", autoParts);
        }

        BigDecimal totalAmount = unitPrice.multiply(BigDecimal.valueOf(quantity)).add(laborCost);

        RepairOrderDetail detail = RepairOrderDetail.builder()
                .repairOrder(order)
                .sparePart(sparePart)
                .laborType(laborType)
                .description(description)
                .quantity(quantity)
                .unitPrice(unitPrice)
                .laborCost(laborCost)
                .totalAmount(totalAmount)
                .reservedQty(reservedQty)
                .inventoryCommitted(false)
                .createdAt(LocalDateTime.now())
                .build();

        repairDetailRepository.save(detail);
    }

    private void releaseStockReservation(RepairOrderDetail detail) {
        if (detail.getSparePart() == null) {
            return;
        }
        int reservedQty = detail.getReservedQty() != null ? detail.getReservedQty() : 0;
        if (reservedQty <= 0 || Boolean.TRUE.equals(detail.getInventoryCommitted())) {
            return;
        }

        SparePart sparePart = sparePartRepository.findById(detail.getSparePart().getId())
                .orElseThrow(() -> AppException.notFound("Vật tư phụ tùng"));
        int currentStock = sparePart.getStockQty() != null ? sparePart.getStockQty() : 0;
        sparePart.setStockQty(currentStock + reservedQty);
        sparePartRepository.save(sparePart);

        detail.setReservedQty(0);
        repairDetailRepository.save(detail);
    }

    private boolean isEditableOrder(RepairOrder.OrderStatus status) {
        return status == RepairOrder.OrderStatus.DRAFT || status == RepairOrder.OrderStatus.CONFIRMED;
    }

    private String generateOrderCode(LocalDate date) {
        String prefix = "SC" + date.format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        long count = repairOrderRepository.count() + 1;
        return prefix + String.format("%04d", count);
    }

    private LocalDate parseDate(String value, String fieldName) {
        try {
            return LocalDate.parse(value);
        } catch (DateTimeParseException ex) {
            throw AppException.badRequest(fieldName + " không hợp lệ");
        }
    }
}
