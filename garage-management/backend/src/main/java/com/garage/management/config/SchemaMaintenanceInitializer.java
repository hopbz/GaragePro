package com.garage.management.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.Connection;

@Component
@RequiredArgsConstructor
@Slf4j
public class SchemaMaintenanceInitializer implements CommandLineRunner {

    private final JdbcTemplate jdbcTemplate;
    private final DataSource dataSource;

    @Override
    public void run(String... args) {
        if (!isMySql()) {
            return;
        }

        ensureYearMadeUsesNumericColumn();
        dropLegacyPaymentTrigger();
    }

    private boolean isMySql() {
        try (Connection connection = dataSource.getConnection()) {
            String productName = connection.getMetaData().getDatabaseProductName();
            return productName != null && productName.toLowerCase().contains("mysql");
        } catch (Exception ex) {
            log.warn("Skipping schema maintenance because database metadata is unavailable: {}", ex.getMessage());
            return false;
        }
    }

    private void ensureYearMadeUsesNumericColumn() {
        try {
            jdbcTemplate.execute("ALTER TABLE cars MODIFY COLUMN year_made SMALLINT NULL");
        } catch (Exception ex) {
            log.warn("Could not normalize cars.year_made column: {}", ex.getMessage());
        }
    }

    private void dropLegacyPaymentTrigger() {
        try {
            jdbcTemplate.execute("DROP TRIGGER IF EXISTS tr_update_customer_debt_on_payment");
        } catch (Exception ex) {
            log.warn("Could not drop legacy payment trigger: {}", ex.getMessage());
        }
    }
}
