package com.thienbao.laboratorymanagement.backend.domain.workflow;

import com.thienbao.laboratorymanagement.backend.common.exception.entity.GlobalException;
import java.time.Instant;
import java.time.temporal.ChronoUnit;

public record ReservationWindow(Instant start, Instant end) {
	public static ReservationWindow validate(Instant start, Instant end, Instant now) {
		if (start == null || end == null)
			throw new GlobalException(GlobalException.Type.INVALID_REQUEST, "Cần cung cấp giờ bắt đầu và kết thúc.");
		// PostgreSQL timestamptz stores microseconds. Compare and persist at the same precision.
		start = start.truncatedTo(ChronoUnit.MICROS);
		end = end.truncatedTo(ChronoUnit.MICROS);
		now = now.truncatedTo(ChronoUnit.MICROS);
		if (start.isBefore(now.minusSeconds(300)))
			throw new GlobalException(GlobalException.Type.INVALID_REQUEST, "Giờ bắt đầu không được lùi quá 5 phút.");
		if (!end.isAfter(start) || !end.isAfter(now))
			throw new GlobalException(GlobalException.Type.INVALID_REQUEST, "Giờ kết thúc phải sau giờ bắt đầu và thời điểm hiện tại.");
		return new ReservationWindow(start, end);
	}
}
