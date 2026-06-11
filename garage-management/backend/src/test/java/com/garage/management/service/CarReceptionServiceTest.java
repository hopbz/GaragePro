package com.garage.management.service;

import com.garage.management.dto.request.CarReceptionRequest;
import com.garage.management.entity.Car;
import com.garage.management.entity.CarReception;
import com.garage.management.entity.RepairOrder;
import com.garage.management.exception.AppException;
import com.garage.management.repository.CarBrandRepository;
import com.garage.management.repository.CarReceptionRepository;
import com.garage.management.repository.CarRepository;
import com.garage.management.repository.CustomerRepository;
import com.garage.management.repository.RepairOrderRepository;
import com.garage.management.repository.SystemConfigRepository;
import com.garage.management.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CarReceptionServiceTest {

    @Mock private CarReceptionRepository receptionRepository;
    @Mock private CarRepository carRepository;
    @Mock private CustomerRepository customerRepository;
    @Mock private CarBrandRepository brandRepository;
    @Mock private SystemConfigRepository configRepository;
    @Mock private UserRepository userRepository;
    @Mock private RepairOrderRepository repairOrderRepository;

    @InjectMocks
    private CarReceptionService service;

    @Test
    void createReception_shouldRejectWhenCarHasOpenReception() {
        CarReceptionRequest.CreateReception request = new CarReceptionRequest.CreateReception();
        request.setCarId(1L);
        request.setReceptionDate(LocalDate.now().toString());

        Car car = new Car();
        car.setId(1L);
        car.setLicensePlate("51A-12345");

        when(receptionRepository.countActiveByDate(LocalDate.now())).thenReturn(0L);
        when(configRepository.findByConfigKey("MAX_CARS_PER_DAY")).thenReturn(Optional.empty());
        when(carRepository.findById(1L)).thenReturn(Optional.of(car));
        when(receptionRepository.existsOpenReceptionByCarId(1L)).thenReturn(true);

        AppException ex = assertThrows(AppException.class, () -> service.createReception(request, "admin"));
        assertEquals("CONFLICT", ex.getCode());
    }

    @Test
    void updateReceptionStatus_shouldRejectDeliverWhenDebtRemaining() {
        CarReception reception = new CarReception();
        reception.setId(10L);
        reception.setStatus(CarReception.ReceptionStatus.COMPLETED);

        RepairOrder order = new RepairOrder();
        order.setStatus(RepairOrder.OrderStatus.COMPLETED);
        order.setDebtAmount(new BigDecimal("100000"));

        when(receptionRepository.findById(10L)).thenReturn(Optional.of(reception));
        when(repairOrderRepository.findTopByReceptionIdOrderByCreatedAtDesc(10L)).thenReturn(Optional.of(order));

        AppException ex = assertThrows(AppException.class, () -> service.updateReceptionStatus(10L, "DELIVERED"));
        assertEquals("BAD_REQUEST", ex.getCode());
    }
}
