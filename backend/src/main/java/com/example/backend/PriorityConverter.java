package com.example.backend;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

/** Priority を、DB の値(high、medium、low、NULL)と相互に変換する。 */
@Converter
public class PriorityConverter implements AttributeConverter<Priority, String> {

	@Override
	public String convertToDatabaseColumn(Priority priority) {
		return priority == null ? null : priority.value();
	}

	@Override
	public Priority convertToEntityAttribute(String value) {
		return value == null ? null : Priority.fromValue(value);
	}

}
