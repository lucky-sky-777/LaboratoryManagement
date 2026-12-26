package com.thienbao.laboratorymanagement.backend.domain.laboratory_booking.service;

import com.thienbao.laboratorymanagement.backend.common.dto.PageResponseDto;
import com.thienbao.laboratorymanagement.backend.common.util.PaginationUtils;
import com.thienbao.laboratorymanagement.backend.domain.workflow.WorkflowGuard;
import com.thienbao.laboratorymanagement.backend.domain.workflow.ReservationWindow;
import java.time.Clock;
import com.thienbao.laboratorymanagement.backend.common.exception.entity.GlobalException;
import com.thienbao.laboratorymanagement.backend.domain.audit_log.service.AuditLogService;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.entity.User;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.service.UserService;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.entity.Laboratory;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.service.LaboratoryService;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_booking.dto.CreateLaboratoryBookingRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_booking.dto.LaboratoryBookingResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_booking.dto.RejectLaboratoryBookingRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_booking.entity.LaboratoryBooking;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_booking.mapper.LaboratoryBookingMapper;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_booking.repository.LaboratoryBookingRepository;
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
public class LaboratoryBookingService {

	private static final Set<String> ALLOWED_SORTS = Set.of("createdAt", "startAt", "endAt", "id");

	WorkflowGuard workflow;
	Clock clock;

	private static final List<LaboratoryBooking.Status> RESERVING_STATUSES = List.of(
			LaboratoryBooking.Status.PENDING,
			LaboratoryBooking.Status.APPROVED,
			LaboratoryBooking.Status.IN_USE
	);

	private static final List<LaboratoryBooking.Status> COMMITTED_STATUSES = List.of(
			LaboratoryBooking.Status.APPROVED,
			LaboratoryBooking.Status.IN_USE
	);

	private static final List<LaboratoryBooking.Status> IN_USE_STATUSES = List.of(
			LaboratoryBooking.Status.IN_USE
	);


	LaboratoryBookingRepository laboratoryBookingRepository;
	LaboratoryService laboratoryService;
	OrganizationService organizationService;
	OrganizationUserService organizationUserService;
	OrganizationUserRepository organizationUserRepository;
	LaboratoryManagerService laboratoryManagerService;
	LaboratoryManagerRepository laboratoryManagerRepository;
	UserService userService;
	NotificationService notificationService;
	AuditLogService auditLogService;
	LaboratoryBookingMapper laboratoryBookingMapper;

	@Transactional
	public LaboratoryBookingResponseDto createBooking(
			Long orgId,
			Long labId,
			CreateLaboratoryBookingRequestDto request,
			Long currentUserId
	) {
		workflow.lab(orgId, labId);
		organizationService.throwIfNotExistsById(orgId);
		if (!organizationUserService.isUserInOrganization(orgId, currentUserId)) {
			throw new GlobalException(
					GlobalException.Type.FORBIDDEN,
					"Bạn cần là thành viên tổ chức để thực hiện thao tác này."
			);
		}

		Laboratory laboratory = laboratoryService.findByIdAndOrganizationIdOrThrow(labId, orgId);
		if (laboratory.getStatus() != Laboratory.Status.ACTIVE) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Phòng đang tạm ngưng hoạt động."
			);
		}

		if (request == null) throw new GlobalException(GlobalException.Type.INVALID_REQUEST);
		var window = ReservationWindow.validate(request.getStartAt(), request.getEndAt(), clock.instant());

		validateNoScheduleConflict(laboratory.getId(), window.start(), window.end(), null, RESERVING_STATUSES);

		User creator = userService.findByIdOrThrow(currentUserId);
		LaboratoryBooking booking = LaboratoryBooking.create(
				laboratory,
				creator,
				window.start(),
				window.end()
		);
		LaboratoryBooking saved = laboratoryBookingRepository.save(booking);

		notifyLabOrOrgManagers(
				orgId,
				laboratory.getId(),
				currentUserId,
				"BOOKING_REQUESTED",
				(creator.getDisplayName() != null ? creator.getDisplayName() : creator.getUsername())
						+ " đã gửi yêu cầu đăng ký sử dụng phòng \"" + laboratory.getName() + "\"",
				saved.getId()
		);

		auditLogService.record(
				laboratory.getOrganization(),
				laboratory,
				creator,
				"BOOKING_CREATED",
				"LABORATORY_BOOKING",
				saved.getId(),
				null,
				snapshotBooking(saved)
		);

		return enrichDto(saved, orgId, currentUserId);
	}

	@Transactional(readOnly = true)
	public PageResponseDto<LaboratoryBookingResponseDto> getOrganizationBookings(
			Long orgId,
			Long labId,
			LaboratoryBooking.Status status,
			List<LaboratoryBooking.Status> statuses,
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
		Set<LaboratoryBooking.Status> targetStatuses = collectStatuses(status, statuses);

		Specification<LaboratoryBooking> spec = (root, query, cb) -> {
			List<Predicate> predicates = new ArrayList<>();
			Join<Object, Object> labJoin = root.join("laboratory", JoinType.INNER);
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
			if (!targetStatuses.isEmpty()) {
				predicates.add(buildEffectiveStatusPredicate(root, cb, targetStatuses, now));
			}
			if (likePattern != null) {
				Join<Object, Object> creatorJoin = root.join("creator", JoinType.INNER);
				predicates.add(cb.or(
						cb.like(cb.lower(cb.coalesce(labJoin.get("name"), "")), likePattern, '\\'),
						cb.like(cb.lower(cb.coalesce(labJoin.get("location"), "")), likePattern, '\\'),
						cb.like(cb.lower(cb.coalesce(creatorJoin.get("displayName"), "")), likePattern, '\\'),
						cb.like(cb.lower(cb.coalesce(creatorJoin.get("username"), "")), likePattern, '\\')
				));
			}
			return cb.and(predicates.toArray(new Predicate[0]));
		};

		Page<LaboratoryBooking> page = laboratoryBookingRepository.findAll(spec, normalized);
		return PageResponseDto.of(
				page,
				enrichDtoList(page.getContent(), isOrgManager, isLabManager, managedLabIds, currentUserId)
		);
	}

	@Transactional(readOnly = true)
	public PageResponseDto<LaboratoryBookingResponseDto> getLaboratorySchedule(
			Long orgId,
			Long labId,
			Long currentUserId,
			Pageable pageable
	) {
		organizationService.throwIfNotExistsById(orgId);
		if (!organizationUserService.isUserInOrganization(orgId, currentUserId)) {
			throw new GlobalException(
					GlobalException.Type.FORBIDDEN,
					"Bạn cần là thành viên tổ chức để thực hiện thao tác này."
			);
		}
		laboratoryService.findByIdAndOrganizationIdOrThrow(labId, orgId);

		Pageable normalized = PaginationUtils.normalize(
				pageable,
				20,
				PaginationUtils.MAX_SIZE,
				Sort.by(Sort.Direction.ASC, "startAt"),
				ALLOWED_SORTS
		);
		Instant now = clock.instant();

		Specification<LaboratoryBooking> spec = (root, query, cb) -> cb.and(
				cb.equal(root.get("laboratory").get("id"), labId),
				cb.or(
						cb.equal(root.get("status"), LaboratoryBooking.Status.IN_USE),
						cb.and(
								root.get("status").in(LaboratoryBooking.Status.PENDING, LaboratoryBooking.Status.APPROVED),
								cb.greaterThan(root.get("endAt"), now)
						)
				)
		);

		Page<LaboratoryBooking> page = laboratoryBookingRepository.findAll(spec, normalized);
		return PageResponseDto.of(page, enrichDtoList(page.getContent(), orgId, currentUserId));
	}

	@Transactional(readOnly = true)
	public PageResponseDto<LaboratoryBookingResponseDto> getMyBookingsAcrossOrgs(
			LaboratoryBooking.Status status,
			List<LaboratoryBooking.Status> statuses,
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
		Set<LaboratoryBooking.Status> targetStatuses = collectStatuses(status, statuses);

		Specification<LaboratoryBooking> spec = (root, query, cb) -> {
			List<Predicate> predicates = new ArrayList<>();
			predicates.add(cb.equal(root.get("creator").get("id"), currentUserId));

			if (!targetStatuses.isEmpty()) {
				predicates.add(buildEffectiveStatusPredicate(root, cb, targetStatuses, now));
			}
			if (likePattern != null) {
				Join<Object, Object> labJoin = root.join("laboratory", JoinType.INNER);
				Join<Object, Object> orgJoin = labJoin.join("organization", JoinType.INNER);
				predicates.add(cb.or(
						cb.like(cb.lower(cb.coalesce(labJoin.get("name"), "")), likePattern, '\\'),
						cb.like(cb.lower(cb.coalesce(labJoin.get("location"), "")), likePattern, '\\'),
						cb.like(cb.lower(cb.coalesce(orgJoin.get("name"), "")), likePattern, '\\')
				));
			}
			return cb.and(predicates.toArray(new Predicate[0]));
		};

		Page<LaboratoryBooking> page = laboratoryBookingRepository.findAll(spec, normalized);
		List<LaboratoryBooking> bookings = page.getContent();
		if (bookings.isEmpty()) {
			return PageResponseDto.of(page, Collections.emptyList());
		}

		Map<Long, OrganizationUser.Role> roleByOrgId = new HashMap<>();
		for (OrganizationUser membership : organizationUserRepository.findAllByUserId(currentUserId)) {
			roleByOrgId.put(membership.getOrganization().getId(), membership.getRole());
		}
		Set<Long> managedLabIds = laboratoryManagerRepository.findAllManagedLaboratoryIdsByUserId(currentUserId);

		var commitments = commitments(bookings);
		List<LaboratoryBookingResponseDto> dtos = bookings.stream()
				.map(b -> {
					LaboratoryBookingResponseDto dto = laboratoryBookingMapper.toDto(b);
					Long orgId = b.getLaboratory().getOrganization().getId();
					Long labId = b.getLaboratory().getId();
					OrganizationUser.Role role = roleByOrgId.get(orgId);
					boolean canManage = OrganizationUser.Role.OWNER.equals(role)
							|| OrganizationUser.Role.ORGANIZATION_MANAGER.equals(role)
							|| (OrganizationUser.Role.LABORATORY_MANAGER.equals(role) && managedLabIds.contains(labId));
					dto.setCanManage(canManage);
					setActions(dto, b, currentUserId, commitments.getOrDefault(b.getLaboratory().getId(), List.of()));
					return dto;
				})
				.toList();
		return PageResponseDto.of(page, dtos);
	}

	@Transactional(readOnly = true)
	public LaboratoryBookingResponseDto getBookingById(Long orgId, Long bookingId, Long currentUserId) {
		organizationService.throwIfNotExistsById(orgId);
		if (!organizationUserService.isUserInOrganization(orgId, currentUserId)) {
			throw new GlobalException(GlobalException.Type.FORBIDDEN, "You must be a member of this organization");
		}
		LaboratoryBooking booking = findByIdAndOrgIdOrThrow(bookingId, orgId);
		boolean isCreator = booking.getCreator().getId().equals(currentUserId);
		boolean isManager = laboratoryManagerService.isLabOrOrgManager(
				orgId,
				booking.getLaboratory().getId(),
				currentUserId
		);
		if (!isCreator && !isManager) {
			throw new GlobalException(GlobalException.Type.FORBIDDEN, "You do not have permission to view this booking");
		}
		return enrichDto(booking, isManager, currentUserId);
	}

	@Transactional
	public LaboratoryBookingResponseDto approveBooking(Long orgId, Long bookingId, Long currentUserId) {
		workflow.booking(orgId, bookingId);
		organizationService.throwIfNotExistsById(orgId);
		LaboratoryBooking booking = findByIdAndOrgIdOrThrow(bookingId, orgId);
		Laboratory laboratory = booking.getLaboratory();

		laboratoryManagerService.requireLabOrOrgManager(orgId, laboratory.getId(), currentUserId);

		if (booking.getStatus() != LaboratoryBooking.Status.PENDING) {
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
		if (!booking.getEndAt().isAfter(now)) {
			throw new GlobalException(
					GlobalException.Type.CONFLICT,
					"Phiếu đã hết hạn."
			);
		}

		validateNoScheduleConflict(laboratory.getId(), booking.getStartAt(), booking.getEndAt(), booking.getId(), COMMITTED_STATUSES);

		Map<String, Object> oldSnap = snapshotBooking(booking);
		User actor = userService.findByIdOrThrow(currentUserId);
		booking.setStatus(LaboratoryBooking.Status.APPROVED);
		booking.setActor(actor);
		booking.setActedAt(now);
		LaboratoryBooking saved = laboratoryBookingRepository.save(booking);

		notificationService.notify(
				booking.getCreator(),
				"BOOKING_APPROVED",
				"Yêu cầu đăng ký sử dụng phòng \"" + laboratory.getName() + "\" đã được phê duyệt",
				"LABORATORY_BOOKING",
				saved.getId()
		);

		auditLogService.record(
				laboratory.getOrganization(),
				laboratory,
				actor,
				"BOOKING_APPROVED",
				"LABORATORY_BOOKING",
				saved.getId(),
				oldSnap,
				snapshotBooking(saved)
		);

		return enrichDto(saved, true, currentUserId);
	}

	@Transactional
	public LaboratoryBookingResponseDto rejectBooking(
			Long orgId,
			Long bookingId,
			RejectLaboratoryBookingRequestDto request,
			Long currentUserId
	) {
		workflow.booking(orgId, bookingId);
		organizationService.throwIfNotExistsById(orgId);
		LaboratoryBooking booking = findByIdAndOrgIdOrThrow(bookingId, orgId);
		Laboratory laboratory = booking.getLaboratory();

		laboratoryManagerService.requireLabOrOrgManager(orgId, laboratory.getId(), currentUserId);

		if (booking.getStatus() != LaboratoryBooking.Status.PENDING) {
			throw new GlobalException(
					GlobalException.Type.CONFLICT,
					"Trạng thái phiếu đã thay đổi hoặc không cho phép thao tác này."
			);
		}

		if (!booking.getEndAt().isAfter(clock.instant()))
			throw WorkflowGuard.conflict("Phiếu đã hết hạn.");
		Map<String, Object> oldSnap = snapshotBooking(booking);
		User actor = userService.findByIdOrThrow(currentUserId);
		String reason = (request != null && request.getRejectReason() != null && !request.getRejectReason().isBlank())
				? request.getRejectReason().trim()
				: null;

		if (reason == null)
			throw new GlobalException(GlobalException.Type.INVALID_REQUEST, "Vui lòng nhập lý do từ chối.");
		booking.setStatus(LaboratoryBooking.Status.REJECTED);
		booking.setActor(actor);
		booking.setActedAt(clock.instant());
		booking.setRejectReason(reason);
		LaboratoryBooking saved = laboratoryBookingRepository.save(booking);

		notificationService.notify(
				booking.getCreator(),
				"BOOKING_REJECTED",
				"Yêu cầu đăng ký sử dụng phòng \"" + laboratory.getName() + "\" đã bị từ chối"
						+ (reason != null ? ": " + reason : ""),
				"LABORATORY_BOOKING",
				saved.getId()
		);

		auditLogService.record(
				laboratory.getOrganization(),
				laboratory,
				actor,
				"BOOKING_REJECTED",
				"LABORATORY_BOOKING",
				saved.getId(),
				oldSnap,
				snapshotBooking(saved)
		);

		return enrichDto(saved, true, currentUserId);
	}

	@Transactional
	public LaboratoryBookingResponseDto cancelBooking(Long orgId, Long bookingId, Long currentUserId) {
		workflow.booking(orgId, bookingId);
		organizationService.throwIfNotExistsById(orgId);
		LaboratoryBooking booking = findByIdAndOrgIdOrThrow(bookingId, orgId);
		Laboratory laboratory = booking.getLaboratory();

		boolean isManager = laboratoryManagerService.isLabOrOrgManager(orgId, laboratory.getId(), currentUserId);
		boolean isCreator = booking.getCreator().getId().equals(currentUserId);

		if (!isManager && !isCreator) {
			throw new GlobalException(GlobalException.Type.FORBIDDEN, "You cannot cancel this booking");
		}

		if (booking.getStatus() != LaboratoryBooking.Status.PENDING
				&& booking.getStatus() != LaboratoryBooking.Status.APPROVED) {
			throw new GlobalException(
					GlobalException.Type.CONFLICT,
					"Trạng thái phiếu đã thay đổi hoặc không cho phép thao tác này."
			);
		}

		if (!isManager
				&& booking.getStatus() == LaboratoryBooking.Status.APPROVED
				&& !clock.instant().isBefore(booking.getStartAt())) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Đã đến giờ nhận, chỉ quản lý mới có thể hủy phiếu."
			);
		}

		if (!booking.getEndAt().isAfter(clock.instant()))
			throw WorkflowGuard.conflict("Phiếu đã hết hạn.");
		Map<String, Object> oldSnap = snapshotBooking(booking);
		User actor = userService.findByIdOrThrow(currentUserId);
		booking.setCancelReason(isCreator ? "Người tạo hủy phiếu" : "Quản lý hủy phiếu");
		booking.setStatus(LaboratoryBooking.Status.CANCELLED);
		booking.setActor(actor);
		booking.setActedAt(clock.instant());
		LaboratoryBooking saved = laboratoryBookingRepository.save(booking);

		if (isManager && !isCreator) {
			notificationService.notify(
					booking.getCreator(),
					"BOOKING_CANCELLED",
					"Đăng ký sử dụng phòng \"" + laboratory.getName() + "\" đã bị hủy bởi quản lý",
					"LABORATORY_BOOKING",
					saved.getId()
			);
		}

		auditLogService.record(
				laboratory.getOrganization(),
				laboratory,
				actor,
				"BOOKING_CANCELLED",
				"LABORATORY_BOOKING",
				saved.getId(),
				oldSnap,
				snapshotBooking(saved)
		);

		return enrichDto(saved, isManager, currentUserId);
	}

	@Transactional
	public LaboratoryBookingResponseDto checkInBooking(Long orgId, Long bookingId, Long currentUserId) {
		workflow.booking(orgId, bookingId);
		organizationService.throwIfNotExistsById(orgId);
		LaboratoryBooking booking = findByIdAndOrgIdOrThrow(bookingId, orgId);
		Laboratory laboratory = booking.getLaboratory();

		laboratoryManagerService.requireLabOrOrgManager(orgId, laboratory.getId(), currentUserId);

		if (booking.getStatus() != LaboratoryBooking.Status.APPROVED) {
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
		if (now.isBefore(booking.getStartAt()))
			throw WorkflowGuard.conflict("Chưa đến giờ nhận.");
		if (!booking.getEndAt().isAfter(now)) {
			throw new GlobalException(
					GlobalException.Type.CONFLICT,
					"Phiếu đã hết hạn."
			);
		}
		long inUseCount = laboratoryBookingRepository.countByLaboratoryIdAndStatusIn(
				laboratory.getId(),
				IN_USE_STATUSES
		);
		if (inUseCount > 0) {
			throw new GlobalException(
					GlobalException.Type.CONFLICT,
					"Phòng vẫn đang được sử dụng."
			);
		}

		Map<String, Object> oldSnap = snapshotBooking(booking);
		User actor = userService.findByIdOrThrow(currentUserId);
		booking.setStatus(LaboratoryBooking.Status.IN_USE);
		booking.setStartedAt(now);
		booking.setActor(actor);
		booking.setActedAt(now);
		LaboratoryBooking saved = laboratoryBookingRepository.save(booking);

		notificationService.notify(
				booking.getCreator(),
				"BOOKING_STARTED",
				"Phòng \"" + laboratory.getName() + "\" đã được xác nhận nhận phòng",
				"LABORATORY_BOOKING",
				saved.getId()
		);

		auditLogService.record(
				laboratory.getOrganization(),
				laboratory,
				actor,
				"BOOKING_STARTED",
				"LABORATORY_BOOKING",
				saved.getId(),
				oldSnap,
				snapshotBooking(saved)
		);

		return enrichDto(saved, true, currentUserId);
	}

	@Transactional
	public LaboratoryBookingResponseDto checkOutBooking(Long orgId, Long bookingId, Long currentUserId) {
		workflow.booking(orgId, bookingId);
		organizationService.throwIfNotExistsById(orgId);
		LaboratoryBooking booking = findByIdAndOrgIdOrThrow(bookingId, orgId);
		Laboratory laboratory = booking.getLaboratory();

		laboratoryManagerService.requireLabOrOrgManager(orgId, laboratory.getId(), currentUserId);

		if (booking.getStatus() != LaboratoryBooking.Status.IN_USE) {
			throw new GlobalException(
					GlobalException.Type.CONFLICT,
					"Trạng thái phiếu đã thay đổi hoặc không cho phép thao tác này."
			);
		}

		Map<String, Object> oldSnap = snapshotBooking(booking);
		Instant now = clock.instant();
		User actor = userService.findByIdOrThrow(currentUserId);

		booking.setStatus(LaboratoryBooking.Status.COMPLETED);
		booking.setFinishedAt(now);
		booking.setActor(actor);
		booking.setActedAt(now);
		LaboratoryBooking saved = laboratoryBookingRepository.save(booking);

		notificationService.notify(
				booking.getCreator(),
				"BOOKING_COMPLETED",
				"Phòng \"" + laboratory.getName() + "\" đã được xác nhận trả phòng",
				"LABORATORY_BOOKING",
				saved.getId()
		);

		auditLogService.record(
				laboratory.getOrganization(),
				laboratory,
				actor,
				"BOOKING_COMPLETED",
				"LABORATORY_BOOKING",
				saved.getId(),
				oldSnap,
				snapshotBooking(saved)
		);

		return enrichDto(saved, true, currentUserId);
	}

	private void validateNoScheduleConflict(
			Long laboratoryId,
			Instant startAt,
			Instant endAt,
			Long excludeBookingId,
			List<LaboratoryBooking.Status> blockingStatuses
	) {
		List<LaboratoryBooking> existingList = laboratoryBookingRepository
				.findAllByLaboratoryIdAndStatusIn(laboratoryId, blockingStatuses);

		if (hasConflict(existingList, startAt, endAt, excludeBookingId, clock.instant()))
			throw WorkflowGuard.conflict("Phòng đang sử dụng hoặc có lịch trùng trong khung giờ này.");
	}

	private static boolean hasConflict(List<LaboratoryBooking> rows, Instant start, Instant end, Long exclude, Instant now) {
		for (var other : rows) {
			if (exclude != null && exclude.equals(other.getId())) continue;
			boolean overlaps = other.getStartAt().isBefore(end) && other.getEndAt().isAfter(start);
			if (other.getStatus() == LaboratoryBooking.Status.IN_USE) {
				if (overlaps || !other.getEndAt().isAfter(now) || !start.isAfter(now)) return true;
			} else if (other.getEndAt().isAfter(now) && overlaps) return true;
		}
		return false;
	}

	private LaboratoryBooking findByIdAndOrgIdOrThrow(Long bookingId, Long orgId) {
		return laboratoryBookingRepository.findByIdAndLaboratoryOrganizationId(bookingId, orgId)
				.orElseThrow(() -> new GlobalException(
						GlobalException.Type.NOT_FOUND,
						"Laboratory booking not found with ID: " + bookingId + " in organization ID: " + orgId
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

		notificationService.notifyUsers(recipients, type, content, "LABORATORY_BOOKING", refId);
	}

	private LaboratoryBookingResponseDto enrichDto(LaboratoryBooking booking, Long orgId, Long currentUserId) {
		boolean canManage = laboratoryManagerService.isLabOrOrgManager(
				orgId,
				booking.getLaboratory().getId(),
				currentUserId
		);
		return enrichDto(booking, canManage, currentUserId);
	}

	private LaboratoryBookingResponseDto enrichDto(LaboratoryBooking booking, boolean canManage, Long currentUserId) {
		LaboratoryBookingResponseDto dto = laboratoryBookingMapper.toDto(booking);
		dto.setCanManage(canManage);
		setActions(dto, booking, currentUserId, commitments(List.of(booking)).getOrDefault(booking.getLaboratory().getId(), List.of()));
		return dto;
	}

	private List<LaboratoryBookingResponseDto> enrichDtoList(
			List<LaboratoryBooking> bookings,
			Long orgId,
			Long currentUserId
	) {
		if (bookings.isEmpty()) {
			return Collections.emptyList();
		}
		OrganizationUser caller = organizationUserService.findMember(orgId, currentUserId).orElse(null);
		boolean isOrgManager = caller != null
				&& (OrganizationUser.Role.OWNER.equals(caller.getRole())
				|| OrganizationUser.Role.ORGANIZATION_MANAGER.equals(caller.getRole()));
		boolean isLabManager = caller != null
				&& OrganizationUser.Role.LABORATORY_MANAGER.equals(caller.getRole());
		Set<Long> managedLabIds = isLabManager
				? laboratoryManagerRepository.findManagedLaboratoryIdsByUserIdAndOrgId(currentUserId, orgId)
				: Collections.emptySet();

		return enrichDtoList(bookings, isOrgManager, isLabManager, managedLabIds, currentUserId);
	}

	private List<LaboratoryBookingResponseDto> enrichDtoList(
			List<LaboratoryBooking> bookings,
			boolean isOrgManager,
			boolean isLabManager,
			Set<Long> managedLabIds,
			Long currentUserId
	) {
		if (bookings.isEmpty()) {
			return Collections.emptyList();
		}
		var commitments = commitments(bookings);
		return bookings.stream().map(b -> {
			LaboratoryBookingResponseDto dto = laboratoryBookingMapper.toDto(b);
			dto.setCanManage(isOrgManager || (isLabManager && managedLabIds.contains(b.getLaboratory().getId())));
			setActions(dto, b, currentUserId, commitments.getOrDefault(b.getLaboratory().getId(), List.of()));
			return dto;
		}).toList();
	}

	private Map<String, Object> snapshotBooking(LaboratoryBooking booking) {
		Map<String, Object> map = new HashMap<>();
		map.put("laboratory_id", booking.getLaboratory().getId());
		if (booking.getStartedAt() != null) map.put("started_at", booking.getStartedAt().toString());
		if (booking.getFinishedAt() != null) map.put("finished_at", booking.getFinishedAt().toString());
		map.put("status", booking.getStatus().name());
		map.put("start_at", booking.getStartAt() != null ? booking.getStartAt().toString() : null);
		map.put("end_at", booking.getEndAt() != null ? booking.getEndAt().toString() : null);
		if (booking.getCancelReason() != null) map.put("cancel_reason", booking.getCancelReason());
		if (booking.getRejectReason() != null) {
			map.put("reject_reason", booking.getRejectReason());
		}
		return map;
	}

	private Map<Long, List<LaboratoryBooking>> commitments(List<LaboratoryBooking> rows) {
		var ids = rows.stream()
				.filter(b -> b.getStatus() == LaboratoryBooking.Status.APPROVED || b.getStatus() == LaboratoryBooking.Status.PENDING)
				.map(b -> b.getLaboratory().getId()).distinct().toList();
		if (ids.isEmpty()) return Map.of();
		return laboratoryBookingRepository.findAllByLaboratoryIdInAndStatusIn(ids, COMMITTED_STATUSES)
				.stream().collect(Collectors.groupingBy(b -> b.getLaboratory().getId()));
	}

	private void setActions(LaboratoryBookingResponseDto dto, LaboratoryBooking b, Long userId, List<LaboratoryBooking> committed) {
		Instant now = clock.instant();
		boolean manager = Boolean.TRUE.equals(dto.getCanManage());
		boolean creator = b.getCreator().getId().equals(userId);
		boolean active = b.getLaboratory().getStatus() == Laboratory.Status.ACTIVE;
		var actions = new java.util.ArrayList<String>();
		switch (b.getStatus()) {
			case PENDING, APPROVED -> {
				boolean pending = b.getStatus() == LaboratoryBooking.Status.PENDING;
				boolean started = !now.isBefore(b.getStartAt());
				if (!now.isBefore(b.getEndAt())) dto.setStatus(LaboratoryBooking.Status.EXPIRED);
				else {
					if (manager || (creator && (pending || !started))) actions.add("CANCEL");
					if (manager && pending) actions.add("REJECT");
					if (manager && active && !hasConflict(committed, b.getStartAt(), b.getEndAt(), b.getId(), now)) {
						if (pending) actions.add("APPROVE");
						else if (started) actions.add("CHECK_IN");
					}
				}
			}
			case IN_USE -> {
				if (manager) actions.add("CHECK_OUT");
			}
			default -> { }
		}
		dto.setAllowedActions(actions);
	}

	private Set<LaboratoryBooking.Status> collectStatuses(
			LaboratoryBooking.Status single,
			List<LaboratoryBooking.Status> multiple
	) {
		EnumSet<LaboratoryBooking.Status> result = EnumSet.noneOf(LaboratoryBooking.Status.class);
		if (single != null) {
			result.add(single);
		}
		if (multiple != null) {
			for (LaboratoryBooking.Status s : multiple) {
				if (s != null) {
					result.add(s);
				}
			}
		}
		return result;
	}

	private Predicate buildEffectiveStatusPredicate(
			Root<LaboratoryBooking> root,
			CriteriaBuilder cb,
			Set<LaboratoryBooking.Status> statuses,
			Instant now
	) {
		List<Predicate> options = new ArrayList<>(statuses.size());
		for (LaboratoryBooking.Status s : statuses) {
			switch (s) {
				case PENDING -> options.add(cb.and(
						cb.equal(root.get("status"), LaboratoryBooking.Status.PENDING),
						cb.greaterThan(root.get("endAt"), now)
				));
				case APPROVED -> options.add(cb.and(
						cb.equal(root.get("status"), LaboratoryBooking.Status.APPROVED),
						cb.greaterThan(root.get("endAt"), now)
				));
				case EXPIRED -> options.add(cb.or(
						cb.equal(root.get("status"), LaboratoryBooking.Status.EXPIRED),
						cb.and(
								root.get("status").in(LaboratoryBooking.Status.PENDING, LaboratoryBooking.Status.APPROVED),
								cb.lessThanOrEqualTo(root.get("endAt"), now)
						)
				));
				default -> options.add(cb.equal(root.get("status"), s));
			}
		}
		return cb.or(options.toArray(new Predicate[0]));
	}
}
