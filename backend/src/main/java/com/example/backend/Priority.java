package com.example.backend;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

/** カードの優先度。DB と API では、小文字の値(high、medium、low)で表す。 */
public enum Priority {

	HIGH("high"), MEDIUM("medium"), LOW("low");

	private final String value;

	Priority(String value) {
		this.value = value;
	}

	@JsonValue
	public String value() {
		return value;
	}

	@JsonCreator
	public static Priority fromValue(String value) {
		for (Priority p : values()) {
			if (p.value.equals(value)) {
				return p;
			}
		}
		throw new IllegalArgumentException("優先度は high、medium、low のいずれかです: " + value);
	}

}
