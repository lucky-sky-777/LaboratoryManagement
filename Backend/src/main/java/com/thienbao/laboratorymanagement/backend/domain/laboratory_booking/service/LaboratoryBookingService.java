package com.thienbao.laboratorymanagement.backend.domain.laboratory_booking.service;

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
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Collections;
import java.util.Comparator;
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

	private static final long START_TIME_TOLERANCE_SECONDS = 300L;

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
		organizationService.throwIfNotExistsById(orgId);
		if (!organizationUserService.isUserInOrganization(orgId, currentUserId)) {
			throw new GlobalException(
					GlobalException.Type.FORBIDDEN,
					"You must be a member of this organization to book a laboratory"
			);
		}

		Laboratory laboratory = laboratoryService.findByIdAndOrganizationIdOrThrow(labId, orgId);
		if (laboratory.getStatus() != Laboratory.Status.ACTIVE) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Cannot book an INACTIVE laboratory"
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

		validateNoScheduleConflict(laboratory.getId(), request.getStartAt(), request.getEndAt(), null, RESERVING_STATUSES);

		User creator = userService.findByIdOrThrow(currentUserId);
		LaboratoryBooking booking = LaboratoryBooking.create(
				laboratory,
				creator,
				request.getStartAt(),
				request.getEndAt()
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
	public List<LaboratoryBookingResponseDto> getOrganizationBookings(
			Long orgId,
			Long labId,
			LaboratoryBooking.Status status,
			Boolean mineOnly,
			Long currentUserId
	) {
		organizationService.throwIfNotExistsById(orgId);
		OrganizationUser member = organizationUserService.getMemberOrThrow(orgId, currentUserId);

		boolean isOrgManager = OrganizationUser.Role.OWNER.equals(member.getRole())
				|| OrganizationUser.Role.ORGANIZATION_MANAGER.equals(member.getRole());

		List<LaboratoryBooking> bookings;
		if (Boolean.TRUE.equals(mineOnly) || OrganizationUser.Role.MEMBER.equals(member.getRole())) {
			bookings = laboratoryBookingRepository.findAllByLaboratoryOrganizationIdAndCreatorIdOrderByCreatedAtDesc(
					orgId,
					currentUserId
			);
		} else if (isOrgManager) {
			bookings = laboratoryBookingRepository.findAllByLaboratoryOrganizationIdOrderByCreatedAtDesc(orgId);
		} else {
			List<Long> managedLabIds = laboratoryManagerRepository
					.findAllByOrganizationUserUserIdAndLaboratoryOrganizationId(currentUserId, orgId)
					.stream()
					.map(LaboratoryManager::getLaboratory)
					.map(Laboratory::getId)
					.toList();

			bookings = laboratoryBookingRepository.findAllByLaboratoryOrganizationIdOrderByCreatedAtDesc(orgId)
					.stream()
					.filter(b -> b.getCreator().getId().equals(currentUserId)
							|| managedLabIds.contains(b.getLaboratory().getId()))
					.toList();
		}

		List<LaboratoryBooking> filtered = bookings.stream()
				.filter(b -> labId == null || Objects.equals(b.getLaboratory().getId(), labId))
				.filter(b -> status == null || b.getStatus() == status)
				.toList();

		return enrichDtoList(filtered, orgId, currentUserId);
	}

	@Transactional(readOnly = true)
	public List<LaboratoryBookingResponseDto> getLaboratorySchedule(
			Long orgId,
			Long labId,
			Long currentUserId
	) {
		organizationService.throwIfNotExistsById(orgId);
		if (!organizationUserService.isUserInOrganization(orgId, currentUserId)) {
			throw new GlobalException(
					GlobalException.Type.FORBIDDEN,
					"You must be a member of this organization to view laboratory schedule"
			);
		}
		laboratoryService.findByIdAndOrganizationIdOrThrow(labId, orgId);

		Instant now = Instant.now();
		List<LaboratoryBooking> active = laboratoryBookingRepository
				.findAllByLaboratoryIdAndStatusIn(labId, RESERVING_STATUSES)
				.stream()
				.filter(b -> b.getStatus() == LaboratoryBooking.Status.IN_USE || b.getEndAt().isAfter(now))
				.sorted(Comparator.comparing(LaboratoryBooking::getStartAt))
				.toList();

		return enrichDtoList(active, orgId, currentUserId);
	}

	@Transactional(readOnly = true)
	public List<LaboratoryBookingResponseDto> getMyBookingsAcrossOrgs(
			LaboratoryBooking.Status status,
			Long currentUserId
	) {
		List<LaboratoryBooking> bookings = laboratoryBookingRepository.findAllByCreatorIdOrderByCreatedAtDesc(currentUserId);
		return bookings.stream()
				.filter(b -> status == null || b.getStatus() == status)
				.map(b -> {
					LaboratoryBookingResponseDto dto = laboratoryBookingMapper.toDto(b);
					dto.setCanManage(laboratoryManagerService.isLabOrOrgManager(
							b.getLaboratory().getOrganization().getId(),
							b.getLaboratory().getId(),
							currentUserId
					));
					return dto;
				})
				.toList();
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
		return enrichDto(booking, orgId, currentUserId);
	}

	@Transactional
	public LaboratoryBookingResponseDto approveBooking(Long orgId, Long bookingId, Long currentUserId) {
		organizationService.throwIfNotExistsById(orgId);
		LaboratoryBooking booking = findByIdAndOrgIdOrThrow(bookingId, orgId);
		Laboratory laboratory = booking.getLaboratory();

		laboratoryManagerService.requireLabOrOrgManager(orgId, laboratory.getId(), currentUserId);

		if (booking.getStatus() != LaboratoryBooking.Status.PENDING) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Only PENDING bookings can be approved (current status: " + booking.getStatus() + ")"
			);
		}
		if (laboratory.getStatus() != Laboratory.Status.ACTIVE) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Cannot approve booking for an INACTIVE laboratory"
			);
		}
		Instant now = Instant.now();
		if (!booking.getEndAt().isAfter(now)) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Cannot approve a booking whose end_at has already passed"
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

		return enrichDto(saved, orgId, currentUserId);
	}

	@Transactional
	public LaboratoryBookingResponseDto rejectBooking(
			Long orgId,
			Long bookingId,
			RejectLaboratoryBookingRequestDto request,
			Long currentUserId
	) {
		organizationService.throwIfNotExistsById(orgId);
		LaboratoryBooking booking = findByIdAndOrgIdOrThrow(bookingId, orgId);
		Laboratory laboratory = booking.getLaboratory();

		laboratoryManagerService.requireLabOrOrgManager(orgId, laboratory.getId(), currentUserId);

		if (booking.getStatus() != LaboratoryBooking.Status.PENDING) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Only PENDING bookings can be rejected (current status: " + booking.getStatus() + ")"
			);
		}

		Map<String, Object> oldSnap = snapshotBooking(booking);
		User actor = userService.findByIdOrThrow(currentUserId);
		String reason = (request != null && request.getRejectReason() != null && !request.getRejectReason().isBlank())
				? request.getRejectReason().trim()
				: null;

		booking.setStatus(LaboratoryBooking.Status.REJECTED);
		booking.setActor(actor);
		booking.setActedAt(Instant.now());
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

		return enrichDto(saved, orgId, currentUserId);
	}

	@Transactional
	public LaboratoryBookingResponseDto cancelBooking(Long orgId, Long bookingId, Long currentUserId) {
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
					GlobalException.Type.INVALID_REQUEST,
					"Only PENDING or APPROVED bookings can be cancelled (current status: " + booking.getStatus() + ")"
			);
		}

		if (!isManager
				&& booking.getStatus() == LaboratoryBooking.Status.APPROVED
				&& !Instant.now().isBefore(booking.getStartAt())) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Cannot cancel an APPROVED booking after start_at has passed"
			);
		}

		Map<String, Object> oldSnap = snapshotBooking(booking);
		User actor = userService.findByIdOrThrow(currentUserId);
		booking.setStatus(LaboratoryBooking.Status.CANCELLED);
		booking.setActor(actor);
		booking.setActedAt(Instant.now());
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

		return enrichDto(saved, orgId, currentUserId);
	}

	@Transactional
	public LaboratoryBookingResponseDto checkInBooking(Long orgId, Long bookingId, Long currentUserId) {
		organizationService.throwIfNotExistsById(orgId);
		LaboratoryBooking booking = findByIdAndOrgIdOrThrow(bookingId, orgId);
		Laboratory laboratory = booking.getLaboratory();

		laboratoryManagerService.requireLabOrOrgManager(orgId, laboratory.getId(), currentUserId);

		if (booking.getStatus() != LaboratoryBooking.Status.APPROVED) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Only APPROVED bookings can be checked in (current status: " + booking.getStatus() + ")"
			);
		}
		if (laboratory.getStatus() != Laboratory.Status.ACTIVE) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Cannot check in to an INACTIVE laboratory"
			);
		}
		Instant now = Instant.now();
		if (!booking.getEndAt().isAfter(now)) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Cannot check in a booking whose end_at has already passed"
			);
		}
		long inUseCount = laboratoryBookingRepository.countByLaboratoryIdAndStatusIn(
				laboratory.getId(),
				IN_USE_STATUSES
		);
		if (inUseCount > 0) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Laboratory is currently in use by another active booking"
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

		return enrichDto(saved, orgId, currentUserId);
	}

	@Transactional
	public LaboratoryBookingResponseDto checkOutBooking(Long orgId, Long bookingId, Long currentUserId) {
		organizationService.throwIfNotExistsById(orgId);
		LaboratoryBooking booking = findByIdAndOrgIdOrThrow(bookingId, orgId);
		Laboratory laboratory = booking.getLaboratory();

		laboratoryManagerService.requireLabOrOrgManager(orgId, laboratory.getId(), currentUserId);

		if (booking.getStatus() != LaboratoryBooking.Status.IN_USE) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Only IN_USE bookings can be checked out (current status: " + booking.getStatus() + ")"
			);
		}

		Map<String, Object> oldSnap = snapshotBooking(booking);
		Instant now = Instant.now();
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

		return enrichDto(saved, orgId, currentUserId);
	}

	@Scheduled(fixedDelay = 300_000)
	@Transactional
	public void expireUnusedBookings() {
		Instant now = Instant.now();
		List<LaboratoryBooking> expiredList = laboratoryBookingRepository
				.findAllByStatusAndEndAtBefore(LaboratoryBooking.Status.APPROVED, now);
		if (expiredList.isEmpty()) {
			return;
		}
		for (LaboratoryBooking booking : expiredList) {
			Map<String, Object> oldSnap = snapshotBooking(booking);
			booking.setStatus(LaboratoryBooking.Status.EXPIRED);
			laboratoryBookingRepository.save(booking);

			Laboratory laboratory = booking.getLaboratory();
			notificationService.notify(
					booking.getCreator(),
					"BOOKING_EXPIRED",
					"Đăng ký phòng \"" + laboratory.getName() + "\" đã hết hạn do không nhận phòng",
					"LABORATORY_BOOKING",
					booking.getId()
			);
			auditLogService.record(
					laboratory.getOrganization(),
					laboratory,
					null,
					"BOOKING_EXPIRED",
					"LABORATORY_BOOKING",
					booking.getId(),
					oldSnap,
					snapshotBooking(booking)
			);
		}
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

		Instant now = Instant.now();
		for (LaboratoryBooking existing : existingList) {
			if (excludeBookingId != null && Objects.equals(existing.getId(), excludeBookingId)) {
				continue;
			}
			boolean overlaps = existing.getStartAt().isBefore(endAt) && existing.getEndAt().isAfter(startAt);
			if (existing.getStatus() == LaboratoryBooking.Status.IN_USE) {
				boolean alreadyOvertime = !existing.getEndAt().isAfter(now);
				boolean immediateStart = !startAt.isAfter(now);
				if (overlaps || alreadyOvertime || immediateStart) {
					throw new GlobalException(
							GlobalException.Type.INVALID_REQUEST,
							"Laboratory is currently in use or scheduled during the selected time range"
					);
				}
			} else if (existing.getEndAt().isAfter(now) && overlaps) {
				throw new GlobalException(
						GlobalException.Type.INVALID_REQUEST,
						"Laboratory already has a booking conflict in the selected time range"
				);
			}
		}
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
			recipients = organizationUserRepository.findAllByOrganizationId(orgId)
					.stream()
					.filter(m -> m.getRole() == OrganizationUser.Role.OWNER
							|| m.getRole() == OrganizationUser.Role.ORGANIZATION_MANAGER)
					.map(OrganizationUser::getUser)
					.filter(u -> !Objects.equals(u.getId(), excludeUserId))
					.collect(Collectors.toList());
		}

		notificationService.notifyUsers(recipients, type, content, "LABORATORY_BOOKING", refId);
	}

	private LaboratoryBookingResponseDto enrichDto(LaboratoryBooking booking, Long orgId, Long currentUserId) {
		LaboratoryBookingResponseDto dto = laboratoryBookingMapper.toDto(booking);
		dto.setCanManage(laboratoryManagerService.isLabOrOrgManager(
				orgId,
				booking.getLaboratory().getId(),
				currentUserId
		));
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
		boolean isOrgManager = organizationUserService.isManager(orgId, currentUserId);
		Set<Long> managedLabIds = isOrgManager
				? Collections.emptySet()
				: laboratoryManagerRepository
						.findAllByOrganizationUserUserIdAndLaboratoryOrganizationId(currentUserId, orgId)
						.stream()
						.map(LaboratoryManager::getLaboratory)
						.map(Laboratory::getId)
						.collect(Collectors.toSet());

		return bookings.stream().map(b -> {
			LaboratoryBookingResponseDto dto = laboratoryBookingMapper.toDto(b);
			dto.setCanManage(isOrgManager || managedLabIds.contains(b.getLaboratory().getId()));
			return dto;
		}).toList();
	}

	private Map<String, Object> snapshotBooking(LaboratoryBooking booking) {
		Map<String, Object> map = new HashMap<>();
		map.put("laboratory_id", booking.getLaboratory().getId());
		map.put("status", booking.getStatus().name());
		map.put("start_at", booking.getStartAt() != null ? booking.getStartAt().toString() : null);
		map.put("end_at", booking.getEndAt() != null ? booking.getEndAt().toString() : null);
		if (booking.getRejectReason() != null) {
			map.put("reject_reason", booking.getRejectReason());
		}
		return map;
	}

}
