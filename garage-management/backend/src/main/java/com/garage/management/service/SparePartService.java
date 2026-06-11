package com.garage.management.service;

import com.garage.management.dto.request.CatalogRequest;
import com.garage.management.entity.LaborType;
import com.garage.management.entity.SparePart;
import com.garage.management.exception.AppException;
import com.garage.management.repository.LaborTypeRepository;
import com.garage.management.repository.SparePartRepository;
import com.garage.management.repository.SystemConfigRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class SparePartService {

    private final SparePartRepository sparePartRepository;
    private final LaborTypeRepository laborTypeRepository;
    private final SystemConfigRepository configRepository;

    @Transactional(readOnly = true)
    public List<SparePart> getAllParts() {
        return sparePartRepository.findByIsActiveTrue();
    }

    @Transactional(readOnly = true)
    public SparePart getPartById(Long id) {
        return sparePartRepository.findById(id)
                .orElseThrow(() -> AppException.notFound("Vật tư phụ tùng"));
    }

    @Transactional(readOnly = true)
    public List<SparePart> searchParts(String keyword) {
        return sparePartRepository.searchByKeyword(keyword.trim());
    }

    @Transactional
    public SparePart createPart(CatalogRequest.SparePartUpsert request) {
        int maxParts = getConfigInt("MAX_SPARE_PARTS", 200);
        if (sparePartRepository.countByIsActiveTrue() >= maxParts) {
            throw AppException.maxSparePartsExceeded(maxParts);
        }

        String code = normalizeCode(request.getCode());
        if (sparePartRepository.existsByCode(code)) {
            throw AppException.conflict("Mã phụ tùng '" + code + "' đã tồn tại");
        }

        SparePart part = SparePart.builder()
                .code(code)
                .name(normalizeText(request.getName()))
                .unit(trimToNull(request.getUnit()))
                .unitPrice(request.getUnitPrice())
                .stockQty(request.getStockQty() != null ? request.getStockQty() : 0)
                .category(trimToNull(request.getCategory()))
                .isActive(true)
                .build();
        return sparePartRepository.save(part);
    }

    @Transactional
    public SparePart updatePart(Long id, CatalogRequest.SparePartUpsert request) {
        SparePart part = getPartById(id);
        String code = normalizeCode(request.getCode());
        if (!part.getCode().equals(code) && sparePartRepository.existsByCode(code)) {
            throw AppException.conflict("Mã phụ tùng '" + code + "' đã tồn tại");
        }

        part.setCode(code);
        part.setName(normalizeText(request.getName()));
        part.setUnit(trimToNull(request.getUnit()));
        part.setUnitPrice(request.getUnitPrice());
        part.setStockQty(request.getStockQty() != null ? request.getStockQty() : 0);
        part.setCategory(trimToNull(request.getCategory()));
        return sparePartRepository.save(part);
    }

    @Transactional
    public void deletePart(Long id) {
        SparePart part = getPartById(id);
        part.setIsActive(false);
        sparePartRepository.save(part);
    }

    @Transactional(readOnly = true)
    public List<SparePart> getLowStock(int threshold) {
        return sparePartRepository.findLowStock(threshold);
    }

    @Transactional(readOnly = true)
    public List<String> getCategories() {
        return sparePartRepository.findAllCategories();
    }

    @Transactional(readOnly = true)
    public List<LaborType> getAllLaborTypes() {
        return laborTypeRepository.findByIsActiveTrue();
    }

    @Transactional
    public LaborType createLaborType(CatalogRequest.LaborTypeUpsert request) {
        int maxLabors = getConfigInt("MAX_LABOR_TYPES", 100);
        if (laborTypeRepository.countByIsActiveTrue() >= maxLabors) {
            throw AppException.badRequest("Đã đạt tối đa " + maxLabors + " loại tiền công (QĐ2)");
        }

        String code = normalizeCode(request.getCode());
        if (laborTypeRepository.existsByCode(code)) {
            throw AppException.conflict("Mã tiền công '" + code + "' đã tồn tại");
        }

        LaborType labor = LaborType.builder()
                .code(code)
                .name(normalizeText(request.getName()))
                .price(request.getPrice())
                .description(trimToNull(request.getDescription()))
                .isActive(true)
                .build();
        return laborTypeRepository.save(labor);
    }

    @Transactional
    public LaborType updateLaborType(Long id, CatalogRequest.LaborTypeUpsert request) {
        LaborType labor = laborTypeRepository.findById(id)
                .orElseThrow(() -> AppException.notFound("Loại tiền công"));
        String code = normalizeCode(request.getCode());
        if (!labor.getCode().equals(code) && laborTypeRepository.existsByCode(code)) {
            throw AppException.conflict("Mã tiền công '" + code + "' đã tồn tại");
        }

        labor.setCode(code);
        labor.setName(normalizeText(request.getName()));
        labor.setPrice(request.getPrice());
        labor.setDescription(trimToNull(request.getDescription()));
        return laborTypeRepository.save(labor);
    }

    private int getConfigInt(String key, int defaultVal) {
        return configRepository.findByConfigKey(key)
                .map(c -> Integer.parseInt(c.getConfigValue()))
                .orElse(defaultVal);
    }

    private String normalizeCode(String value) {
        return value.trim().toUpperCase();
    }

    private String normalizeText(String value) {
        return value.trim().replaceAll("\\s+", " ");
    }

    private String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim().replaceAll("\\s+", " ");
        return trimmed.isBlank() ? null : trimmed;
    }
}
