package com.thienbao.laboratorymanagement.backend;

import com.thienbao.laboratorymanagement.backend.common.exception.entity.GlobalException;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.entity.User;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.service.UserService;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.dto.CreateLaboratoryRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.dto.LaboratoryResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.dto.UpdateLaboratoryRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.entity.Laboratory;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.mapper.LaboratoryMapper;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.repository.LaboratoryRepository;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.service.LaboratoryService;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.mapper.LaboratoryManagerMapper;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.repository.LaboratoryManagerRepository;
import com.thienbao.laboratorymanagement.backend.domain.org.entity.Organization;
import com.thienbao.laboratorymanagement.backend.domain.org.service.OrganizationService;
import com.thienbao.laboratorymanagement.backend.domain.org_user.entity.OrganizationUser;
import com.thienbao.laboratorymanagement.backend.domain.org_user.service.OrganizationUserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mapstruct.factory.Mappers;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class LaboratoryServiceTest {

	@Mock
	LaboratoryRepository laboratoryRepository;

	@Mock
	LaboratoryManagerRepository laboratoryManagerRepository;

	@Mock
	OrganizationService organizationService;

	@Mock
	OrganizationUserService organizationUserService;

	@Mock
	UserService userService;

	LaboratoryMapper laboratoryMapper;
	LaboratoryManagerMapper laboratoryManagerMapper;
	LaboratoryService laboratoryService;

	Organization organization;
	User manager;
	User member;

	@BeforeEach
	void setUp() {
		laboratoryMapper = Mappers.getMapper(LaboratoryMapper.class);
		laboratoryManagerMapper = Mappers.getMapper(LaboratoryManagerMapper.class);
		laboratoryService = new LaboratoryService(
				org.mockito.Mockito.mock(com.thienbao.laboratorymanagement.backend.domain.workflow.WorkflowGuard.class),
				laboratoryRepository,
				laboratoryManagerRepository,
				organizationService,
				organizationUserService,
				userService,
				laboratoryMapper,
				laboratoryManagerMapper
		);

		manager = User.builder()
				.id(1L)
				.username("manager1")
				.displayName("Manager One")
				.email("manager1@example.com")
				.build();

		member = User.builder()
				.id(2L)
				.username("member2")
				.displayName("Member Two")
				.email("member2@example.com")
				.build();

		organization = Organization.builder()
				.id(10L)
				.name("Bio Research")
				.code("BIORES1")
				.privacy(Organization.Privacy.PRIVATE)
				.creator(manager)
				.build();
	}

	@Test
	void createLaboratory_successDefaultsActiveAndTrimsFields() {
		CreateLaboratoryRequestDto request = CreateLaboratoryRequestDto.builder()
				.name("  Chemistry Lab A  ")
				.description("  Analytical chemistry laboratory  ")
				.location("   ")
				.build();

		when(organizationService.findByIdOrThrow(10L)).thenReturn(organization);
		when(laboratoryRepository.existsByOrganizationIdAndNameIgnoreCase(10L, "Chemistry Lab A"))
				.thenReturn(false);
		when(userService.findByIdOrThrow(1L)).thenReturn(manager);
		when(laboratoryRepository.save(any(Laboratory.class))).thenAnswer(invocation -> {
			Laboratory saved = invocation.getArgument(0);
			saved.setId(100L);
			return saved;
		});

		LaboratoryResponseDto result = laboratoryService.createLaboratory(10L, request, 1L);

		assertEquals(100L, result.getId());
		assertEquals(10L, result.getOrganizationId());
		assertEquals("Chemistry Lab A", result.getName());
		assertEquals("Analytical chemistry laboratory", result.getDescription());
		assertNull(result.getLocation());
		assertEquals(Laboratory.Status.ACTIVE, result.getStatus());
		assertEquals(1L, result.getCreatorUserId());
		assertNotNull(result.getCreatedAt());
		verify(organizationUserService).requireManager(10L, 1L);
	}

	@Test
	void createLaboratory_blankNameThrowsInvalidRequest() {
		CreateLaboratoryRequestDto request = CreateLaboratoryRequestDto.builder()
				.name("   ")
				.build();

		when(organizationService.findByIdOrThrow(10L)).thenReturn(organization);

		GlobalException ex = assertThrows(
				GlobalException.class,
				() -> laboratoryService.createLaboratory(10L, request, 1L)
		);
		assertEquals(400, ex.getCode());
		verify(laboratoryRepository, never()).save(any());
	}

	@Test
	void createLaboratory_duplicateNameThrowsAlreadyExists() {
		CreateLaboratoryRequestDto request = CreateLaboratoryRequestDto.builder()
				.name("Physics Lab")
				.build();

		when(organizationService.findByIdOrThrow(10L)).thenReturn(organization);
		when(laboratoryRepository.existsByOrganizationIdAndNameIgnoreCase(10L, "Physics Lab"))
				.thenReturn(true);

		GlobalException ex = assertThrows(
				GlobalException.class,
				() -> laboratoryService.createLaboratory(10L, request, 1L)
		);
		assertEquals(409, ex.getCode());
		verify(laboratoryRepository, never()).save(any());
	}

	@Test
	void createLaboratory_nonManagerForbidden() {
		CreateLaboratoryRequestDto request = CreateLaboratoryRequestDto.builder()
				.name("Physics Lab")
				.build();

		when(organizationService.findByIdOrThrow(10L)).thenReturn(organization);
		doThrow(new GlobalException(GlobalException.Type.FORBIDDEN, "No management permission"))
				.when(organizationUserService).requireManager(10L, 2L);

		GlobalException ex = assertThrows(
				GlobalException.class,
				() -> laboratoryService.createLaboratory(10L, request, 2L)
		);
		assertEquals(403, ex.getCode());
		verify(laboratoryRepository, never()).save(any());
	}

	@Test
	void getOrganizationLaboratories_memberSuccessAllAndStatusFiltered() {
		Laboratory labActive = Laboratory.builder()
				.id(101L)
				.organization(organization)
				.creator(manager)
				.name("Lab Active")
				.status(Laboratory.Status.ACTIVE)
				.createdAt(Instant.now())
				.build();
		Laboratory labInactive = Laboratory.builder()
				.id(102L)
				.organization(organization)
				.creator(manager)
				.name("Lab Inactive")
				.status(Laboratory.Status.INACTIVE)
				.createdAt(Instant.now())
				.build();

		when(organizationUserService.isUserInOrganization(10L, 2L)).thenReturn(true);
		when(laboratoryRepository.findAll(
				any(org.springframework.data.jpa.domain.Specification.class),
				any(org.springframework.data.domain.Pageable.class)
		)).thenReturn(new org.springframework.data.domain.PageImpl<>(List.of(labActive, labInactive)))
				.thenReturn(new org.springframework.data.domain.PageImpl<>(List.of(labInactive)));

		var pageable = org.springframework.data.domain.PageRequest.of(0, 10);
		var all = laboratoryService.getOrganizationLaboratories(10L, null, null, 2L, pageable);
		assertEquals(2, all.getContent().size());
		assertEquals(2L, all.getTotalElements());

		var inactiveOnly = laboratoryService.getOrganizationLaboratories(
				10L,
				Laboratory.Status.INACTIVE,
				"Inactive",
				2L,
				pageable
		);
		assertEquals(1, inactiveOnly.getContent().size());
		assertEquals("Lab Inactive", inactiveOnly.getContent().get(0).getName());
	}

	@Test
	void getOrganizationLaboratories_nonMemberForbidden() {
		when(organizationUserService.isUserInOrganization(10L, 99L)).thenReturn(false);

		GlobalException ex = assertThrows(
				GlobalException.class,
				() -> laboratoryService.getOrganizationLaboratories(
						10L,
						null,
						null,
						99L,
						org.springframework.data.domain.PageRequest.of(0, 10)
				)
		);
		assertEquals(403, ex.getCode());
		verify(laboratoryRepository, never()).findAll(
				any(org.springframework.data.jpa.domain.Specification.class),
				any(org.springframework.data.domain.Pageable.class)
		);
	}

	@Test
	void updateLaboratory_successAndDuplicateNameConflict() {
		Laboratory existing = Laboratory.builder()
				.id(101L)
				.organization(organization)
				.creator(manager)
				.name("Old Lab")
				.description("Old desc")
				.location("Room 101")
				.status(Laboratory.Status.ACTIVE)
				.createdAt(Instant.now())
				.build();

		OrganizationUser ownerMembership = OrganizationUser.builder()
				.id(10L)
				.organization(organization)
				.user(manager)
				.role(OrganizationUser.Role.OWNER)
				.build();
		when(organizationUserService.findMember(10L, 1L)).thenReturn(Optional.of(ownerMembership));
		when(laboratoryRepository.findByIdAndOrganizationId(101L, 10L)).thenReturn(Optional.of(existing));
		when(laboratoryRepository.existsByOrganizationIdAndNameIgnoreCaseAndIdNot(10L, "New Lab", 101L))
				.thenReturn(false);
		when(laboratoryRepository.save(any(Laboratory.class))).thenAnswer(inv -> inv.getArgument(0));

		UpdateLaboratoryRequestDto validUpdate = UpdateLaboratoryRequestDto.builder()
				.name("  New Lab  ")
				.description("  Updated desc ")
				.location("Building B - 202")
				.status(Laboratory.Status.INACTIVE)
				.build();

		LaboratoryResponseDto updated = laboratoryService.updateLaboratory(10L, 101L, validUpdate, 1L);
		assertEquals("New Lab", updated.getName());
		assertEquals("Updated desc", updated.getDescription());
		assertEquals("Building B - 202", updated.getLocation());
		assertEquals(Laboratory.Status.INACTIVE, updated.getStatus());

		when(laboratoryRepository.existsByOrganizationIdAndNameIgnoreCaseAndIdNot(10L, "Taken Lab", 101L))
				.thenReturn(true);
		UpdateLaboratoryRequestDto duplicateUpdate = UpdateLaboratoryRequestDto.builder()
				.name("Taken Lab")
				.build();

		GlobalException conflict = assertThrows(
				GlobalException.class,
				() -> laboratoryService.updateLaboratory(10L, 101L, duplicateUpdate, 1L)
		);
		assertEquals(409, conflict.getCode());
	}

	@Test
	void updateLaboratoryStatus_successAndNullStatusInvalid() {
		Laboratory existing = Laboratory.builder()
				.id(101L)
				.organization(organization)
				.creator(manager)
				.name("Bio Lab")
				.status(Laboratory.Status.ACTIVE)
				.createdAt(Instant.now())
				.build();

		OrganizationUser ownerMembership = OrganizationUser.builder()
				.id(10L)
				.organization(organization)
				.user(manager)
				.role(OrganizationUser.Role.OWNER)
				.build();
		when(organizationUserService.findMember(10L, 1L)).thenReturn(Optional.of(ownerMembership));
		when(laboratoryRepository.findByIdAndOrganizationId(101L, 10L)).thenReturn(Optional.of(existing));
		when(laboratoryRepository.save(any(Laboratory.class))).thenAnswer(inv -> inv.getArgument(0));

		LaboratoryResponseDto result = laboratoryService.updateLaboratoryStatus(
				10L,
				101L,
				Laboratory.Status.INACTIVE,
				1L
		);
		assertEquals(Laboratory.Status.INACTIVE, result.getStatus());

		GlobalException invalid = assertThrows(
				GlobalException.class,
				() -> laboratoryService.updateLaboratoryStatus(10L, 101L, null, 1L)
		);
		assertEquals(400, invalid.getCode());
	}

	@Test
	void deleteLaboratory_successAndNotFound() {
		Laboratory existing = Laboratory.builder()
				.id(101L)
				.organization(organization)
				.creator(manager)
				.name("Bio Lab")
				.status(Laboratory.Status.ACTIVE)
				.createdAt(Instant.now())
				.build();

		when(laboratoryRepository.findByIdAndOrganizationId(101L, 10L)).thenReturn(Optional.of(existing));
		laboratoryService.deleteLaboratory(10L, 101L, 1L);
		verify(laboratoryRepository).delete(existing);

		when(laboratoryRepository.findByIdAndOrganizationId(999L, 10L)).thenReturn(Optional.empty());
		GlobalException notFound = assertThrows(
				GlobalException.class,
				() -> laboratoryService.deleteLaboratory(10L, 999L, 1L)
		);
		assertEquals(404, notFound.getCode());
	}

	@Test
	void updateLaboratory_assignedLabManagerSuccess() {
		Laboratory existing = Laboratory.builder()
				.id(101L)
				.organization(organization)
				.creator(manager)
				.name("Bio Lab")
				.status(Laboratory.Status.ACTIVE)
				.createdAt(Instant.now())
				.build();
		OrganizationUser labManagerMembership = OrganizationUser.builder()
				.id(20L)
				.organization(organization)
				.user(member)
				.role(OrganizationUser.Role.LABORATORY_MANAGER)
				.build();

		when(organizationUserService.findMember(10L, 2L)).thenReturn(Optional.of(labManagerMembership));
		when(laboratoryManagerRepository.existsByLaboratoryIdAndOrganizationUserUserId(101L, 2L)).thenReturn(true);
		when(laboratoryRepository.findByIdAndOrganizationId(101L, 10L)).thenReturn(Optional.of(existing));
		when(laboratoryRepository.save(any(Laboratory.class))).thenAnswer(inv -> inv.getArgument(0));

		LaboratoryResponseDto updated = laboratoryService.updateLaboratoryStatus(10L, 101L, Laboratory.Status.INACTIVE, 2L);
		assertEquals(Laboratory.Status.INACTIVE, updated.getStatus());
	}

}
