package com.garage.management.util;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

import java.sql.Date;
import java.time.LocalDate;

@Converter(autoApply = false)
public class YearConverter implements AttributeConverter<Integer, Date> {

    @Override
    public Date convertToDatabaseColumn(Integer year) {
        if (year == null) {
            return null;
        }
        // MySQL YEAR type accepts DATE value, setting to first day of the year
        return Date.valueOf(LocalDate.of(year, 1, 1));
    }

    @Override
    public Integer convertToEntityAttribute(Date date) {
        if (date == null) {
            return null;
        }
        return date.toLocalDate().getYear();
    }
}
