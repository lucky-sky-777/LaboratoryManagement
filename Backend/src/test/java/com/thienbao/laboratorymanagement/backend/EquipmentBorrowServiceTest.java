package com.thienbao.laboratorymanagement.backend;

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
import com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.service.EquipmentBorrowService;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.entity.Laboratory;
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
class EquipmentBorrowServiceTest {

	@Mock
	EquipmentBorrowRepository equipmentBorrowRepository;
	@Mock
	EquipmentRepository equipmentRepository;
	@Mock
	EquipmentService equipmentService;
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

	EquipmentBorrowMapper equipmentBorrowMapper;
	EquipmentBorrowService equipmentBorrowService;

	Organization organization;
	Laboratory laboratory;
	User labManagerUser;
	User borrowerUser;
	Equipment individualEquipment;
	Equipment quantityEquipment;

	@BeforeEach
	void setUp() {
		equipmentBorrowMapper = Mappers.getMapper(EquipmentBorrowMapper.class);
		equipmentBorrowService = new EquipmentBorrowService(
				equipmentBorrowRepository,
				equipmentRepository,
				equipmentService,
				organizationService,
				organizationUserService,
				organizationUserRepository,
				laboratoryManagerService,
				laboratoryManagerRepository,
				userService,
				notificationService,
				auditLogService,
				equipmentBorrowMapper
		);

		labManagerUser = User.builder().id(1L).username("labmgr").displayName("Lab Manager").build();
		borrowerUser = User.builder().id(2L).username("borrower").displayName("Borrower").build();

		organization = Organization.builder().id(10L).name("Bio Org").code("BIO1").creator(labManagerUser).build();
		laboratory = Laboratory.builder()
				.id(100L)
				.organization(organization)
				.name("Bio Lab 1")
				.status(Laboratory.Status.ACTIVE)
				.creator(labManagerUser)
				.build();

		individualEquipment = Equipment.builder()
				.id(200L)
				.laboratory(laboratory)
				.name("Microscope X1")
				.trackingType(Equipment.TrackingType.INDIVIDUAL)
				.quantity(1)
				.status(Equipment.Status.AVAILABLE)
				.qrCode("qr-micro-1")
				.build();

		quantityEquipment = Equipment.builder()
				.id(201L)
				.laboratory(laboratory)
				.name("Pipette 10ml")
				.trackingType(Equipment.TrackingType.QUANTITY)
				.quantity(5)
				.status(Equipment.Status.AVAILABLE)
				.qrCode("qr-pipette-1")
				.build();
	}

	@Test
	void createBorrow_successNotifiesLabManagerAndRecordsAudit() {
		Instant start = Instant.now().plus(1, ChronoUnit.HOURS);
		Instant end = Instant.now().plus(5, ChronoUnit.HOURS);

		OrganizationUser mgrMembership = OrganizationUser.builder()
				.id(30L).organization(organization).user(labManagerUser).role(OrganizationUser.Role.LABORATORY_MANAGER).build();
		LaboratoryManager assignment = LaboratoryManager.builder()
				.id(40L).laboratory(laboratory).organizationUser(mgrMembership).build();

		when(organizationUserService.isUserInOrganization(10L, 2L)).thenReturn(true);
		when(equipmentService.findByIdAndOrganizationIdOrThrow(201L, 10L)).thenReturn(quantityEquipment);
		when(equipmentBorrowRepository.findAllByEquipmentIdAndStatusIn(eq(201L), any())).thenReturn(List.of());
		when(userService.findByIdOrThrow(2L)).thenReturn(borrowerUser);
		when(equipmentBorrowRepository.save(any(EquipmentBorrow.class))).thenAnswer(inv -> {
			EquipmentBorrow b = inv.getArgument(0);
			b.setId(500L);
			return b;
		});
		when(laboratoryManagerRepository.findAllByLaboratoryIdOrderByAssignedAtDesc(100L))
				.thenReturn(List.of(assignment));

		EquipmentBorrowResponseDto dto = equipmentBorrowService.createBorrow(
				10L,
				201L,
				CreateEquipmentBorrowRequestDto.builder().quantity(3).startAt(start).endAt(end).build(),
				2L
		);

		assertEquals(500L, dto.getId());
		assertEquals(EquipmentBorrow.Status.PENDING, dto.getStatus());
		assertEquals(3, dto.getQuantity());
		verify(notificationService).notifyUsers(any(), eq("BORROW_REQUESTED"), any(), eq("EQUIPMENT_BORROW"), eq(500L));
		verify(auditLogService).record(eq(organization), eq(laboratory), eq(borrowerUser), eq("BORROW_CREATED"), eq("EQUIPMENT_BORROW"), eq(500L), eq(null), any());
	}

	@Test
	void createBorrow_inactiveLabRejected() {
		laboratory.setStatus(Laboratory.Status.INACTIVE);
		when(organizationUserService.isUserInOrganization(10L, 2L)).thenReturn(true);
		when(equipmentService.findByIdAndOrganizationIdOrThrow(200L, 10L)).thenReturn(individualEquipment);

		GlobalException ex = assertThrows(GlobalException.class, () -> equipmentBorrowService.createBorrow(
				10L,
				200L,
				CreateEquipmentBorrowRequestDto.builder()
						.quantity(1)
						.startAt(Instant.now().plus(1, ChronoUnit.HOURS))
						.endAt(Instant.now().plus(2, ChronoUnit.HOURS))
						.build(),
				2L
		));
		assertEquals(400, ex.getCode());
	}

	@Test
	void createBorrow_exceedsAvailableQuantityRejected() {
		Instant start = Instant.now().plus(1, ChronoUnit.HOURS);
		Instant end = Instant.now().plus(4, ChronoUnit.HOURS);

		EquipmentBorrow existingApproved = EquipmentBorrow.builder()
				.id(501L)
				.equipment(quantityEquipment)
				.quantity(4)
				.startAt(start.minus(30, ChronoUnit.MINUTES))
				.endAt(end.plus(30, ChronoUnit.MINUTES))
				.status(EquipmentBorrow.Status.APPROVED)
				.build();

		when(organizationUserService.isUserInOrganization(10L, 2L)).thenReturn(true);
		when(equipmentService.findByIdAndOrganizationIdOrThrow(201L, 10L)).thenReturn(quantityEquipment);
		when(equipmentBorrowRepository.findAllByEquipmentIdAndStatusIn(eq(201L), any()))
				.thenReturn(List.of(existingApproved));

		GlobalException ex = assertThrows(GlobalException.class, () -> equipmentBorrowService.createBorrow(
				10L,
				201L,
				CreateEquipmentBorrowRequestDto.builder().quantity(2).startAt(start).endAt(end).build(),
				2L
		));
		assertEquals(400, ex.getCode());
	}

	@Test
	void handOverAndReturn_individualUpdatesEquipmentStatus() {
		Instant start = Instant.now().minus(10, ChronoUnit.MINUTES);
		Instant end = Instant.now().plus(2, ChronoUnit.HOURS);

		EquipmentBorrow borrow = EquipmentBorrow.builder()
				.id(600L)
				.equipment(individualEquipment)
				.creator(borrowerUser)
				.quantity(1)
				.startAt(start)
				.endAt(end)
				.status(EquipmentBorrow.Status.APPROVED)
				.build();

		when(equipmentBorrowRepository.findByIdAndEquipmentLaboratoryOrganizationId(600L, 10L))
				.thenReturn(Optional.of(borrow));
		when(equipmentBorrowRepository.sumQuantityByEquipmentIdAndStatusIn(eq(200L), any())).thenReturn(0L);
		when(userService.findByIdOrThrow(1L)).thenReturn(labManagerUser);
		when(equipmentBorrowRepository.save(any(EquipmentBorrow.class))).thenAnswer(inv -> inv.getArgument(0));
		when(laboratoryManagerService.isLabOrOrgManager(10L, 100L, 1L)).thenReturn(true);

		EquipmentBorrowResponseDto handedOver = equipmentBorrowService.handOverBorrow(10L, 600L, 1L);
		assertEquals(EquipmentBorrow.Status.HANDED_OVER, handedOver.getStatus());
		assertNotNull(handedOver.getHandedOverAt());
		assertEquals(Equipment.Status.BORROWED, individualEquipment.getStatus());

		EquipmentBorrowResponseDto returned = equipmentBorrowService.returnBorrow(
				10L,
				600L,
				ReturnEquipmentBorrowRequestDto.builder().equipmentStatus(Equipment.Status.AVAILABLE).build(),
				1L
		);
		assertEquals(EquipmentBorrow.Status.RETURNED, returned.getStatus());
		assertNotNull(returned.getReturnedAt());
		assertEquals(Equipment.Status.AVAILABLE, individualEquipment.getStatus());
	}

	@Test
	void cancelBorrow_creatorCannotCancelApprovedAfterStart() {
		EquipmentBorrow borrow = EquipmentBorrow.builder()
				.id(601L)
				.equipment(individualEquipment)
				.creator(borrowerUser)
				.quantity(1)
				.startAt(Instant.now().minus(1, ChronoUnit.HOURS))
				.endAt(Instant.now().plus(2, ChronoUnit.HOURS))
				.status(EquipmentBorrow.Status.APPROVED)
				.build();

		when(equipmentBorrowRepository.findByIdAndEquipmentLaboratoryOrganizationId(601L, 10L))
				.thenReturn(Optional.of(borrow));
		when(laboratoryManagerService.isLabOrOrgManager(10L, 100L, 2L)).thenReturn(false);

		GlobalException ex = assertThrows(GlobalException.class, () -> equipmentBorrowService.cancelBorrow(10L, 601L, 2L));
		assertEquals(400, ex.getCode());
	}

	@Test
	void rejectBorrow_successSetsReasonAndNotifies() {
		EquipmentBorrow borrow = EquipmentBorrow.builder()
				.id(602L)
				.equipment(individualEquipment)
				.creator(borrowerUser)
				.quantity(1)
				.startAt(Instant.now().plus(1, ChronoUnit.HOURS))
				.endAt(Instant.now().plus(3, ChronoUnit.HOURS))
				.status(EquipmentBorrow.Status.PENDING)
				.build();

		when(equipmentBorrowRepository.findByIdAndEquipmentLaboratoryOrganizationId(602L, 10L))
				.thenReturn(Optional.of(borrow));
		when(userService.findByIdOrThrow(1L)).thenReturn(labManagerUser);
		when(equipmentBorrowRepository.save(any(EquipmentBorrow.class))).thenAnswer(inv -> inv.getArgument(0));
		when(laboratoryManagerService.isLabOrOrgManager(10L, 100L, 1L)).thenReturn(true);

		EquipmentBorrowResponseDto rejected = equipmentBorrowService.rejectBorrow(
				10L,
				602L,
				RejectEquipmentBorrowRequestDto.builder().rejectReason("Đang kiểm kê").build(),
				1L
		);
		assertEquals(EquipmentBorrow.Status.REJECTED, rejected.getStatus());
		assertEquals("Đang kiểm kê", rejected.getRejectReason());
		verify(notificationService).notify(eq(borrowerUser), eq("BORROW_REJECTED"), any(), eq("EQUIPMENT_BORROW"), eq(602L));
	}

	@Test
	void createBorrow_borrowedEquipmentRejected() {
		individualEquipment.setStatus(Equipment.Status.BORROWED);
		when(organizationUserService.isUserInOrganization(10L, 2L)).thenReturn(true);
		when(equipmentService.findByIdAndOrganizationIdOrThrow(200L, 10L)).thenReturn(individualEquipment);

		GlobalException ex = assertThrows(GlobalException.class, () -> equipmentBorrowService.createBorrow(
				10L,
				200L,
				CreateEquipmentBorrowRequestDto.builder()
						.quantity(1)
						.startAt(Instant.now().plus(1, ChronoUnit.HOURS))
						.endAt(Instant.now().plus(3, ChronoUnit.HOURS))
						.build(),
				2L
		));
		assertEquals(400, ex.getCode());
	}

	@Test
	void createBorrow_overlappingPendingRequestRejected() {
		Instant start = Instant.now().plus(1, ChronoUnit.HOURS);
		Instant end = Instant.now().plus(4, ChronoUnit.HOURS);

		EquipmentBorrow existingPending = EquipmentBorrow.builder()
				.id(502L)
				.equipment(individualEquipment)
				.quantity(1)
				.startAt(start.minus(15, ChronoUnit.MINUTES))
				.endAt(end.plus(15, ChronoUnit.MINUTES))
				.status(EquipmentBorrow.Status.PENDING)
				.build();

		when(organizationUserService.isUserInOrganization(10L, 2L)).thenReturn(true);
		when(equipmentService.findByIdAndOrganizationIdOrThrow(200L, 10L)).thenReturn(individualEquipment);
		when(equipmentBorrowRepository.findAllByEquipmentIdAndStatusIn(eq(200L), any()))
				.thenReturn(List.of(existingPending));

		GlobalException ex = assertThrows(GlobalException.class, () -> equipmentBorrowService.createBorrow(
				10L,
				200L,
				CreateEquipmentBorrowRequestDto.builder().quantity(1).startAt(start).endAt(end).build(),
				2L
		));
		assertEquals(400, ex.getCode());
	}

	@Test
	void approveBorrow_expiredWindowRejected() {
		EquipmentBorrow expiredBorrow = EquipmentBorrow.builder()
				.id(604L)
				.equipment(individualEquipment)
				.creator(borrowerUser)
				.quantity(1)
				.startAt(Instant.now().minus(5, ChronoUnit.HOURS))
				.endAt(Instant.now().minus(1, ChronoUnit.HOURS))
				.status(EquipmentBorrow.Status.PENDING)
				.build();

		when(equipmentBorrowRepository.findByIdAndEquipmentLaboratoryOrganizationId(604L, 10L))
				.thenReturn(Optional.of(expiredBorrow));

		GlobalException ex = assertThrows(GlobalException.class,
				() -> equipmentBorrowService.approveBorrow(10L, 604L, 1L));
		assertEquals(400, ex.getCode());
	}

	@Test
	void handOverBorrow_expiredWindowRejected() {
		EquipmentBorrow expiredApproved = EquipmentBorrow.builder()
				.id(605L)
				.equipment(individualEquipment)
				.creator(borrowerUser)
				.quantity(1)
				.startAt(Instant.now().minus(5, ChronoUnit.HOURS))
				.endAt(Instant.now().minus(1, ChronoUnit.HOURS))
				.status(EquipmentBorrow.Status.APPROVED)
				.build();

		when(equipmentBorrowRepository.findByIdAndEquipmentLaboratoryOrganizationId(605L, 10L))
				.thenReturn(Optional.of(expiredApproved));

		GlobalException ex = assertThrows(GlobalException.class,
				() -> equipmentBorrowService.handOverBorrow(10L, 605L, 1L));
		assertEquals(400, ex.getCode());
	}

	@Test
	void createBorrow_quantityExcludesMaintenanceAndBrokenUnits() {
		quantityEquipment.setQuantity(10);
		quantityEquipment.setMaintenanceQuantity(1);
		quantityEquipment.setBrokenQuantity(2);
		quantityEquipment.setStatus(Equipment.Status.AVAILABLE);

		Instant start = Instant.now().plus(1, ChronoUnit.HOURS);
		Instant end = Instant.now().plus(3, ChronoUnit.HOURS);

		when(organizationUserService.isUserInOrganization(10L, 2L)).thenReturn(true);
		when(equipmentService.findByIdAndOrganizationIdOrThrow(201L, 10L)).thenReturn(quantityEquipment);
		when(equipmentBorrowRepository.findAllByEquipmentIdAndStatusIn(eq(201L), any())).thenReturn(List.of());

		GlobalException tooMany = assertThrows(GlobalException.class, () -> equipmentBorrowService.createBorrow(
				10L,
				201L,
				CreateEquipmentBorrowRequestDto.builder().quantity(8).startAt(start).endAt(end).build(),
				2L
		));
		assertEquals(400, tooMany.getCode());

		when(userService.findByIdOrThrow(2L)).thenReturn(borrowerUser);
		when(equipmentBorrowRepository.save(any(EquipmentBorrow.class))).thenAnswer(inv -> {
			EquipmentBorrow b = inv.getArgument(0);
			b.setId(606L);
			return b;
		});
		when(laboratoryManagerService.isLabOrOrgManager(10L, 100L, 2L)).thenReturn(false);

		EquipmentBorrowResponseDto ok = equipmentBorrowService.createBorrow(
				10L,
				201L,
				CreateEquipmentBorrowRequestDto.builder().quantity(7).startAt(start).endAt(end).build(),
				2L
		);
		assertEquals(7, ok.getQuantity());
	}

	@Test
	void returnBorrow_quantityPartialBrokenUpdatesOnlyBrokenCountAndKeepsRestAvailable() {
		quantityEquipment.setQuantity(10);
		quantityEquipment.setMaintenanceQuantity(0);
		quantityEquipment.setBrokenQuantity(0);
		quantityEquipment.setStatus(Equipment.Status.AVAILABLE);

		EquipmentBorrow borrow = EquipmentBorrow.builder()
				.id(607L)
				.equipment(quantityEquipment)
				.creator(borrowerUser)
				.quantity(3)
				.startAt(Instant.now().minus(2, ChronoUnit.HOURS))
				.endAt(Instant.now().plus(2, ChronoUnit.HOURS))
				.status(EquipmentBorrow.Status.HANDED_OVER)
				.build();

		when(equipmentBorrowRepository.findByIdAndEquipmentLaboratoryOrganizationId(607L, 10L))
				.thenReturn(Optional.of(borrow));
		when(userService.findByIdOrThrow(1L)).thenReturn(labManagerUser);
		when(equipmentBorrowRepository.save(any(EquipmentBorrow.class))).thenAnswer(inv -> inv.getArgument(0));
		when(equipmentBorrowRepository.sumQuantityByEquipmentIdAndStatusIn(eq(201L), any())).thenReturn(0L);
		when(laboratoryManagerService.isLabOrOrgManager(10L, 100L, 1L)).thenReturn(true);

		EquipmentBorrowResponseDto returned = equipmentBorrowService.returnBorrow(
				10L,
				607L,
				ReturnEquipmentBorrowRequestDto.builder()
						.maintenanceQuantity(1)
						.brokenQuantity(1)
						.build(),
				1L
		);

		assertEquals(EquipmentBorrow.Status.RETURNED, returned.getStatus());
		assertEquals(1, quantityEquipment.getMaintenanceQuantity());
		assertEquals(1, quantityEquipment.getBrokenQuantity());
		assertEquals(Equipment.Status.AVAILABLE, quantityEquipment.getStatus());
		assertEquals(8, quantityEquipment.getUsableQuantity());
	}

}
