package com.thienbao.laboratorymanagement.backend.domain.workflow;

import com.thienbao.laboratorymanagement.backend.common.exception.entity.GlobalException;
import com.thienbao.laboratorymanagement.backend.domain.audit_log.repository.AuditLogRepository;
import com.thienbao.laboratorymanagement.backend.domain.audit_log.entity.AuditLog;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.entity.User;
import com.thienbao.laboratorymanagement.backend.domain.equipment.entity.Equipment;
import com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.entity.EquipmentBorrow;
import com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.repository.EquipmentBorrowRepository;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.entity.Laboratory;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_booking.entity.LaboratoryBooking;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_booking.repository.LaboratoryBookingRepository;
import com.thienbao.laboratorymanagement.backend.domain.notification.service.NotificationService;
import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Map;

@Component
@RequiredArgsConstructor
@Transactional(propagation = Propagation.MANDATORY)
public class WorkflowGuard {
	private final JdbcTemplate jdbc;
	private final EntityManager em;
	private final EquipmentBorrowRepository borrows;
	private final LaboratoryBookingRepository bookings;
	private final NotificationService notifications;
	private final AuditLogRepository audit;
	private final Clock clock;

	// Lock before materializing JPA entities. Shared ancestors let independent labs run concurrently.
	private void lock(String sql, Long... ids) {
		if (jdbc.queryForList(sql, Long.class, (Object[]) ids).isEmpty())
			throw new GlobalException(GlobalException.Type.NOT_FOUND, "Không tìm thấy tài nguyên.");
	}

	public void organization(Long org) {
		lock("select id from organizations where id=? for update", org);
	}

	public void lab(Long org, Long lab) {
		lock("select id from organizations where id=? for share", org);
		lock("select id from laboratories where organization_id=? and id=? for update", org, lab);
	}

	public void equipment(Long org, Long equipment) {
		lock("select id from organizations where id=? for share", org);
		lock("select l.id from laboratories l join equipments e on l.id=e.laboratory_id where l.organization_id=? and e.id=? for share of l", org, equipment);
		lock("select id from equipments where id=? for update", equipment);
	}

	public void borrow(Long org, Long id) {
		Long equipmentId = jdbc.query("select equipment_id from equipment_borrows where id=?", rs -> rs.next() ? rs.getLong(1) : null, id);
		equipment(org, equipmentId);
		lock("select id from equipment_borrows where equipment_id=? and id=? for update", equipmentId, id);
	}

	public void booking(Long org, Long id) {
		Long labId = jdbc.query("select laboratory_id from laboratory_bookings where id=?", rs -> rs.next() ? rs.getLong(1) : null, id);
		lab(org, labId);
		lock("select id from laboratory_bookings where laboratory_id=? and id=? for update", labId, id);
	}

	private List<EquipmentBorrow> openBorrows(Long org, Long lab, Long equipment, Long user) {
		return borrows.openForUpdate(org, lab, equipment, user);
	}

	public void beforeDelete(Long org, Long lab, Long equipment) {
		if (!openBorrows(org, lab, equipment, null).isEmpty() ||
				(equipment == null && !bookings.openForUpdate(org, lab, null).isEmpty()))
			throw conflict("Còn phiếu đang mở. Hãy xử lý các phiếu trước khi xóa.");
	}

	public void leaving(Long org, Long user, Long actor) {
		var loans = openBorrows(org, null, null, user);
		var rooms = bookings.openForUpdate(org, null, user);
		if (loans.stream().anyMatch(WorkflowGuard::held) ||
				rooms.stream().anyMatch(b -> b.getStatus() == LaboratoryBooking.Status.IN_USE))
			throw conflict("Thành viên cần trả thiết bị hoặc phòng trước khi rời tổ chức.");
		cancel(loans, rooms, actor, "Thành viên đã rời tổ chức");
	}

	public void inactive(Laboratory lab, Long actor) {
		if (lab.getStatus() != Laboratory.Status.INACTIVE) return;
		Long org = lab.getOrganization().getId();
		cancel(openBorrows(org, lab.getId(), null, null), bookings.openForUpdate(org, lab.getId(), null),
				actor, "Phòng tạm ngưng hoạt động");
	}

	private static boolean held(EquipmentBorrow b) {
		return b.getStatus() == EquipmentBorrow.Status.HANDED_OVER || b.getStatus() == EquipmentBorrow.Status.OVERDUE;
	}

	public void reconcile(Equipment equipment, Long actor) {
		var rows = openBorrows(equipment.getLaboratory().getOrganization().getId(), null, equipment.getId(), null);
		Instant now = clock.instant();
		Capacity capacity = new Capacity(now);
		rows.stream().filter(WorkflowGuard::held).forEach(capacity::add);
		var ordered = rows.stream().filter(b -> !held(b) && b.getEndAt().isAfter(now))
				.sorted(Comparator.comparing((EquipmentBorrow b) -> b.getStatus() != EquipmentBorrow.Status.APPROVED)
						.thenComparing(EquipmentBorrow::getCreatedAt).thenComparing(EquipmentBorrow::getId)).toList();
		for (var b : ordered) {
			if (capacity.available(equipment.getUsableQuantity(), b.getStartAt(), b.getEndAt()) >= b.getQuantity())
				capacity.add(b);
			else cancel(List.of(b), List.of(), actor, "Không còn đủ thiết bị trong thời gian đăng ký");
		}
	}

	private void cancel(List<EquipmentBorrow> loans, List<LaboratoryBooking> rooms, Long actorId, String reason) {
		Instant now = clock.instant();
		User actor = em.getReference(User.class, actorId);
		for (var b : loans) {
			if (held(b) || !b.getEndAt().isAfter(now)) continue;
			String old = b.getStatus().name();
			b.setStatus(EquipmentBorrow.Status.CANCELLED);
			b.setCancelReason(reason);
			b.setActor(actor);
			b.setActedAt(now);
			record(b.getEquipment().getLaboratory(), actor, b.getCreator(), b.getId(), old, reason, true);
		}
		for (var b : rooms) {
			if (b.getStatus() == LaboratoryBooking.Status.IN_USE || !b.getEndAt().isAfter(now)) continue;
			String old = b.getStatus().name();
			b.setStatus(LaboratoryBooking.Status.CANCELLED);
			b.setCancelReason(reason);
			b.setActor(actor);
			b.setActedAt(now);
			record(b.getLaboratory(), actor, b.getCreator(), b.getId(), old, reason, false);
		}
	}

	private void record(Laboratory lab, User actor, User owner, Long id, String old, String reason, boolean loan) {
		String type = loan ? "EQUIPMENT_BORROW" : "LABORATORY_BOOKING";
		String action = loan ? "BORROW_CANCELLED" : "BOOKING_CANCELLED";
		notifications.notify(owner, action, (loan ? "Phiếu mượn #" : "Phiếu đặt phòng #") + id + " đã bị hủy. " + reason, type, id);
		audit.save(AuditLog.create(lab.getOrganization(), lab, actor, action, type, id,
				Map.of("status", old), Map.of("status", "CANCELLED", "cancel_reason", reason)));
	}

	public static GlobalException conflict(String message) {
		return new GlobalException(GlobalException.Type.CONFLICT, message);
	}
}
