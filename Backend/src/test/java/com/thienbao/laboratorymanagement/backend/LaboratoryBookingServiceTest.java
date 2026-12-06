package com.thienbao.laboratorymanagement.backend;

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
import com.thienbao.laboratorymanagement.backend.domain.laboratory_booking.service.LaboratoryBookingService;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.entity.LaboratoryManager;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.repository.LaboratoryManagerRepository;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.service.LaboratoryManagerService;
import com.thienbao.laboratorymanagement.backend.domain.notification.service.NotificationService;
import com.thienbao.laboratorymanagement.backend.domain.org.entity.Organization;
import com.thienbao.laboratorymanagement.backend.domain.org.service.OrganizationService;
import com.thienbao.laboratorymanagement.backend.domain.org_user.entity.OrganizationUser;
import com.thienbao.laboratorymanagement.backend.domain.org_user.repository.OrganizationUserRepository;
import com.thienbao.laboratorymanagement.backend.domain.org_user.service.OrganizationUserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mapstruct.factory.Mappers;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class LaboratoryBookingServiceTest {

	@Mock
	LaboratoryBookingRepository laboratoryBookingRepository;
	@Mock
	LaboratoryService laboratoryService;
	@Mock
	OrganizationService organizationService;
	@Mock
	OrganizationUserService organizationUserService;
	@Mock
	OrganizationUserRepository organizationUserRepository;
	@Mock
	LaboratoryManagerService laboratoryManagerService;
	@Mock
	LaboratoryManagerRepository laboratoryManagerRepository;
	@Mock
	UserService userService;
	@Mock
	NotificationService notificationService;
	@Mock
	AuditLogService auditLogService;

	LaboratoryBookingMapper laboratoryBookingMapper;
	LaboratoryBookingService laboratoryBookingService;

	Organization organization;
	Laboratory laboratory;
	User labManagerUser;
	User memberUser;

	@BeforeEach
	void setUp() {
		laboratoryBookingMapper = Mappers.getMapper(LaboratoryBookingMapper.class);
		laboratoryBookingService = new LaboratoryBookingService(
				laboratoryBookingRepository,
				laboratoryService,
				organizationService,
				organizationUserService,
				organizationUserRepository,
				laboratoryManagerService,
				laboratoryManagerRepository,
				userService,
				notificationService,
				auditLogService,
				laboratoryBookingMapper
		);

		labManagerUser = User.builder().id(1L).username("labmgr").displayName("Lab Manager").build();
		memberUser = User.builder().id(2L).username("member").displayName("Member").build();

		organization = Organization.builder().id(10L).name("Physics Org").code("PHY1").creator(labManagerUser).build();
		laboratory = Laboratory.builder()
				.id(100L)
				.organization(organization)
				.name("Optics Lab")
				.location("Room B201")
				.status(Laboratory.Status.ACTIVE)
				.creator(labManagerUser)
				.build();
	}

	@Test
	void createBooking_successNotifiesManagerAndRecordsAudit() {
		Instant start = Instant.now().plus(1, ChronoUnit.HOURS);
		Instant end = Instant.now().plus(3, ChronoUnit.HOURS);

		OrganizationUser mgrMembership = OrganizationUser.builder()
				.id(30L).organization(organization).user(labManagerUser).role(OrganizationUser.Role.LABORATORY_MANAGER).build();
		LaboratoryManager assignment = LaboratoryManager.builder()
				.id(40L).laboratory(laboratory).organizationUser(mgrMembership).build();

		when(organizationUserService.isUserInOrganization(10L, 2L)).thenReturn(true);
		when(laboratoryService.findByIdAndOrganizationIdOrThrow(100L, 10L)).thenReturn(laboratory);
		when(laboratoryBookingRepository.findAllByLaboratoryIdAndStatusIn(eq(100L), any())).thenReturn(List.of());
		when(userService.findByIdOrThrow(2L)).thenReturn(memberUser);
		when(laboratoryBookingRepository.save(any(LaboratoryBooking.class))).thenAnswer(inv -> {
			LaboratoryBooking b = inv.getArgument(0);
			b.setId(500L);
			return b;
		});
		when(laboratoryManagerRepository.findAllByLaboratoryIdOrderByAssignedAtDesc(100L))
				.thenReturn(List.of(assignment));

		LaboratoryBookingResponseDto dto = laboratoryBookingService.createBooking(
				10L,
				100L,
				CreateLaboratoryBookingRequestDto.builder().startAt(start).endAt(end).build(),
				2L
		);

		assertEquals(500L, dto.getId());
		assertEquals(LaboratoryBooking.Status.PENDING, dto.getStatus());
		verify(notificationService).notifyUsers(any(), eq("BOOKING_REQUESTED"), any(), eq("LABORATORY_BOOKING"), eq(500L));
		verify(auditLogService).record(eq(organization), eq(laboratory), eq(memberUser), eq("BOOKING_CREATED"), eq("LABORATORY_BOOKING"), eq(500L), eq(null), any());
	}

	@Test
	void createBooking_inactiveLabRejected() {
		laboratory.setStatus(Laboratory.Status.INACTIVE);
		when(organizationUserService.isUserInOrganization(10L, 2L)).thenReturn(true);
		when(laboratoryService.findByIdAndOrganizationIdOrThrow(100L, 10L)).thenReturn(laboratory);

		GlobalException ex = assertThrows(GlobalException.class, () -> laboratoryBookingService.createBooking(
				10L,
				100L,
				CreateLaboratoryBookingRequestDto.builder()
						.startAt(Instant.now().plus(1, ChronoUnit.HOURS))
						.endAt(Instant.now().plus(2, ChronoUnit.HOURS))
						.build(),
				2L
		));
		assertEquals(400, ex.getCode());
	}

	@Test
	void createBooking_overlappingBookingRejected() {
		Instant start = Instant.now().plus(2, ChronoUnit.HOURS);
		Instant end = Instant.now().plus(4, ChronoUnit.HOURS);

		LaboratoryBooking existing = LaboratoryBooking.builder()
				.id(501L)
				.laboratory(laboratory)
				.creator(labManagerUser)
				.startAt(start.minus(30, ChronoUnit.MINUTES))
				.endAt(end.plus(30, ChronoUnit.MINUTES))
				.status(LaboratoryBooking.Status.PENDING)
				.build();

		when(organizationUserService.isUserInOrganization(10L, 2L)).thenReturn(true);
		when(laboratoryService.findByIdAndOrganizationIdOrThrow(100L, 10L)).thenReturn(laboratory);
		when(laboratoryBookingRepository.findAllByLaboratoryIdAndStatusIn(eq(100L), any()))
				.thenReturn(List.of(existing));

		GlobalException ex = assertThrows(GlobalException.class, () -> laboratoryBookingService.createBooking(
				10L,
				100L,
				CreateLaboratoryBookingRequestDto.builder().startAt(start).endAt(end).build(),
				2L
		));
		assertEquals(400, ex.getCode());
	}

	@Test
	void approveCheckInAndCheckOut_fullLifecycle() {
		Instant start = Instant.now().minus(5, ChronoUnit.MINUTES);
		Instant end = Instant.now().plus(2, ChronoUnit.HOURS);

		LaboratoryBooking booking = LaboratoryBooking.builder()
				.id(600L)
				.laboratory(laboratory)
				.creator(memberUser)
				.startAt(start)
				.endAt(end)
				.status(LaboratoryBooking.Status.PENDING)
				.build();

		when(laboratoryBookingRepository.findByIdAndLaboratoryOrganizationId(600L, 10L))
				.thenReturn(Optional.of(booking));
		when(laboratoryBookingRepository.findAllByLaboratoryIdAndStatusIn(eq(100L), any()))
				.thenReturn(List.of(booking));
		when(laboratoryBookingRepository.countByLaboratoryIdAndStatusIn(eq(100L), any()))
				.thenReturn(0L);
		when(userService.findByIdOrThrow(1L)).thenReturn(labManagerUser);
		when(laboratoryBookingRepository.save(any(LaboratoryBooking.class))).thenAnswer(inv -> inv.getArgument(0));
		when(laboratoryManagerService.isLabOrOrgManager(10L, 100L, 1L)).thenReturn(true);

		LaboratoryBookingResponseDto approved = laboratoryBookingService.approveBooking(10L, 600L, 1L);
		assertEquals(LaboratoryBooking.Status.APPROVED, approved.getStatus());

		LaboratoryBookingResponseDto checkedIn = laboratoryBookingService.checkInBooking(10L, 600L, 1L);
		assertEquals(LaboratoryBooking.Status.IN_USE, checkedIn.getStatus());
		assertNotNull(checkedIn.getStartedAt());

		LaboratoryBookingResponseDto checkedOut = laboratoryBookingService.checkOutBooking(10L, 600L, 1L);
		assertEquals(LaboratoryBooking.Status.COMPLETED, checkedOut.getStatus());
		assertNotNull(checkedOut.getFinishedAt());
	}

	@Test
	void checkInBooking_blockedWhenAnotherBookingInUse() {
		LaboratoryBooking approved = LaboratoryBooking.builder()
				.id(601L)
				.laboratory(laboratory)
				.creator(memberUser)
				.startAt(Instant.now().minus(10, ChronoUnit.MINUTES))
				.endAt(Instant.now().plus(2, ChronoUnit.HOURS))
				.status(LaboratoryBooking.Status.APPROVED)
				.build();

		when(laboratoryBookingRepository.findByIdAndLaboratoryOrganizationId(601L, 10L))
				.thenReturn(Optional.of(approved));
		when(laboratoryBookingRepository.countByLaboratoryIdAndStatusIn(eq(100L), any()))
				.thenReturn(1L);

		GlobalException ex = assertThrows(GlobalException.class,
				() -> laboratoryBookingService.checkInBooking(10L, 601L, 1L));
		assertEquals(400, ex.getCode());
	}

	@Test
	void cancelBooking_creatorCannotCancelApprovedAfterStart() {
		LaboratoryBooking booking = LaboratoryBooking.builder()
				.id(602L)
				.laboratory(laboratory)
				.creator(memberUser)
				.startAt(Instant.now().minus(30, ChronoUnit.MINUTES))
				.endAt(Instant.now().plus(2, ChronoUnit.HOURS))
				.status(LaboratoryBooking.Status.APPROVED)
				.build();

		when(laboratoryBookingRepository.findByIdAndLaboratoryOrganizationId(602L, 10L))
				.thenReturn(Optional.of(booking));
		when(laboratoryManagerService.isLabOrOrgManager(10L, 100L, 2L)).thenReturn(false);

		GlobalException ex = assertThrows(GlobalException.class,
				() -> laboratoryBookingService.cancelBooking(10L, 602L, 2L));
		assertEquals(400, ex.getCode());
	}

	@Test
	void rejectBooking_setsReasonAndNotifies() {
		LaboratoryBooking booking = LaboratoryBooking.builder()
				.id(603L)
				.laboratory(laboratory)
				.creator(memberUser)
				.startAt(Instant.now().plus(1, ChronoUnit.HOURS))
				.endAt(Instant.now().plus(3, ChronoUnit.HOURS))
				.status(LaboratoryBooking.Status.PENDING)
				.build();

		when(laboratoryBookingRepository.findByIdAndLaboratoryOrganizationId(603L, 10L))
				.thenReturn(Optional.of(booking));
		when(userService.findByIdOrThrow(1L)).thenReturn(labManagerUser);
		when(laboratoryBookingRepository.save(any(LaboratoryBooking.class))).thenAnswer(inv -> inv.getArgument(0));
		when(laboratoryManagerService.isLabOrOrgManager(10L, 100L, 1L)).thenReturn(true);

		LaboratoryBookingResponseDto rejected = laboratoryBookingService.rejectBooking(
				10L,
				603L,
				RejectLaboratoryBookingRequestDto.builder().rejectReason("Trùng lịch bảo trì").build(),
				1L
		);
		assertEquals(LaboratoryBooking.Status.REJECTED, rejected.getStatus());
		assertEquals("Trùng lịch bảo trì", rejected.getRejectReason());
		verify(notificationService).notify(eq(memberUser), eq("BOOKING_REJECTED"), any(), eq("LABORATORY_BOOKING"), eq(603L));
	}

	@Test
	void expireUnusedBookings_marksExpiredAndNotifies() {
		LaboratoryBooking unused = LaboratoryBooking.builder()
				.id(604L)
				.laboratory(laboratory)
				.creator(memberUser)
				.startAt(Instant.now().minus(4, ChronoUnit.HOURS))
				.endAt(Instant.now().minus(1, ChronoUnit.HOURS))
				.status(LaboratoryBooking.Status.APPROVED)
				.build();

		when(laboratoryBookingRepository.findAllByStatusAndEndAtBefore(eq(LaboratoryBooking.Status.APPROVED), any()))
				.thenReturn(List.of(unused));

		laboratoryBookingService.expireUnusedBookings();

		assertEquals(LaboratoryBooking.Status.EXPIRED, unused.getStatus());
		verify(laboratoryBookingRepository).save(unused);
		verify(notificationService).notify(eq(memberUser), eq("BOOKING_EXPIRED"), any(), eq("LABORATORY_BOOKING"), eq(604L));
	}

}
