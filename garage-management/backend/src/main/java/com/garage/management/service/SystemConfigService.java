package com.garage.management.service;

import com.garage.management.entity.SystemConfig;
import com.garage.management.exception.AppException;
import com.garage.management.repository.SystemConfigRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class SystemConfigService {

    private final SystemConfigRepository configRepository;

    @Transactional(readOnly = true)
    public List<SystemConfig> getAllConfigs() {
        return configRepository.findAll();
    }

    @Transactional
    public SystemConfig updateConfig(String key, String value, String updatedBy) {
        SystemConfig config = configRepository.findByConfigKey(key)
                .orElseThrow(() -> AppException.notFound("Cấu hình '" + key + "'"));

        // Validate
        try {
            int intVal = Integer.parseInt(value);
            if (intVal <= 0) throw AppException.badRequest("Giá trị phải là số dương");
        } catch (NumberFormatException e) {
            throw AppException.badRequest("Giá trị phải là số nguyên");
        }

        config.setConfigValue(value);
        config.setUpdatedAt(LocalDateTime.now());
        config.setUpdatedBy(updatedBy);
        return configRepository.save(config);
    }

    @Transactional
    public SystemConfig updateConfigBatch(Map<String, String> configs, String updatedBy) {
        configs.forEach((key, value) -> updateConfig(key, value, updatedBy));
        return null;
    }

    @Transactional(readOnly = true)
    public String getConfigValue(String key) {
        return configRepository.findByConfigKey(key)
                .map(SystemConfig::getConfigValue)
                .orElse(null);
    }
}
