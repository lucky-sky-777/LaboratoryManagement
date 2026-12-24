package com.thienbao.laboratorymanagement.backend.domain.workflow;

import tools.jackson.core.JsonParser;
import tools.jackson.core.JsonToken;
import tools.jackson.databind.DeserializationContext;
import tools.jackson.databind.ValueDeserializer;

/** Jackson normally truncates fractional JSON numbers when binding to Integer. */
public class CountDeserializer extends ValueDeserializer<Integer> {
	@Override
	public Integer deserialize(JsonParser parser, DeserializationContext context) {
		if (!parser.hasToken(JsonToken.VALUE_NUMBER_INT)) {
			return context.reportInputMismatch(Integer.class, "Số lượng phải là số nguyên");
		}
		int count = parser.getIntValue();
		if (count < 0) return context.reportInputMismatch(Integer.class, "Số lượng không được âm");
		return count;
	}
}
