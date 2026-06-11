package com.garage.management.service;

import com.garage.management.entity.Car;
import com.garage.management.entity.CarReception;
import com.garage.management.entity.Customer;
import com.garage.management.entity.RepairOrder;
import com.garage.management.entity.RepairOrderDetail;
import com.garage.management.entity.SparePart;
import com.garage.management.exception.AppException;
import com.garage.management.repository.CarReceptionRepository;
import com.garage.management.repository.CustomerRepository;
import com.garage.management.repository.LaborTypeRepository;
import com.garage.management.repository.RepairOrderDetailRepository;
import com.garage.management.repository.RepairOrderRepository;
import com.garage.management.repository.SparePartRepository;
import com.garage.management.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RepairOrderServiceTest {

    @Mock private RepairOrderRepository repairOrderRepository;
    @Mock private RepairOrderDetailRepository repairDetailRepository;
    @Mock private CarReceptionRepository receptionRepository;
    @Mock private SparePartRepository sparePartRepository;
    @Mock private LaborTypeRepository laborTypeRepository;
    @Mock private CustomerRepository customerRepository;
    @Mock private UserRepository userRepository;

    @InjectMocks
    private RepairOrderService service;

    @Test
    void cancelOrder_shouldReleaseReservedStock() {
        Customer customer = new Customer();
        customer.setId(5L);
        customer.setTotalDebt(BigDecimal.ZERO);

        Car car = new Car();
        car.setCustomer(customer);

        CarReception reception = new CarReception();
        reception.setStatus(CarReception.ReceptionStatus.IN_PROGRESS);
        reception.setCar(car);

        RepairOrder order = new RepairOrder();
        order.setId(9L);
        order.setStatus(RepairOrder.OrderStatus.DRAFT);
        order.setReception(reception);

        SparePart sparePart = new SparePart();
        sparePart.setId(11L);
        sparePart.setStockQty(2);

        RepairOrderDetail detail = new RepairOrderDetail();
        detail.setSparePart(sparePart);
        detail.setReservedQty(3);
        detail.setInventoryCommitted(false);
        detail.setRepairOrder(order);

        when(repairOrderRepository.findById(9L)).thenReturn(Optional.of(order));
        when(repairDetailRepository.findByRepairOrderId(9L)).thenReturn(List.of(detail));
        when(sparePartRepository.findById(11L)).thenReturn(Optional.of(sparePart));
        when(repairOrderRepository.save(any(RepairOrder.class))).thenAnswer(inv -> inv.getArgument(0));
        when(receptionRepository.save(any(CarReception.class))).thenAnswer(inv -> inv.getArgument(0));
        when(repairOrderRepository.findByCustomerId(5L)).thenReturn(List.of());
        when(customerRepository.findById(5L)).thenReturn(Optional.of(customer));
        when(customerRepository.save(any(Customer.class))).thenAnswer(inv -> inv.getArgument(0));

        RepairOrder result = service.cancelOrder(9L);

        assertEquals(RepairOrder.OrderStatus.CANCELLED, result.getStatus());
        assertEquals(CarReception.ReceptionStatus.WAITING, reception.getStatus());
        assertEquals(5, sparePart.getStockQty());
        assertEquals(0, detail.getReservedQty());
    }

    @Test
    void cancelOrder_shouldRejectWhenOrderCompleted() {
        RepairOrder order = new RepairOrder();
        order.setId(2L);
        order.setStatus(RepairOrder.OrderStatus.COMPLETED);

        when(repairOrderRepository.findById(2L)).thenReturn(Optional.of(order));

        AppException ex = assertThrows(AppException.class, () -> service.cancelOrder(2L));
        assertEquals("BAD_REQUEST", ex.getCode());
    }
}
