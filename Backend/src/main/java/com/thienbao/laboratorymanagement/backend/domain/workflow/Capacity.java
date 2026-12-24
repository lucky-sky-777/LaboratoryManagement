package com.thienbao.laboratorymanagement.backend.domain.workflow;

import com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.entity.EquipmentBorrow;
import java.time.Instant;
import java.util.Collection;
import java.util.Objects;
import java.util.TreeMap;

/** Reservations use half-open intervals. Deltas at the same instant cancel before sampling. */
public final class Capacity {
	private final Instant now;
	private final TreeMap<Instant, Long> events = new TreeMap<>();
	private long held;

	public Capacity(Instant now) {
		this.now = now;
	}

	public static Capacity from(Instant now, Collection<EquipmentBorrow> rows, Long excludeId) {
		Capacity capacity = new Capacity(now);
		for (EquipmentBorrow row : rows) {
			if (excludeId == null || !Objects.equals(row.getId(), excludeId)) capacity.add(row);
		}
		return capacity;
	}

	public void add(EquipmentBorrow row) {
		long count = row.getQuantity();
		switch (row.getStatus()) {
			case HANDED_OVER, OVERDUE -> {
				held += count;
				events.merge(now, count, Long::sum);
				if (row.getStatus() == EquipmentBorrow.Status.HANDED_OVER && row.getEndAt().isAfter(now))
					events.merge(row.getEndAt(), -count, Long::sum);
			}
			case PENDING, APPROVED -> {
				if (!row.getEndAt().isAfter(now)) return;
				events.merge(row.getStartAt().isBefore(now) ? now : row.getStartAt(), count, Long::sum);
				events.merge(row.getEndAt(), -count, Long::sum);
			}
			default -> { }
		}
	}

	public int availableNow(int usable) {
		return (int) Math.max(0, usable - held);
	}

	public int available(int usable, Instant start, Instant end) {
		Instant from = start.isBefore(now) ? now : start;
		long used = 0, peak = 0;
		for (var event : events.headMap(end, false).entrySet()) {
			used += event.getValue();
			if (!event.getKey().isAfter(from)) peak = used;
			else peak = Math.max(peak, used);
		}
		return (int) Math.max(0, usable - peak);
	}
}
