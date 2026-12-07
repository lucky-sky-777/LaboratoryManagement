package com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.service;

import com.thienbao.laboratorymanagement.backend.common.exception.entity.GlobalException;
import com.thienbao.laboratorymanagement.backend.domain.audit_log.service.AuditLogService;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.entity.User;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.service.UserService;
import com.thienbao.laboratorymanagement.backend.domain.equipment.entity.Equipment;
import com.thienbao.laboratorymanagement.backend.domain.equipment.repository.EquipmentRepository;
import com.thienbao.laboratorymanagement.backend.domain.equipment.service.EquipmentService;
import com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.dto.CreateEquipmentBorrowRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.dto.EquipmentBorrowResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.dto.RejectEquipmentBorrowRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.dto.ReturnEquipmentBorrowRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.entity.EquipmentBorrow;
import com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.mapper.EquipmentBorrowMapper;
import com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.repository.EquipmentBorrowRepository;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.entity.Laboratory;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.entity.LaboratoryManager;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.repository.LaboratoryManagerRepository;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.service.LaboratoryManagerService;
import com.thienbao.laboratorymanagement.backend.domain.notification.service.NotificationService;
import com.thienbao.laboratorymanagement.backend.domain.org.service.OrganizationService;
import com.thienbao.laboratorymanagement.backend.domain.org_user.entity.OrganizationUser;
import com.thienbao.laboratorymanagement.backend.domain.org_user.repository.OrganizationUserRepository;
import com.thienbao.laboratorymanagement.backend.domain.org_user.service.OrganizationUserService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@RequiredArgsConstructor
@Service
public class EquipmentBorrowService {

	private static final List<EquipmentBorrow.Status> RESERVING_STATUSES = List.of(
			EquipmentBorrow.Status.PENDING,
			EquipmentBorrow.Status.APPROVED,
			EquipmentBorrow.Status.HANDED_OVER,
			EquipmentBorrow.Status.OVERDUE
	);

	private static final List<EquipmentBorrow.Status> COMMITTED_STATUSES = List.of(
			EquipmentBorrow.Status.APPROVED,
			EquipmentBorrow.Status.HANDED_OVER,
			EquipmentBorrow.Status.OVERDUE
	);

	private static final List<EquipmentBorrow.Status> HELD_STATUSES = List.of(
			EquipmentBorrow.Status.HANDED_OVER,
			EquipmentBorrow.Status.OVERDUE
	);

	private static final long START_TIME_TOLERANCE_SECONDS = 300L;

	EquipmentBorrowRepository equipmentBorrowRepository;
	EquipmentRepository equipmentRepository;
	EquipmentService equipmentService;
	OrganizationService organizationService;
	OrganizationUserService organizationUserService;
	OrganizationUserRepository organizationUserRepository;
	LaboratoryManagerService laboratoryManagerService;
	LaboratoryManagerRepository laboratoryManagerRepository;
	UserService userService;
	NotificationService notificationService;
	AuditLogService auditLogService;
	EquipmentBorrowMapper equipmentBorrowMapper;

	@Transactional
	public EquipmentBorrowResponseDto createBorrow(
			Long orgId,
			Long equipmentId,
			CreateEquipmentBorrowRequestDto request,
			Long currentUserId
	) {
		organizationService.throwIfNotExistsById(orgId);
		if (!organizationUserService.isUserInOrganization(orgId, currentUserId)) {
			throw new GlobalException(
					GlobalException.Type.FORBIDDEN,
					"You must be a member of this organization to borrow equipment"
			);
		}

		Equipment equipment = equipmentService.findByIdAndOrganizationIdOrThrow(equipmentId, orgId);
		Laboratory laboratory = equipment.getLaboratory();
		if (laboratory.getStatus() != Laboratory.Status.ACTIVE) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Cannot borrow equipment from an INACTIVE laboratory"
			);
		}

		if (equipment.getStatus() != Equipment.Status.AVAILABLE) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Equipment is currently in " + equipment.getStatus() + " status and cannot be borrowed"
			);
		}
		if (equipment.getUsableQuantity() <= 0) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Equipment has no available units to borrow"
			);
		}

		if (request == null || request.getStartAt() == null || request.getEndAt() == null) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"start_at and end_at must be provided"
			);
		}

		Instant now = Instant.now();
		if (request.getStartAt().isBefore(now.minusSeconds(START_TIME_TOLERANCE_SECONDS))) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"start_at cannot be in the past"
			);
		}
		if (!request.getEndAt().isAfter(request.getStartAt())) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"end_at must be after start_at"
			);
		}
		if (!request.getEndAt().isAfter(now)) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"end_at must be in the future"
			);
		}

		int qty = request.getQuantity() != null ? request.getQuantity() : 1;
		if (qty <= 0) {
			throw new GlobalException(GlobalException.Type.INVALID_REQUEST, "Borrow quantity must be greater than 0");
		}
		if (equipment.getTrackingType() == Equipment.TrackingType.INDIVIDUAL && qty != 1) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"INDIVIDUAL tracking equipment can only be borrowed with quantity = 1"
			);
		}

		validateAvailabilityForWindow(equipment, qty, request.getStartAt(), request.getEndAt(), null, RESERVING_STATUSES);

		User creator = userService.findByIdOrThrow(currentUserId);
		EquipmentBorrow borrow = EquipmentBorrow.create(
				equipment,
				creator,
				qty,
				request.getStartAt(),
				request.getEndAt()
		);
		EquipmentBorrow saved = equipmentBorrowRepository.save(borrow);

		notifyLabOrOrgManagers(
				orgId,
				laboratory.getId(),
				currentUserId,
				"BORROW_REQUESTED",
				(creator.getDisplayName() != null ? creator.getDisplayName() : creator.getUsername())
						+ " đã gửi yêu cầu mượn thiết bị \"" + equipment.getName() + "\" (SL: " + qty + ")",
				saved.getId()
		);

		auditLogService.record(
				laboratory.getOrganization(),
				laboratory,
				creator,
				"BORROW_CREATED",
				"EQUIPMENT_BORROW",
				saved.getId(),
				null,
				snapshotBorrow(saved)
		);

		return enrichDto(saved, orgId, currentUserId);
	}

	@Transactional(readOnly = true)
	public List<EquipmentBorrowResponseDto> getOrganizationBorrows(
			Long orgId,
			Long labId,
			Long equipmentId,
			EquipmentBorrow.Status status,
			Boolean mineOnly,
			Long currentUserId
	) {
		organizationService.throwIfNotExistsById(orgId);
		OrganizationUser member = organizationUserService.getMemberOrThrow(orgId, currentUserId);

		boolean isOrgManager = OrganizationUser.Role.OWNER.equals(member.getRole())
				|| OrganizationUser.Role.ORGANIZATION_MANAGER.equals(member.getRole());

		List<EquipmentBorrow> borrows;
		if (Boolean.TRUE.equals(mineOnly) || OrganizationUser.Role.MEMBER.equals(member.getRole())) {
			borrows = equipmentBorrowRepository.findAllByEquipmentLaboratoryOrganizationIdAndCreatorIdOrderByCreatedAtDesc(
					orgId,
					currentUserId
			);
		} else if (isOrgManager) {
			borrows = equipmentBorrowRepository.findAllByEquipmentLaboratoryOrganizationIdOrderByCreatedAtDesc(orgId);
		} else {
			// LABORATORY_MANAGER: sees managed labs' borrows + their own borrows
			List<Long> managedLabIds = laboratoryManagerRepository
					.findAllByOrganizationUserUserIdAndLaboratoryOrganizationId(currentUserId, orgId)
					.stream()
					.map(LaboratoryManager::getLaboratory)
					.map(Laboratory::getId)
					.toList();

			List<EquipmentBorrow> orgBorrows = equipmentBorrowRepository
					.findAllByEquipmentLaboratoryOrganizationIdOrderByCreatedAtDesc(orgId);
			borrows = orgBorrows.stream()
					.filter(b -> b.getCreator().getId().equals(currentUserId)
							|| managedLabIds.contains(b.getEquipment().getLaboratory().getId()))
					.toList();
		}

		List<EquipmentBorrow> filtered = borrows.stream()
				.filter(b -> labId == null || Objects.equals(b.getEquipment().getLaboratory().getId(), labId))
				.filter(b -> equipmentId == null || Objects.equals(b.getEquipment().getId(), equipmentId))
				.filter(b -> status == null || b.getStatus() == status)
				.toList();

		return enrichDtoList(filtered, orgId, currentUserId);
	}

	@Transactional(readOnly = true)
	public List<EquipmentBorrowResponseDto> getMyBorrowsAcrossOrgs(
			EquipmentBorrow.Status status,
			Long currentUserId
	) {
		List<EquipmentBorrow> borrows = equipmentBorrowRepository.findAllByCreatorIdOrderByCreatedAtDesc(currentUserId);
		return borrows.stream()
				.filter(b -> status == null || b.getStatus() == status)
				.map(b -> {
					EquipmentBorrowResponseDto dto = equipmentBorrowMapper.toDto(b);
					dto.setCanManage(laboratoryManagerService.isLabOrOrgManager(
							b.getEquipment().getLaboratory().getOrganization().getId(),
							b.getEquipment().getLaboratory().getId(),
							currentUserId
					));
					return dto;
				})
				.toList();
	}

	@Transactional(readOnly = true)
	public EquipmentBorrowResponseDto getBorrowById(Long orgId, Long borrowId, Long currentUserId) {
		organizationService.throwIfNotExistsById(orgId);
		if (!organizationUserService.isUserInOrganization(orgId, currentUserId)) {
			throw new GlobalException(GlobalException.Type.FORBIDDEN, "You must be a member of this organization");
		}
		EquipmentBorrow borrow = findByIdAndOrgIdOrThrow(borrowId, orgId);
		boolean isCreator = borrow.getCreator().getId().equals(currentUserId);
		boolean isManager = laboratoryManagerService.isLabOrOrgManager(
				orgId,
				borrow.getEquipment().getLaboratory().getId(),
				currentUserId
		);
		if (!isCreator && !isManager) {
			throw new GlobalException(GlobalException.Type.FORBIDDEN, "You do not have permission to view this borrow request");
		}
		return enrichDto(borrow, orgId, currentUserId);
	}

	@Transactional
	public EquipmentBorrowResponseDto approveBorrow(Long orgId, Long borrowId, Long currentUserId) {
		organizationService.throwIfNotExistsById(orgId);
		EquipmentBorrow borrow = findByIdAndOrgIdOrThrow(borrowId, orgId);
		Equipment equipment = borrow.getEquipment();
		Laboratory laboratory = equipment.getLaboratory();

		laboratoryManagerService.requireLabOrOrgManager(orgId, laboratory.getId(), currentUserId);

		if (borrow.getStatus() != EquipmentBorrow.Status.PENDING) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Only PENDING borrow requests can be approved (current status: " + borrow.getStatus() + ")"
			);
		}
		if (laboratory.getStatus() != Laboratory.Status.ACTIVE) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Cannot approve borrow request for an INACTIVE laboratory"
			);
		}
		if (equipment.getUsableQuantity() <= 0
				|| equipment.getStatus() == Equipment.Status.MAINTENANCE
				|| equipment.getStatus() == Equipment.Status.BROKEN) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Equipment is currently in " + equipment.getStatus() + " status"
			);
		}
		Instant now = Instant.now();
		if (!borrow.getEndAt().isAfter(now)) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Cannot approve a borrow request whose end_at has already passed"
			);
		}
		if (equipment.getStatus() == Equipment.Status.BORROWED && !borrow.getStartAt().isAfter(now)) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Equipment is currently BORROWED and cannot be approved for immediate use"
			);
		}

		validateAvailabilityForWindow(
				equipment,
				borrow.getQuantity(),
				borrow.getStartAt(),
				borrow.getEndAt(),
				borrow.getId(),
				COMMITTED_STATUSES
		);

		Map<String, Object> oldSnap = snapshotBorrow(borrow);
		User actor = userService.findByIdOrThrow(currentUserId);
		borrow.setStatus(EquipmentBorrow.Status.APPROVED);
		borrow.setActor(actor);
		borrow.setActedAt(Instant.now());
		EquipmentBorrow saved = equipmentBorrowRepository.save(borrow);

		notificationService.notify(
				borrow.getCreator(),
				"BORROW_APPROVED",
				"Yêu cầu mượn thiết bị \"" + equipment.getName() + "\" đã được phê duyệt",
				"EQUIPMENT_BORROW",
				saved.getId()
		);

		auditLogService.record(
				laboratory.getOrganization(),
				laboratory,
				actor,
				"BORROW_APPROVED",
				"EQUIPMENT_BORROW",
				saved.getId(),
				oldSnap,
				snapshotBorrow(saved)
		);

		return enrichDto(saved, orgId, currentUserId);
	}

	@Transactional
	public EquipmentBorrowResponseDto rejectBorrow(
			Long orgId,
			Long borrowId,
			RejectEquipmentBorrowRequestDto request,
			Long currentUserId
	) {
		organizationService.throwIfNotExistsById(orgId);
		EquipmentBorrow borrow = findByIdAndOrgIdOrThrow(borrowId, orgId);
		Equipment equipment = borrow.getEquipment();
		Laboratory laboratory = equipment.getLaboratory();

		laboratoryManagerService.requireLabOrOrgManager(orgId, laboratory.getId(), currentUserId);

		if (borrow.getStatus() != EquipmentBorrow.Status.PENDING) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Only PENDING borrow requests can be rejected (current status: " + borrow.getStatus() + ")"
			);
		}

		Map<String, Object> oldSnap = snapshotBorrow(borrow);
		User actor = userService.findByIdOrThrow(currentUserId);
		String reason = (request != null && request.getRejectReason() != null && !request.getRejectReason().isBlank())
				? request.getRejectReason().trim()
				: null;

		borrow.setStatus(EquipmentBorrow.Status.REJECTED);
		borrow.setActor(actor);
		borrow.setActedAt(Instant.now());
		borrow.setRejectReason(reason);
		EquipmentBorrow saved = equipmentBorrowRepository.save(borrow);

		notificationService.notify(
				borrow.getCreator(),
				"BORROW_REJECTED",
				"Yêu cầu mượn thiết bị \"" + equipment.getName() + "\" đã bị từ chối"
						+ (reason != null ? ": " + reason : ""),
				"EQUIPMENT_BORROW",
				saved.getId()
		);

		auditLogService.record(
				laboratory.getOrganization(),
				laboratory,
				actor,
				"BORROW_REJECTED",
				"EQUIPMENT_BORROW",
				saved.getId(),
				oldSnap,
				snapshotBorrow(saved)
		);

		return enrichDto(saved, orgId, currentUserId);
	}

	@Transactional
	public EquipmentBorrowResponseDto cancelBorrow(Long orgId, Long borrowId, Long currentUserId) {
		organizationService.throwIfNotExistsById(orgId);
		EquipmentBorrow borrow = findByIdAndOrgIdOrThrow(borrowId, orgId);
		Equipment equipment = borrow.getEquipment();
		Laboratory laboratory = equipment.getLaboratory();

		boolean isManager = laboratoryManagerService.isLabOrOrgManager(orgId, laboratory.getId(), currentUserId);
		boolean isCreator = borrow.getCreator().getId().equals(currentUserId);

		if (!isManager && !isCreator) {
			throw new GlobalException(GlobalException.Type.FORBIDDEN, "You cannot cancel this borrow request");
		}

		if (borrow.getStatus() != EquipmentBorrow.Status.PENDING && borrow.getStatus() != EquipmentBorrow.Status.APPROVED) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Only PENDING or APPROVED borrow requests can be cancelled (current status: " + borrow.getStatus() + ")"
			);
		}

		if (!isManager && borrow.getStatus() == EquipmentBorrow.Status.APPROVED && !Instant.now().isBefore(borrow.getStartAt())) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Cannot cancel an APPROVED borrow request after start_at has passed"
			);
		}

		Map<String, Object> oldSnap = snapshotBorrow(borrow);
		User actor = userService.findByIdOrThrow(currentUserId);
		borrow.setStatus(EquipmentBorrow.Status.CANCELLED);
		borrow.setActor(actor);
		borrow.setActedAt(Instant.now());
		EquipmentBorrow saved = equipmentBorrowRepository.save(borrow);

		if (isManager && !isCreator) {
			notificationService.notify(
					borrow.getCreator(),
					"BORROW_CANCELLED",
					"Yêu cầu mượn thiết bị \"" + equipment.getName() + "\" đã bị hủy bởi quản lý",
					"EQUIPMENT_BORROW",
					saved.getId()
			);
		}

		auditLogService.record(
				laboratory.getOrganization(),
				laboratory,
				actor,
				"BORROW_CANCELLED",
				"EQUIPMENT_BORROW",
				saved.getId(),
				oldSnap,
				snapshotBorrow(saved)
		);

		return enrichDto(saved, orgId, currentUserId);
	}

	@Transactional
	public EquipmentBorrowResponseDto handOverBorrow(Long orgId, Long borrowId, Long currentUserId) {
		organizationService.throwIfNotExistsById(orgId);
		EquipmentBorrow borrow = findByIdAndOrgIdOrThrow(borrowId, orgId);
		Equipment equipment = borrow.getEquipment();
		Laboratory laboratory = equipment.getLaboratory();

		laboratoryManagerService.requireLabOrOrgManager(orgId, laboratory.getId(), currentUserId);

		if (borrow.getStatus() != EquipmentBorrow.Status.APPROVED) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Only APPROVED borrow requests can be handed over (current status: " + borrow.getStatus() + ")"
			);
		}
		if (laboratory.getStatus() != Laboratory.Status.ACTIVE) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Cannot hand over equipment from an INACTIVE laboratory"
			);
		}
		Instant now = Instant.now();
		if (!borrow.getEndAt().isAfter(now)) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Cannot hand over a borrow request whose end_at has already passed"
			);
		}

		if (equipment.getUsableQuantity() <= 0
				|| equipment.getStatus() == Equipment.Status.MAINTENANCE
				|| equipment.getStatus() == Equipment.Status.BROKEN) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Equipment is currently in " + equipment.getStatus() + " status and cannot be handed over"
			);
		}

		long currentlyHeld = equipmentBorrowRepository.sumQuantityByEquipmentIdAndStatusIn(equipment.getId(), HELD_STATUSES);
		if (equipment.getTrackingType() == Equipment.TrackingType.INDIVIDUAL) {
			if (equipment.getStatus() != Equipment.Status.AVAILABLE || currentlyHeld > 0) {
				throw new GlobalException(
						GlobalException.Type.INVALID_REQUEST,
						"Equipment is currently not available for hand-over"
				);
			}
		} else {
			long physicalAvailable = equipment.getUsableQuantity() - currentlyHeld;
			if (physicalAvailable < borrow.getQuantity()) {
				throw new GlobalException(
						GlobalException.Type.INVALID_REQUEST,
						"Insufficient available equipment quantity to hand over (available: " + Math.max(0, physicalAvailable) + ")"
				);
			}
		}

		Map<String, Object> oldSnap = snapshotBorrow(borrow);
		User actor = userService.findByIdOrThrow(currentUserId);

		borrow.setStatus(EquipmentBorrow.Status.HANDED_OVER);
		borrow.setHandedOverAt(now);
		borrow.setActor(actor);
		borrow.setActedAt(now);
		EquipmentBorrow saved = equipmentBorrowRepository.save(borrow);

		equipment.syncStatusFromQuantities(currentlyHeld + borrow.getQuantity());
		equipmentRepository.save(equipment);

		notificationService.notify(
				borrow.getCreator(),
				"BORROW_HANDED_OVER",
				"Thiết bị \"" + equipment.getName() + "\" đã được bàn giao cho bạn",
				"EQUIPMENT_BORROW",
				saved.getId()
		);

		auditLogService.record(
				laboratory.getOrganization(),
				laboratory,
				actor,
				"BORROW_HANDED_OVER",
				"EQUIPMENT_BORROW",
				saved.getId(),
				oldSnap,
				snapshotBorrow(saved)
		);

		return enrichDto(saved, orgId, currentUserId);
	}

	@Transactional
	public EquipmentBorrowResponseDto returnBorrow(
			Long orgId,
			Long borrowId,
			ReturnEquipmentBorrowRequestDto request,
			Long currentUserId
	) {
		organizationService.throwIfNotExistsById(orgId);
		EquipmentBorrow borrow = findByIdAndOrgIdOrThrow(borrowId, orgId);
		Equipment equipment = borrow.getEquipment();
		Laboratory laboratory = equipment.getLaboratory();

		laboratoryManagerService.requireLabOrOrgManager(orgId, laboratory.getId(), currentUserId);

		if (borrow.getStatus() != EquipmentBorrow.Status.HANDED_OVER && borrow.getStatus() != EquipmentBorrow.Status.OVERDUE) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Only HANDED_OVER or OVERDUE borrow requests can be returned (current status: " + borrow.getStatus() + ")"
			);
		}

		Equipment.Status nextEquipmentStatus = request != null ? request.getEquipmentStatus() : null;
		if (nextEquipmentStatus == Equipment.Status.BORROWED) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Returned equipment status cannot be BORROWED"
			);
		}

		Map<String, Object> oldSnap = snapshotBorrow(borrow);
		Instant now = Instant.now();
		User actor = userService.findByIdOrThrow(currentUserId);

		borrow.setStatus(EquipmentBorrow.Status.RETURNED);
		borrow.setReturnedAt(now);
		borrow.setActor(actor);
		borrow.setActedAt(now);
		EquipmentBorrow saved = equipmentBorrowRepository.save(borrow);

		if (equipment.getTrackingType() == Equipment.TrackingType.INDIVIDUAL) {
			Equipment.Status resolved = nextEquipmentStatus != null ? nextEquipmentStatus : Equipment.Status.AVAILABLE;
			equipment.setMaintenanceQuantity(resolved == Equipment.Status.MAINTENANCE ? 1 : 0);
			equipment.setBrokenQuantity(resolved == Equipment.Status.BROKEN ? 1 : 0);
			equipment.syncStatusFromQuantities(0L);
			equipmentRepository.save(equipment);
		} else {
			int addedMaint = 0;
			int addedBroken = 0;
			if (request != null && (request.getMaintenanceQuantity() != null || request.getBrokenQuantity() != null)) {
				addedMaint = request.getMaintenanceQuantity() != null ? request.getMaintenanceQuantity() : 0;
				addedBroken = request.getBrokenQuantity() != null ? request.getBrokenQuantity() : 0;
				if (addedMaint < 0 || addedBroken < 0) {
					throw new GlobalException(
							GlobalException.Type.INVALID_REQUEST,
							"Returned maintenance and broken quantities must be >= 0"
					);
				}
				if (addedMaint + addedBroken > borrow.getQuantity()) {
					throw new GlobalException(
							GlobalException.Type.INVALID_REQUEST,
							"Returned maintenance and broken quantities cannot exceed borrowed quantity (" + borrow.getQuantity() + ")"
					);
				}
			} else if (nextEquipmentStatus == Equipment.Status.MAINTENANCE) {
				addedMaint = borrow.getQuantity();
			} else if (nextEquipmentStatus == Equipment.Status.BROKEN) {
				addedBroken = borrow.getQuantity();
			}

			long remainingHeld = equipmentBorrowRepository.sumQuantityByEquipmentIdAndStatusIn(equipment.getId(), HELD_STATUSES);
			int nextMaint = equipment.getSafeMaintenanceQuantity() + addedMaint;
			int nextBroken = equipment.getSafeBrokenQuantity() + addedBroken;
			if (remainingHeld + nextMaint + nextBroken > equipment.getQuantity()) {
				throw new GlobalException(
						GlobalException.Type.INVALID_REQUEST,
						"Status quantities exceed total equipment quantity"
				);
			}
			equipment.setMaintenanceQuantity(nextMaint);
			equipment.setBrokenQuantity(nextBroken);
			equipment.syncStatusFromQuantities(remainingHeld);
			equipmentRepository.save(equipment);
		}

		notificationService.notify(
				borrow.getCreator(),
				"BORROW_RETURNED",
				"Thiết bị \"" + equipment.getName() + "\" đã được xác nhận hoàn trả",
				"EQUIPMENT_BORROW",
				saved.getId()
		);

		auditLogService.record(
				laboratory.getOrganization(),
				laboratory,
				actor,
				"BORROW_RETURNED",
				"EQUIPMENT_BORROW",
				saved.getId(),
				oldSnap,
				snapshotBorrow(saved)
		);

		return enrichDto(saved, orgId, currentUserId);
	}

	private void validateAvailabilityForWindow(
			Equipment equipment,
			int requestedQty,
			Instant startAt,
			Instant endAt,
			Long excludeBorrowId,
			List<EquipmentBorrow.Status> blockingStatuses
	) {
		List<EquipmentBorrow> blocking = equipmentBorrowRepository
				.findAllByEquipmentIdAndStatusIn(equipment.getId(), blockingStatuses);

		Instant now = Instant.now();
		int occupiedQty = 0;
		for (EquipmentBorrow existing : blocking) {
			if (excludeBorrowId != null && Objects.equals(existing.getId(), excludeBorrowId)) {
				continue;
			}
			boolean overlaps = existing.getStartAt().isBefore(endAt) && existing.getEndAt().isAfter(startAt);
			if (existing.getStatus() == EquipmentBorrow.Status.HANDED_OVER
					|| existing.getStatus() == EquipmentBorrow.Status.OVERDUE) {
				boolean alreadyOverdueOrExpired = existing.getStatus() == EquipmentBorrow.Status.OVERDUE
						|| !existing.getEndAt().isAfter(now);
				boolean immediateUnreturned = !startAt.isAfter(now);
				if (overlaps || alreadyOverdueOrExpired || immediateUnreturned) {
					occupiedQty += existing.getQuantity();
				}
			} else {
				if (existing.getEndAt().isAfter(now) && overlaps) {
					occupiedQty += existing.getQuantity();
				}
			}
		}

		int available = equipment.getUsableQuantity() - occupiedQty;
		if (available < requestedQty) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Insufficient equipment availability in selected time range (available: " + Math.max(0, available) + ", requested: " + requestedQty + ")"
			);
		}
	}

	private EquipmentBorrow findByIdAndOrgIdOrThrow(Long borrowId, Long orgId) {
		return equipmentBorrowRepository.findByIdAndEquipmentLaboratoryOrganizationId(borrowId, orgId)
				.orElseThrow(() -> new GlobalException(
						GlobalException.Type.NOT_FOUND,
						"Equipment borrow request not found with ID: " + borrowId + " in organization ID: " + orgId
				));
	}

	private void notifyLabOrOrgManagers(
			Long orgId,
			Long labId,
			Long excludeUserId,
			String type,
			String content,
			Long refId
	) {
		List<User> recipients = laboratoryManagerRepository.findAllByLaboratoryIdOrderByAssignedAtDesc(labId)
				.stream()
				.map(m -> m.getOrganizationUser().getUser())
				.filter(u -> !Objects.equals(u.getId(), excludeUserId))
				.collect(Collectors.toList());

		if (recipients.isEmpty()) {
			recipients = organizationUserRepository.findAllByOrganizationId(orgId)
					.stream()
					.filter(m -> m.getRole() == OrganizationUser.Role.OWNER
							|| m.getRole() == OrganizationUser.Role.ORGANIZATION_MANAGER)
					.map(OrganizationUser::getUser)
					.filter(u -> !Objects.equals(u.getId(), excludeUserId))
					.collect(Collectors.toList());
		}

		notificationService.notifyUsers(recipients, type, content, "EQUIPMENT_BORROW", refId);
	}

	private EquipmentBorrowResponseDto enrichDto(EquipmentBorrow borrow, Long orgId, Long currentUserId) {
		EquipmentBorrowResponseDto dto = equipmentBorrowMapper.toDto(borrow);
		dto.setCanManage(laboratoryManagerService.isLabOrOrgManager(
				orgId,
				borrow.getEquipment().getLaboratory().getId(),
				currentUserId
		));
		return dto;
	}

	private List<EquipmentBorrowResponseDto> enrichDtoList(List<EquipmentBorrow> borrows, Long orgId, Long currentUserId) {
		if (borrows.isEmpty()) {
			return Collections.emptyList();
		}
		boolean isOrgManager = organizationUserService.isManager(orgId, currentUserId);
		Set<Long> managedLabIds = isOrgManager
				? Collections.emptySet()
				: laboratoryManagerRepository
						.findAllByOrganizationUserUserIdAndLaboratoryOrganizationId(currentUserId, orgId)
						.stream()
						.map(LaboratoryManager::getLaboratory)
						.map(Laboratory::getId)
						.collect(Collectors.toSet());

		return borrows.stream().map(b -> {
			EquipmentBorrowResponseDto dto = equipmentBorrowMapper.toDto(b);
			dto.setCanManage(isOrgManager || managedLabIds.contains(b.getEquipment().getLaboratory().getId()));
			return dto;
		}).toList();
	}

	private Map<String, Object> snapshotBorrow(EquipmentBorrow borrow) {
		Map<String, Object> map = new HashMap<>();
		map.put("equipment_id", borrow.getEquipment().getId());
		map.put("quantity", borrow.getQuantity());
		map.put("status", borrow.getStatus().name());
		map.put("start_at", borrow.getStartAt() != null ? borrow.getStartAt().toString() : null);
		map.put("end_at", borrow.getEndAt() != null ? borrow.getEndAt().toString() : null);
		if (borrow.getRejectReason() != null) {
			map.put("reject_reason", borrow.getRejectReason());
		}
		return map;
	}

}
