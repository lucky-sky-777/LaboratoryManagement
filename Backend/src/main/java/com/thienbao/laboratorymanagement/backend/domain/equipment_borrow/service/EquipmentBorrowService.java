package com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.service;

import com.thienbao.laboratorymanagement.backend.common.dto.PageResponseDto;
import com.thienbao.laboratorymanagement.backend.common.util.PaginationUtils;
import com.thienbao.laboratorymanagement.backend.domain.workflow.WorkflowGuard;
import com.thienbao.laboratorymanagement.backend.domain.workflow.Capacity;
import com.thienbao.laboratorymanagement.backend.domain.workflow.ReservationWindow;
import java.time.Clock;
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
import com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.repository.LaboratoryManagerRepository;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.service.LaboratoryManagerService;
import com.thienbao.laboratorymanagement.backend.domain.notification.service.NotificationService;
import com.thienbao.laboratorymanagement.backend.domain.org.service.OrganizationService;
import com.thienbao.laboratorymanagement.backend.domain.org_user.entity.OrganizationUser;
import com.thienbao.laboratorymanagement.backend.domain.org_user.repository.OrganizationUserRepository;
import com.thienbao.laboratorymanagement.backend.domain.org_user.service.OrganizationUserService;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.EnumSet;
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

	private static final Set<String> ALLOWED_SORTS = Set.of("createdAt", "startAt", "endAt", "id");

	WorkflowGuard workflow;
	Clock clock;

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
		workflow.equipment(orgId, equipmentId);
		organizationService.throwIfNotExistsById(orgId);
		if (!organizationUserService.isUserInOrganization(orgId, currentUserId)) {
			throw new GlobalException(
					GlobalException.Type.FORBIDDEN,
					"Bạn cần là thành viên tổ chức để thực hiện thao tác này."
			);
		}

		Equipment equipment = equipmentService.findByIdAndOrganizationIdOrThrow(equipmentId, orgId);
		Laboratory laboratory = equipment.getLaboratory();
		if (laboratory.getStatus() != Laboratory.Status.ACTIVE) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Phòng đang tạm ngưng hoạt động."
			);
		}

		if (equipment.getStatus() != Equipment.Status.AVAILABLE) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Trạng thái thiết bị hiện tại không cho phép thao tác này."
			);
		}
		if (equipment.getUsableQuantity() <= 0) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Không còn thiết bị có thể cho mượn."
			);
		}

		if (request == null) throw new GlobalException(GlobalException.Type.INVALID_REQUEST);
		var window = ReservationWindow.validate(request.getStartAt(), request.getEndAt(), clock.instant());

		int qty = request.getQuantity() != null ? request.getQuantity() : 1;
		if (qty <= 0) {
			throw new GlobalException(GlobalException.Type.INVALID_REQUEST, "Borrow quantity must be greater than 0");
		}
		if (equipment.getTrackingType() == Equipment.TrackingType.INDIVIDUAL && qty != 1) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Thiết bị cá thể chỉ được mượn một chiếc."
			);
		}

		validateAvailabilityForWindow(equipment, qty, window.start(), window.end(), null, RESERVING_STATUSES);

		User creator = userService.findByIdOrThrow(currentUserId);
		EquipmentBorrow borrow = EquipmentBorrow.create(
				equipment,
				creator,
				qty,
				window.start(),
				window.end()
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
	public PageResponseDto<EquipmentBorrowResponseDto> getOrganizationBorrows(
			Long orgId,
			Long labId,
			Long equipmentId,
			EquipmentBorrow.Status status,
			List<EquipmentBorrow.Status> statuses,
			Boolean mineOnly,
			String keyword,
			Long currentUserId,
			Pageable pageable
	) {
		organizationService.throwIfNotExistsById(orgId);
		OrganizationUser member = organizationUserService.getMemberOrThrow(orgId, currentUserId);

		boolean isOrgManager = OrganizationUser.Role.OWNER.equals(member.getRole())
				|| OrganizationUser.Role.ORGANIZATION_MANAGER.equals(member.getRole());
		boolean isLabManager = OrganizationUser.Role.LABORATORY_MANAGER.equals(member.getRole());
		Set<Long> managedLabIds = isLabManager
				? laboratoryManagerRepository.findManagedLaboratoryIdsByUserIdAndOrgId(currentUserId, orgId)
				: Collections.emptySet();

		Pageable normalized = PaginationUtils.normalize(
				pageable,
				PaginationUtils.DEFAULT_SIZE,
				PaginationUtils.MAX_SIZE,
				Sort.by(Sort.Direction.DESC, "createdAt"),
				ALLOWED_SORTS
		);
		Instant now = clock.instant();
		String likePattern = PaginationUtils.toLikePattern(keyword);
		Set<EquipmentBorrow.Status> targetStatuses = collectStatuses(status, statuses);

		Specification<EquipmentBorrow> spec = (root, query, cb) -> {
			List<Predicate> predicates = new ArrayList<>();
			Join<Object, Object> eqJoin = root.join("equipment", JoinType.INNER);
			Join<Object, Object> labJoin = eqJoin.join("laboratory", JoinType.INNER);
			predicates.add(cb.equal(labJoin.get("organization").get("id"), orgId));

			if (Boolean.TRUE.equals(mineOnly) || OrganizationUser.Role.MEMBER.equals(member.getRole())) {
				predicates.add(cb.equal(root.get("creator").get("id"), currentUserId));
			} else if (!isOrgManager) {
				if (managedLabIds.isEmpty()) {
					predicates.add(cb.equal(root.get("creator").get("id"), currentUserId));
				} else {
					predicates.add(cb.or(
							cb.equal(root.get("creator").get("id"), currentUserId),
							labJoin.get("id").in(managedLabIds)
					));
				}
			}

			if (labId != null) {
				predicates.add(cb.equal(labJoin.get("id"), labId));
			}
			if (equipmentId != null) {
				predicates.add(cb.equal(eqJoin.get("id"), equipmentId));
			}
			if (!targetStatuses.isEmpty()) {
				predicates.add(buildEffectiveStatusPredicate(root, cb, targetStatuses, now));
			}
			if (likePattern != null) {
				Join<Object, Object> creatorJoin = root.join("creator", JoinType.INNER);
				predicates.add(cb.or(
						cb.like(cb.lower(cb.coalesce(eqJoin.get("name"), "")), likePattern, '\\'),
						cb.like(cb.lower(cb.coalesce(labJoin.get("name"), "")), likePattern, '\\'),
						cb.like(cb.lower(cb.coalesce(creatorJoin.get("displayName"), "")), likePattern, '\\'),
						cb.like(cb.lower(cb.coalesce(creatorJoin.get("username"), "")), likePattern, '\\')
				));
			}
			return cb.and(predicates.toArray(new Predicate[0]));
		};

		Page<EquipmentBorrow> page = equipmentBorrowRepository.findAll(spec, normalized);
		return PageResponseDto.of(
				page,
				enrichDtoList(page.getContent(), isOrgManager, isLabManager, managedLabIds, currentUserId)
		);
	}

	@Transactional(readOnly = true)
	public PageResponseDto<EquipmentBorrowResponseDto> getMyBorrowsAcrossOrgs(
			EquipmentBorrow.Status status,
			List<EquipmentBorrow.Status> statuses,
			String keyword,
			Long currentUserId,
			Pageable pageable
	) {
		Pageable normalized = PaginationUtils.normalize(
				pageable,
				PaginationUtils.DEFAULT_SIZE,
				PaginationUtils.MAX_SIZE,
				Sort.by(Sort.Direction.DESC, "createdAt"),
				ALLOWED_SORTS
		);
		Instant now = clock.instant();
		String likePattern = PaginationUtils.toLikePattern(keyword);
		Set<EquipmentBorrow.Status> targetStatuses = collectStatuses(status, statuses);

		Specification<EquipmentBorrow> spec = (root, query, cb) -> {
			List<Predicate> predicates = new ArrayList<>();
			predicates.add(cb.equal(root.get("creator").get("id"), currentUserId));

			if (!targetStatuses.isEmpty()) {
				predicates.add(buildEffectiveStatusPredicate(root, cb, targetStatuses, now));
			}
			if (likePattern != null) {
				Join<Object, Object> eqJoin = root.join("equipment", JoinType.INNER);
				Join<Object, Object> labJoin = eqJoin.join("laboratory", JoinType.INNER);
				Join<Object, Object> orgJoin = labJoin.join("organization", JoinType.INNER);
				predicates.add(cb.or(
						cb.like(cb.lower(cb.coalesce(eqJoin.get("name"), "")), likePattern, '\\'),
						cb.like(cb.lower(cb.coalesce(labJoin.get("name"), "")), likePattern, '\\'),
						cb.like(cb.lower(cb.coalesce(orgJoin.get("name"), "")), likePattern, '\\')
				));
			}
			return cb.and(predicates.toArray(new Predicate[0]));
		};

		Page<EquipmentBorrow> page = equipmentBorrowRepository.findAll(spec, normalized);
		List<EquipmentBorrow> borrows = page.getContent();
		if (borrows.isEmpty()) {
			return PageResponseDto.of(page, Collections.emptyList());
		}

		Map<Long, OrganizationUser.Role> roleByOrgId = new HashMap<>();
		for (OrganizationUser membership : organizationUserRepository.findAllByUserId(currentUserId)) {
			roleByOrgId.put(membership.getOrganization().getId(), membership.getRole());
		}
		Set<Long> managedLabIds = laboratoryManagerRepository.findAllManagedLaboratoryIdsByUserId(currentUserId);

		var commitments = commitments(borrows);
		List<EquipmentBorrowResponseDto> dtos = borrows.stream()
				.map(b -> {
					EquipmentBorrowResponseDto dto = equipmentBorrowMapper.toDto(b);
					Long orgId = b.getEquipment().getLaboratory().getOrganization().getId();
					Long labId = b.getEquipment().getLaboratory().getId();
					OrganizationUser.Role role = roleByOrgId.get(orgId);
					boolean canManage = OrganizationUser.Role.OWNER.equals(role)
							|| OrganizationUser.Role.ORGANIZATION_MANAGER.equals(role)
							|| (OrganizationUser.Role.LABORATORY_MANAGER.equals(role) && managedLabIds.contains(labId));
					dto.setCanManage(canManage);
					setActions(dto, b, currentUserId, commitments.getOrDefault(b.getEquipment().getId(), List.of()));
					return dto;
				})
				.toList();
		return PageResponseDto.of(page, dtos);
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
		return enrichDto(borrow, isManager, currentUserId);
	}

	@Transactional
	public EquipmentBorrowResponseDto approveBorrow(Long orgId, Long borrowId, Long currentUserId) {
		workflow.borrow(orgId, borrowId);
		organizationService.throwIfNotExistsById(orgId);
		EquipmentBorrow borrow = findByIdAndOrgIdOrThrow(borrowId, orgId);
		Equipment equipment = borrow.getEquipment();
		Laboratory laboratory = equipment.getLaboratory();

		laboratoryManagerService.requireLabOrOrgManager(orgId, laboratory.getId(), currentUserId);

		if (borrow.getStatus() != EquipmentBorrow.Status.PENDING) {
			throw new GlobalException(
					GlobalException.Type.CONFLICT,
					"Trạng thái phiếu đã thay đổi hoặc không cho phép thao tác này."
			);
		}
		if (laboratory.getStatus() != Laboratory.Status.ACTIVE) {
			throw new GlobalException(
					GlobalException.Type.CONFLICT,
					"Phòng đang tạm ngưng hoạt động."
			);
		}
		if (equipment.getUsableQuantity() <= 0
				|| equipment.getStatus() == Equipment.Status.MAINTENANCE
				|| equipment.getStatus() == Equipment.Status.BROKEN) {
			throw new GlobalException(
					GlobalException.Type.CONFLICT,
					"Trạng thái thiết bị hiện tại không cho phép thao tác này."
			);
		}
		Instant now = clock.instant();
		if (!borrow.getEndAt().isAfter(now)) {
			throw new GlobalException(
					GlobalException.Type.CONFLICT,
					"Phiếu đã hết hạn."
			);
		}
		if (equipment.getStatus() == Equipment.Status.BORROWED && !borrow.getStartAt().isAfter(now)) {
			throw new GlobalException(
					GlobalException.Type.CONFLICT,
					"Thiết bị đang được mượn hết."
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
		borrow.setActedAt(clock.instant());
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

		return enrichDto(saved, true, currentUserId);
	}

	@Transactional
	public EquipmentBorrowResponseDto rejectBorrow(
			Long orgId,
			Long borrowId,
			RejectEquipmentBorrowRequestDto request,
			Long currentUserId
	) {
		workflow.borrow(orgId, borrowId);
		organizationService.throwIfNotExistsById(orgId);
		EquipmentBorrow borrow = findByIdAndOrgIdOrThrow(borrowId, orgId);
		Equipment equipment = borrow.getEquipment();
		Laboratory laboratory = equipment.getLaboratory();

		laboratoryManagerService.requireLabOrOrgManager(orgId, laboratory.getId(), currentUserId);

		if (borrow.getStatus() != EquipmentBorrow.Status.PENDING) {
			throw new GlobalException(
					GlobalException.Type.CONFLICT,
					"Trạng thái phiếu đã thay đổi hoặc không cho phép thao tác này."
			);
		}

		if (!borrow.getEndAt().isAfter(clock.instant()))
			throw WorkflowGuard.conflict("Phiếu đã hết hạn.");
		Map<String, Object> oldSnap = snapshotBorrow(borrow);
		User actor = userService.findByIdOrThrow(currentUserId);
		String reason = (request != null && request.getRejectReason() != null && !request.getRejectReason().isBlank())
				? request.getRejectReason().trim()
				: null;

		if (reason == null)
			throw new GlobalException(GlobalException.Type.INVALID_REQUEST, "Vui lòng nhập lý do từ chối.");
		borrow.setStatus(EquipmentBorrow.Status.REJECTED);
		borrow.setActor(actor);
		borrow.setActedAt(clock.instant());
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

		return enrichDto(saved, true, currentUserId);
	}

	@Transactional
	public EquipmentBorrowResponseDto cancelBorrow(Long orgId, Long borrowId, Long currentUserId) {
		workflow.borrow(orgId, borrowId);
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
					GlobalException.Type.CONFLICT,
					"Trạng thái phiếu đã thay đổi hoặc không cho phép thao tác này."
			);
		}

		if (!isManager && borrow.getStatus() == EquipmentBorrow.Status.APPROVED && !clock.instant().isBefore(borrow.getStartAt())) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Đã đến giờ nhận, chỉ quản lý mới có thể hủy phiếu."
			);
		}

		if (!borrow.getEndAt().isAfter(clock.instant()))
			throw WorkflowGuard.conflict("Phiếu đã hết hạn.");
		Map<String, Object> oldSnap = snapshotBorrow(borrow);
		User actor = userService.findByIdOrThrow(currentUserId);
		borrow.setCancelReason(isCreator ? "Người tạo hủy phiếu" : "Quản lý hủy phiếu");
		borrow.setStatus(EquipmentBorrow.Status.CANCELLED);
		borrow.setActor(actor);
		borrow.setActedAt(clock.instant());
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

		return enrichDto(saved, isManager, currentUserId);
	}

	@Transactional
	public EquipmentBorrowResponseDto handOverBorrow(Long orgId, Long borrowId, Long currentUserId) {
		workflow.borrow(orgId, borrowId);
		organizationService.throwIfNotExistsById(orgId);
		EquipmentBorrow borrow = findByIdAndOrgIdOrThrow(borrowId, orgId);
		Equipment equipment = borrow.getEquipment();
		Laboratory laboratory = equipment.getLaboratory();

		laboratoryManagerService.requireLabOrOrgManager(orgId, laboratory.getId(), currentUserId);

		if (borrow.getStatus() != EquipmentBorrow.Status.APPROVED) {
			throw new GlobalException(
					GlobalException.Type.CONFLICT,
					"Trạng thái phiếu đã thay đổi hoặc không cho phép thao tác này."
			);
		}
		if (laboratory.getStatus() != Laboratory.Status.ACTIVE) {
			throw new GlobalException(
					GlobalException.Type.CONFLICT,
					"Phòng đang tạm ngưng hoạt động."
			);
		}
		Instant now = clock.instant();
		if (now.isBefore(borrow.getStartAt()))
			throw WorkflowGuard.conflict("Chưa đến giờ nhận.");
		if (!borrow.getEndAt().isAfter(now)) {
			throw new GlobalException(
					GlobalException.Type.CONFLICT,
					"Phiếu đã hết hạn."
			);
		}

		if (equipment.getUsableQuantity() <= 0
				|| equipment.getStatus() == Equipment.Status.MAINTENANCE
				|| equipment.getStatus() == Equipment.Status.BROKEN) {
			throw new GlobalException(
					GlobalException.Type.CONFLICT,
					"Trạng thái thiết bị hiện tại không cho phép thao tác này."
			);
		}

		long currentlyHeld = equipmentBorrowRepository.sumQuantityByEquipmentIdAndStatusIn(equipment.getId(), HELD_STATUSES);
		if (equipment.getTrackingType() == Equipment.TrackingType.INDIVIDUAL) {
			if (equipment.getStatus() != Equipment.Status.AVAILABLE || currentlyHeld > 0) {
				throw new GlobalException(
						GlobalException.Type.CONFLICT,
						"Thiết bị chưa sẵn sàng để bàn giao."
				);
			}
		} else {
			long physicalAvailable = equipment.getUsableQuantity() - currentlyHeld;
			if (physicalAvailable < borrow.getQuantity()) {
				throw new GlobalException(
						GlobalException.Type.CONFLICT,
						"Không đủ thiết bị để bàn giao."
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

		return enrichDto(saved, true, currentUserId);
	}

	@Transactional
	public EquipmentBorrowResponseDto returnBorrow(
			Long orgId,
			Long borrowId,
			ReturnEquipmentBorrowRequestDto request,
			Long currentUserId
	) {
		workflow.borrow(orgId, borrowId);
		organizationService.throwIfNotExistsById(orgId);
		EquipmentBorrow borrow = findByIdAndOrgIdOrThrow(borrowId, orgId);
		Equipment equipment = borrow.getEquipment();
		Laboratory laboratory = equipment.getLaboratory();

		laboratoryManagerService.requireLabOrOrgManager(orgId, laboratory.getId(), currentUserId);

		if (borrow.getStatus() != EquipmentBorrow.Status.HANDED_OVER && borrow.getStatus() != EquipmentBorrow.Status.OVERDUE) {
			throw new GlobalException(
					GlobalException.Type.CONFLICT,
					"Trạng thái phiếu đã thay đổi hoặc không cho phép thao tác này."
			);
		}

		Equipment.Status nextEquipmentStatus = request != null ? request.getEquipmentStatus() : null;
		if (nextEquipmentStatus == Equipment.Status.BORROWED) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Không thể chọn trạng thái đang mượn khi trả thiết bị."
			);
		}

		Map<String, Object> oldSnap = snapshotBorrow(borrow);
		Instant now = clock.instant();
		User actor = userService.findByIdOrThrow(currentUserId);

		borrow.setStatus(EquipmentBorrow.Status.RETURNED);
		borrow.setReturnedAt(now);
		borrow.setActor(actor);
		borrow.setActedAt(now);
		EquipmentBorrow saved = equipmentBorrowRepository.save(borrow);

		int previousUsable = equipment.getUsableQuantity();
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
							"Số lượng bảo trì và hư hỏng không được âm."
					);
				}
				if ((long) addedMaint + addedBroken > borrow.getQuantity()) {
					throw new GlobalException(
							GlobalException.Type.INVALID_REQUEST,
							"Tổng số thiết bị bảo trì và hư hỏng vượt quá số lượng mượn."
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
						"Số lượng phân bổ vượt quá tổng số thiết bị."
				);
			}
			equipment.setMaintenanceQuantity(nextMaint);
			equipment.setBrokenQuantity(nextBroken);
			equipment.syncStatusFromQuantities(remainingHeld);
			equipmentRepository.save(equipment);
		}

		if (equipment.getUsableQuantity() < previousUsable) workflow.reconcile(equipment, currentUserId);
		notificationService.notify(
				borrow.getCreator(),
				"BORROW_RETURNED",
				"Thiết bị \"" + equipment.getName() + "\" đã được xác nhận hoàn trả",
				"EQUIPMENT_BORROW",
				saved.getId()
		);

		var returned = snapshotBorrow(saved);
		int maintenance = equipment.getSafeMaintenanceQuantity() - (int) oldSnap.get("maintenance_quantity");
		int broken = equipment.getSafeBrokenQuantity() - (int) oldSnap.get("broken_quantity");
		returned.put("returned_maintenance", maintenance);
		returned.put("returned_broken", broken);
		returned.put("returned_good", borrow.getQuantity() - maintenance - broken);
		auditLogService.record(
				laboratory.getOrganization(),
				laboratory,
				actor,
				"BORROW_RETURNED",
				"EQUIPMENT_BORROW",
				saved.getId(),
				oldSnap,
				returned
		);

		return enrichDto(saved, true, currentUserId);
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

		Capacity capacity = Capacity.from(clock.instant(), blocking, excludeBorrowId);
		int usable = equipment.getUsableQuantity();
		if (excludeBorrowId == null && capacity.availableNow(usable) == 0)
			throw WorkflowGuard.conflict("Hiện không còn thiết bị sẵn sàng để mượn.");
		int available = capacity.available(usable, startAt, endAt);
		if (available < requestedQty)
			throw WorkflowGuard.conflict("Khung giờ này chỉ còn " + available + " thiết bị khả dụng.");
	}

	public record Availability(int total_quantity, int usable_quantity, int available_now,
			int available_in_window, boolean can_request) {}

	@Transactional(readOnly = true)
	public Availability availability(Long orgId, Long equipmentId, Instant start, Instant end, Long userId) {
		if (!organizationUserService.isUserInOrganization(orgId, userId))
			throw new GlobalException(GlobalException.Type.FORBIDDEN);
		Instant now = clock.instant();
		var windowRange = ReservationWindow.validate(start, end, now);
		Equipment eq = equipmentService.findByIdAndOrganizationIdOrThrow(equipmentId, orgId);
		Capacity capacity = Capacity.from(now,
				equipmentBorrowRepository.findAllByEquipmentIdAndStatusIn(equipmentId, RESERVING_STATUSES), null);
		int usable = eq.getUsableQuantity();
		int current = capacity.availableNow(usable);
		int window = capacity.available(usable, windowRange.start(), windowRange.end());
		boolean allowed = eq.getLaboratory().getStatus() == Laboratory.Status.ACTIVE &&
				eq.getStatus() == Equipment.Status.AVAILABLE && current > 0 && window > 0;
		return new Availability(eq.getQuantity(), usable, current, window, allowed);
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
			recipients = organizationUserRepository
					.findAllByOrganizationIdAndRoleIn(
							orgId,
							List.of(OrganizationUser.Role.OWNER, OrganizationUser.Role.ORGANIZATION_MANAGER)
					)
					.stream()
					.map(OrganizationUser::getUser)
					.filter(u -> !Objects.equals(u.getId(), excludeUserId))
					.collect(Collectors.toList());
		}

		notificationService.notifyUsers(recipients, type, content, "EQUIPMENT_BORROW", refId);
	}

	private EquipmentBorrowResponseDto enrichDto(EquipmentBorrow borrow, Long orgId, Long currentUserId) {
		boolean canManage = laboratoryManagerService.isLabOrOrgManager(
				orgId,
				borrow.getEquipment().getLaboratory().getId(),
				currentUserId
		);
		return enrichDto(borrow, canManage, currentUserId);
	}

	private EquipmentBorrowResponseDto enrichDto(EquipmentBorrow borrow, boolean canManage, Long currentUserId) {
		EquipmentBorrowResponseDto dto = equipmentBorrowMapper.toDto(borrow);
		dto.setCanManage(canManage);
		setActions(dto, borrow, currentUserId, commitments(List.of(borrow)).getOrDefault(borrow.getEquipment().getId(), List.of()));
		return dto;
	}

	private List<EquipmentBorrowResponseDto> enrichDtoList(
			List<EquipmentBorrow> borrows,
			boolean isOrgManager,
			boolean isLabManager,
			Set<Long> managedLabIds,
			Long currentUserId
	) {
		if (borrows.isEmpty()) {
			return Collections.emptyList();
		}
		var commitments = commitments(borrows);
		return borrows.stream().map(b -> {
			EquipmentBorrowResponseDto dto = equipmentBorrowMapper.toDto(b);
			dto.setCanManage(isOrgManager || (isLabManager && managedLabIds.contains(b.getEquipment().getLaboratory().getId())));
			setActions(dto, b, currentUserId, commitments.getOrDefault(b.getEquipment().getId(), List.of()));
			return dto;
		}).toList();
	}

	private Map<String, Object> snapshotBorrow(EquipmentBorrow borrow) {
		Map<String, Object> map = new HashMap<>();
		map.put("equipment_id", borrow.getEquipment().getId());
		map.put("maintenance_quantity", borrow.getEquipment().getSafeMaintenanceQuantity());
		map.put("broken_quantity", borrow.getEquipment().getSafeBrokenQuantity());
		if (borrow.getHandedOverAt() != null) map.put("handed_over_at", borrow.getHandedOverAt().toString());
		if (borrow.getReturnedAt() != null) map.put("returned_at", borrow.getReturnedAt().toString());
		map.put("quantity", borrow.getQuantity());
		map.put("status", borrow.getStatus().name());
		map.put("start_at", borrow.getStartAt() != null ? borrow.getStartAt().toString() : null);
		map.put("end_at", borrow.getEndAt() != null ? borrow.getEndAt().toString() : null);
		if (borrow.getCancelReason() != null) map.put("cancel_reason", borrow.getCancelReason());
		if (borrow.getRejectReason() != null) {
			map.put("reject_reason", borrow.getRejectReason());
		}
		return map;
	}

	private Map<Long, List<EquipmentBorrow>> commitments(List<EquipmentBorrow> rows) {
		var ids = rows.stream()
				.filter(b -> b.getStatus() == EquipmentBorrow.Status.APPROVED || b.getStatus() == EquipmentBorrow.Status.PENDING)
				.map(b -> b.getEquipment().getId()).distinct().toList();
		if (ids.isEmpty()) return Map.of();
		return equipmentBorrowRepository.findAllByEquipmentIdInAndStatusIn(ids, COMMITTED_STATUSES)
				.stream().collect(Collectors.groupingBy(b -> b.getEquipment().getId()));
	}

	private void setActions(EquipmentBorrowResponseDto dto, EquipmentBorrow b, Long userId, List<EquipmentBorrow> committed) {
		Instant now = clock.instant();
		boolean manager = Boolean.TRUE.equals(dto.getCanManage());
		boolean creator = b.getCreator().getId().equals(userId);
		boolean active = b.getEquipment().getLaboratory().getStatus() == Laboratory.Status.ACTIVE && b.getEquipment().getUsableQuantity() >= b.getQuantity();
		var actions = new java.util.ArrayList<String>();
		if (b.getStatus() == EquipmentBorrow.Status.HANDED_OVER && !now.isBefore(b.getEndAt()))
			dto.setStatus(EquipmentBorrow.Status.OVERDUE);
		switch (b.getStatus()) {
			case PENDING, APPROVED -> {
				boolean pending = b.getStatus() == EquipmentBorrow.Status.PENDING;
				boolean started = !now.isBefore(b.getStartAt());
				if (!now.isBefore(b.getEndAt())) dto.setStatus(EquipmentBorrow.Status.EXPIRED);
				else {
					if (manager || (creator && (pending || !started))) actions.add("CANCEL");
					if (manager && pending) actions.add("REJECT");
					if (manager && active) {
						var capacity = Capacity.from(now, committed, b.getId());
						int usable = b.getEquipment().getUsableQuantity();
						if (pending && (!started || b.getEquipment().getStatus() != Equipment.Status.BORROWED)
								&& capacity.available(usable, b.getStartAt(), b.getEndAt()) >= b.getQuantity())
							actions.add("APPROVE");
						if (!pending && started && capacity.availableNow(usable) >= b.getQuantity())
							actions.add("HAND_OVER");
					}
				}
			}
			case HANDED_OVER, OVERDUE -> {
				if (manager) actions.add("RETURN");
			}
			default -> { }
		}
		dto.setAllowedActions(actions);
	}

	private Set<EquipmentBorrow.Status> collectStatuses(
			EquipmentBorrow.Status single,
			List<EquipmentBorrow.Status> multiple
	) {
		EnumSet<EquipmentBorrow.Status> result = EnumSet.noneOf(EquipmentBorrow.Status.class);
		if (single != null) {
			result.add(single);
		}
		if (multiple != null) {
			for (EquipmentBorrow.Status s : multiple) {
				if (s != null) {
					result.add(s);
				}
			}
		}
		return result;
	}

	private Predicate buildEffectiveStatusPredicate(
			Root<EquipmentBorrow> root,
			CriteriaBuilder cb,
			Set<EquipmentBorrow.Status> statuses,
			Instant now
	) {
		List<Predicate> options = new ArrayList<>(statuses.size());
		for (EquipmentBorrow.Status s : statuses) {
			switch (s) {
				case PENDING -> options.add(cb.and(
						cb.equal(root.get("status"), EquipmentBorrow.Status.PENDING),
						cb.greaterThan(root.get("endAt"), now)
				));
				case APPROVED -> options.add(cb.and(
						cb.equal(root.get("status"), EquipmentBorrow.Status.APPROVED),
						cb.greaterThan(root.get("endAt"), now)
				));
				case HANDED_OVER -> options.add(cb.and(
						cb.equal(root.get("status"), EquipmentBorrow.Status.HANDED_OVER),
						cb.greaterThan(root.get("endAt"), now)
				));
				case EXPIRED -> options.add(cb.or(
						cb.equal(root.get("status"), EquipmentBorrow.Status.EXPIRED),
						cb.and(
								root.get("status").in(EquipmentBorrow.Status.PENDING, EquipmentBorrow.Status.APPROVED),
								cb.lessThanOrEqualTo(root.get("endAt"), now)
						)
				));
				case OVERDUE -> options.add(cb.or(
						cb.equal(root.get("status"), EquipmentBorrow.Status.OVERDUE),
						cb.and(
								cb.equal(root.get("status"), EquipmentBorrow.Status.HANDED_OVER),
								cb.lessThanOrEqualTo(root.get("endAt"), now)
						)
				));
				default -> options.add(cb.equal(root.get("status"), s));
			}
		}
		return cb.or(options.toArray(new Predicate[0]));
	}
}
