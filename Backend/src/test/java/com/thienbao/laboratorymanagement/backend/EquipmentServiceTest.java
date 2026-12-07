package com.thienbao.laboratorymanagement.backend;

import com.thienbao.laboratorymanagement.backend.common.exception.entity.GlobalException;
import com.thienbao.laboratorymanagement.backend.domain.audit_log.service.AuditLogService;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.entity.User;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.service.UserService;
import com.thienbao.laboratorymanagement.backend.domain.equipment.dto.CreateEquipmentRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.equipment.dto.EquipmentResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.equipment.dto.UpdateEquipmentRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.equipment.entity.Equipment;
import com.thienbao.laboratorymanagement.backend.domain.equipment.mapper.EquipmentMapper;
import com.thienbao.laboratorymanagement.backend.domain.equipment.repository.EquipmentRepository;
import com.thienbao.laboratorymanagement.backend.domain.equipment.service.EquipmentService;
import com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.repository.EquipmentBorrowRepository;
import com.thienbao.laboratorymanagement.backend.domain.equipment_category.service.EquipmentCategoryService;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.entity.Laboratory;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.service.LaboratoryService;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.repository.LaboratoryManagerRepository;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.service.LaboratoryManagerService;
import com.thienbao.laboratorymanagement.backend.domain.org.entity.Organization;
import com.thienbao.laboratorymanagement.backend.domain.org.service.OrganizationService;
import com.thienbao.laboratorymanagement.backend.domain.org_user.service.OrganizationUserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mapstruct.factory.Mappers;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class EquipmentServiceTest {

	@Mock
	EquipmentRepository equipmentRepository;
	@Mock
	EquipmentBorrowRepository equipmentBorrowRepository;
	@Mock
	LaboratoryService laboratoryService;
	@Mock
	LaboratoryManagerService laboratoryManagerService;
	@Mock
	LaboratoryManagerRepository laboratoryManagerRepository;
	@Mock
	EquipmentCategoryService equipmentCategoryService;
	@Mock
	OrganizationService organizationService;
	@Mock
	OrganizationUserService organizationUserService;
	@Mock
	UserService userService;
	@Mock
	AuditLogService auditLogService;

	EquipmentMapper equipmentMapper;
	EquipmentService equipmentService;

	Organization organization;
	Laboratory laboratory;
	User manager;

	@BeforeEach
	void setUp() {
		equipmentMapper = Mappers.getMapper(EquipmentMapper.class);
		equipmentService = new EquipmentService(
				equipmentRepository,
				equipmentBorrowRepository,
				laboratoryService,
				laboratoryManagerService,
				laboratoryManagerRepository,
				equipmentCategoryService,
				organizationService,
				organizationUserService,
				userService,
				auditLogService,
				equipmentMapper
		);

		manager = User.builder().id(1L).username("manager").displayName("Manager").build();
		organization = Organization.builder().id(10L).name("Chem Org").code("CHEM1").creator(manager).build();
		laboratory = Laboratory.builder()
				.id(100L)
				.organization(organization)
				.name("Chem Lab")
				.status(Laboratory.Status.ACTIVE)
				.creator(manager)
				.build();
	}

	@Test
	void createEquipment_individualGeneratesQrAndRecordsAudit() {
		when(laboratoryService.findByIdAndOrganizationIdOrThrow(100L, 10L)).thenReturn(laboratory);
		when(equipmentRepository.save(any(Equipment.class))).thenAnswer(inv -> {
			Equipment eq = inv.getArgument(0);
			eq.setId(300L);
			return eq;
		});
		when(userService.findByIdOrThrow(1L)).thenReturn(manager);
		when(equipmentBorrowRepository.sumQuantityByEquipmentIdAndStatusIn(eq(300L), any())).thenReturn(0L);
		when(laboratoryManagerService.isLabOrOrgManager(10L, 100L, 1L)).thenReturn(true);

		EquipmentResponseDto dto = equipmentService.createEquipment(
				10L,
				100L,
				CreateEquipmentRequestDto.builder()
						.name("Centrifuge")
						.trackingType(Equipment.TrackingType.INDIVIDUAL)
						.build(),
				1L
		);

		assertEquals(300L, dto.getId());
		assertEquals(1, dto.getQuantity());
		assertEquals(1, dto.getAvailableQuantity());
		assertEquals(Equipment.Status.AVAILABLE, dto.getStatus());
		assertNotNull(dto.getQrCode());
		verify(auditLogService).record(eq(organization), eq(laboratory), eq(manager), eq("EQUIPMENT_CREATED"), eq("EQUIPMENT"), eq(300L), eq(null), any());
	}

	@Test
	void getEquipmentByQrCodeGlobal_memberSuccess_nonMemberForbidden_missingNotFound() {
		Equipment eq = Equipment.builder()
				.id(310L)
				.laboratory(laboratory)
				.name("Spectrometer")
				.trackingType(Equipment.TrackingType.INDIVIDUAL)
				.quantity(1)
				.status(Equipment.Status.AVAILABLE)
				.qrCode("qr-spec-310")
				.build();

		when(equipmentRepository.findByQrCode("qr-spec-310")).thenReturn(Optional.of(eq));
		when(organizationUserService.isUserInOrganization(10L, 1L)).thenReturn(true);
		when(equipmentBorrowRepository.sumQuantityByEquipmentIdAndStatusIn(eq(310L), any())).thenReturn(0L);
		when(laboratoryManagerService.isLabOrOrgManager(10L, 100L, 1L)).thenReturn(true);

		EquipmentResponseDto found = equipmentService.getEquipmentByQrCodeGlobal("qr-spec-310", 1L);
		assertEquals(310L, found.getId());
		assertEquals(10L, found.getOrganizationId());
		assertEquals("qr-spec-310", found.getQrCode());

		when(organizationUserService.isUserInOrganization(10L, 99L)).thenReturn(false);
		GlobalException forbidden = assertThrows(
				GlobalException.class,
				() -> equipmentService.getEquipmentByQrCodeGlobal("qr-spec-310", 99L)
		);
		assertEquals(403, forbidden.getCode());

		when(equipmentRepository.findByQrCode("missing-qr")).thenReturn(Optional.empty());
		GlobalException notFound = assertThrows(
				GlobalException.class,
				() -> equipmentService.getEquipmentByQrCodeGlobal("missing-qr", 1L)
		);
		assertEquals(404, notFound.getCode());
	}

	@Test
	void regenerateQrCode_updatesQrCodeAndRecordsAudit() {
		Equipment eq = Equipment.builder()
				.id(311L)
				.laboratory(laboratory)
				.name("pH Meter")
				.trackingType(Equipment.TrackingType.INDIVIDUAL)
				.quantity(1)
				.status(Equipment.Status.AVAILABLE)
				.qrCode("old-qr-311")
				.build();

		when(laboratoryService.findByIdAndOrganizationIdOrThrow(100L, 10L)).thenReturn(laboratory);
		when(equipmentRepository.findByIdAndLaboratoryId(311L, 100L)).thenReturn(Optional.of(eq));
		when(equipmentRepository.save(any(Equipment.class))).thenAnswer(inv -> inv.getArgument(0));
		when(userService.findByIdOrThrow(1L)).thenReturn(manager);
		when(equipmentBorrowRepository.sumQuantityByEquipmentIdAndStatusIn(eq(311L), any())).thenReturn(0L);
		when(laboratoryManagerService.isLabOrOrgManager(10L, 100L, 1L)).thenReturn(true);

		EquipmentResponseDto updated = equipmentService.regenerateQrCode(10L, 100L, 311L, 1L);
		assertNotNull(updated.getQrCode());
		assertNotEquals("old-qr-311", updated.getQrCode());
		verify(auditLogService).record(
				eq(organization),
				eq(laboratory),
				eq(manager),
				eq("EQUIPMENT_QR_REGENERATED"),
				eq("EQUIPMENT"),
				eq(311L),
				eq(Map.of("qr_code", "old-qr-311")),
				eq(Map.of("qr_code", updated.getQrCode()))
		);
	}

	@Test
	void updateEquipment_cannotLowerQuantityBelowHeldBorrows() {
		Equipment eq = Equipment.builder()
				.id(301L)
				.laboratory(laboratory)
				.name("Beaker")
				.trackingType(Equipment.TrackingType.QUANTITY)
				.quantity(10)
				.status(Equipment.Status.AVAILABLE)
				.qrCode("qr-beaker")
				.build();

		when(laboratoryService.findByIdAndOrganizationIdOrThrow(100L, 10L)).thenReturn(laboratory);
		when(equipmentRepository.findByIdAndLaboratoryId(301L, 100L)).thenReturn(Optional.of(eq));
		when(equipmentBorrowRepository.sumQuantityByEquipmentIdAndStatusIn(eq(301L), any())).thenReturn(4L);

		GlobalException ex = assertThrows(GlobalException.class, () -> equipmentService.updateEquipment(
				10L,
				100L,
				301L,
				UpdateEquipmentRequestDto.builder().quantity(3).build(),
				1L
		));
		assertEquals(400, ex.getCode());
	}

	@Test
	void deleteEquipment_cannotDeleteWhileHeld() {
		Equipment eq = Equipment.builder()
				.id(302L)
				.laboratory(laboratory)
				.name("Scope")
				.trackingType(Equipment.TrackingType.INDIVIDUAL)
				.quantity(1)
				.status(Equipment.Status.BORROWED)
				.qrCode("qr-scope")
				.build();

		when(laboratoryService.findByIdAndOrganizationIdOrThrow(100L, 10L)).thenReturn(laboratory);
		when(equipmentRepository.findByIdAndLaboratoryId(302L, 100L)).thenReturn(Optional.of(eq));
		when(equipmentBorrowRepository.sumQuantityByEquipmentIdAndStatusIn(eq(302L), any())).thenReturn(1L);

		GlobalException ex = assertThrows(GlobalException.class, () -> equipmentService.deleteEquipment(10L, 100L, 302L, 1L));
		assertEquals(400, ex.getCode());
	}

	@Test
	void updateEquipment_cannotManuallySetBorrowedWithoutActiveHold() {
		Equipment eq = Equipment.builder()
				.id(303L)
				.laboratory(laboratory)
				.name("Oscilloscope")
				.trackingType(Equipment.TrackingType.INDIVIDUAL)
				.quantity(1)
				.status(Equipment.Status.AVAILABLE)
				.qrCode("qr-osc")
				.build();

		when(laboratoryService.findByIdAndOrganizationIdOrThrow(100L, 10L)).thenReturn(laboratory);
		when(equipmentRepository.findByIdAndLaboratoryId(303L, 100L)).thenReturn(Optional.of(eq));
		when(equipmentBorrowRepository.sumQuantityByEquipmentIdAndStatusIn(eq(303L), any())).thenReturn(0L);

		GlobalException ex = assertThrows(GlobalException.class, () -> equipmentService.updateEquipment(
				10L,
				100L,
				303L,
				UpdateEquipmentRequestDto.builder().status(Equipment.Status.BORROWED).build(),
				1L
		));
		assertEquals(400, ex.getCode());
	}

	@Test
	void updateEquipment_cannotRevertBorrowedToAvailableWhileHeld() {
		Equipment eq = Equipment.builder()
				.id(304L)
				.laboratory(laboratory)
				.name("Centrifuge Pro")
				.trackingType(Equipment.TrackingType.INDIVIDUAL)
				.quantity(1)
				.status(Equipment.Status.BORROWED)
				.qrCode("qr-cent")
				.build();

		when(laboratoryService.findByIdAndOrganizationIdOrThrow(100L, 10L)).thenReturn(laboratory);
		when(equipmentRepository.findByIdAndLaboratoryId(304L, 100L)).thenReturn(Optional.of(eq));
		when(equipmentBorrowRepository.sumQuantityByEquipmentIdAndStatusIn(eq(304L), any())).thenReturn(1L);

		GlobalException ex = assertThrows(GlobalException.class, () -> equipmentService.updateEquipment(
				10L,
				100L,
				304L,
				UpdateEquipmentRequestDto.builder().status(Equipment.Status.AVAILABLE).build(),
				1L
		));
		assertEquals(400, ex.getCode());
	}

	@Test
	void updateEquipment_quantityPartialMaintenanceAndBrokenKeepsRemainingAvailable() {
		Equipment eq = Equipment.builder()
				.id(305L)
				.laboratory(laboratory)
				.name("Pipette Set")
				.trackingType(Equipment.TrackingType.QUANTITY)
				.quantity(10)
				.maintenanceQuantity(0)
				.brokenQuantity(0)
				.status(Equipment.Status.AVAILABLE)
				.qrCode("qr-pipette")
				.build();

		when(laboratoryService.findByIdAndOrganizationIdOrThrow(100L, 10L)).thenReturn(laboratory);
		when(equipmentRepository.findByIdAndLaboratoryId(305L, 100L)).thenReturn(Optional.of(eq));
		when(equipmentBorrowRepository.sumQuantityByEquipmentIdAndStatusIn(eq(305L), any())).thenReturn(2L);
		when(equipmentRepository.save(any(Equipment.class))).thenAnswer(inv -> inv.getArgument(0));
		when(userService.findByIdOrThrow(1L)).thenReturn(manager);
		when(laboratoryManagerService.isLabOrOrgManager(10L, 100L, 1L)).thenReturn(true);

		EquipmentResponseDto updated = equipmentService.updateEquipment(
				10L,
				100L,
				305L,
				UpdateEquipmentRequestDto.builder()
						.maintenanceQuantity(2)
						.brokenQuantity(1)
						.build(),
				1L
		);

		assertEquals(Equipment.Status.AVAILABLE, updated.getStatus());
		assertEquals(10, updated.getQuantity());
		assertEquals(2, updated.getBorrowedQuantity());
		assertEquals(2, updated.getMaintenanceQuantity());
		assertEquals(1, updated.getBrokenQuantity());
		assertEquals(5, updated.getAvailableQuantity());
		verify(auditLogService).record(eq(organization), eq(laboratory), eq(manager), eq("EQUIPMENT_STATUS_CHANGED"), eq("EQUIPMENT"), eq(305L), any(), any());
	}

	@Test
	void updateEquipment_quantityBreakdownExceedingTotalThrows() {
		Equipment eq = Equipment.builder()
				.id(306L)
				.laboratory(laboratory)
				.name("Flask 250ml")
				.trackingType(Equipment.TrackingType.QUANTITY)
				.quantity(10)
				.maintenanceQuantity(0)
				.brokenQuantity(0)
				.status(Equipment.Status.AVAILABLE)
				.qrCode("qr-flask")
				.build();

		when(laboratoryService.findByIdAndOrganizationIdOrThrow(100L, 10L)).thenReturn(laboratory);
		when(equipmentRepository.findByIdAndLaboratoryId(306L, 100L)).thenReturn(Optional.of(eq));
		when(equipmentBorrowRepository.sumQuantityByEquipmentIdAndStatusIn(eq(306L), any())).thenReturn(4L);

		GlobalException ex = assertThrows(GlobalException.class, () -> equipmentService.updateEquipment(
				10L,
				100L,
				306L,
				UpdateEquipmentRequestDto.builder()
						.maintenanceQuantity(4)
						.brokenQuantity(3)
						.build(),
				1L
		));
		assertEquals(400, ex.getCode());
	}

	@Test
	void updateEquipment_quantityAllNonBorrowedMaintenanceSetsMaintenanceOrBorrowed() {
		Equipment eq = Equipment.builder()
				.id(307L)
				.laboratory(laboratory)
				.name("Multimeter")
				.trackingType(Equipment.TrackingType.QUANTITY)
				.quantity(5)
				.maintenanceQuantity(0)
				.brokenQuantity(0)
				.status(Equipment.Status.AVAILABLE)
				.qrCode("qr-mm")
				.build();

		when(laboratoryService.findByIdAndOrganizationIdOrThrow(100L, 10L)).thenReturn(laboratory);
		when(equipmentRepository.findByIdAndLaboratoryId(307L, 100L)).thenReturn(Optional.of(eq));
		when(equipmentBorrowRepository.sumQuantityByEquipmentIdAndStatusIn(eq(307L), any())).thenReturn(0L);
		when(equipmentRepository.save(any(Equipment.class))).thenAnswer(inv -> inv.getArgument(0));
		when(userService.findByIdOrThrow(1L)).thenReturn(manager);
		when(laboratoryManagerService.isLabOrOrgManager(10L, 100L, 1L)).thenReturn(true);

		EquipmentResponseDto allMaint = equipmentService.updateEquipment(
				10L,
				100L,
				307L,
				UpdateEquipmentRequestDto.builder()
						.maintenanceQuantity(3)
						.brokenQuantity(2)
						.build(),
				1L
		);
		assertEquals(Equipment.Status.MAINTENANCE, allMaint.getStatus());
		assertEquals(0, allMaint.getAvailableQuantity());

		when(equipmentBorrowRepository.sumQuantityByEquipmentIdAndStatusIn(eq(307L), any())).thenReturn(1L);
		EquipmentResponseDto heldAndMaint = equipmentService.updateEquipment(
				10L,
				100L,
				307L,
				UpdateEquipmentRequestDto.builder()
						.maintenanceQuantity(2)
						.brokenQuantity(2)
						.build(),
				1L
		);
		assertEquals(Equipment.Status.BORROWED, heldAndMaint.getStatus());
		assertEquals(0, heldAndMaint.getAvailableQuantity());
	}

}
