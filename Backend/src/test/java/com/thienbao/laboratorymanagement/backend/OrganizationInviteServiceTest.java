package com.thienbao.laboratorymanagement.backend;

import com.thienbao.laboratorymanagement.backend.common.exception.entity.GlobalException;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.entity.User;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.service.UserService;
import com.thienbao.laboratorymanagement.backend.domain.org.entity.Organization;
import com.thienbao.laboratorymanagement.backend.domain.org.service.OrganizationService;
import com.thienbao.laboratorymanagement.backend.domain.org_invite.dto.CreateInviteRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.org_invite.dto.OrganizationInviteResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.org_invite.entity.OrganizationInvite;
import com.thienbao.laboratorymanagement.backend.domain.org_invite.mapper.OrganizationInviteMapper;
import com.thienbao.laboratorymanagement.backend.domain.org_invite.repository.OrganizationInviteRepository;
import com.thienbao.laboratorymanagement.backend.domain.org_invite.service.OrganizationInviteService;
import com.thienbao.laboratorymanagement.backend.domain.org_user.entity.OrganizationUser;
import com.thienbao.laboratorymanagement.backend.domain.org_user.service.OrganizationUserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mapstruct.factory.Mappers;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OrganizationInviteServiceTest {

	@Mock
	OrganizationInviteRepository organizationInviteRepository;

	@Mock
	OrganizationService organizationService;

	@Mock
	OrganizationUserService organizationUserService;

	@Mock
	UserService userService;

	OrganizationInviteMapper organizationInviteMapper;
	OrganizationInviteService organizationInviteService;

	Organization organization;
	User manager;
	User targetUser;

	@BeforeEach
	void setUp() {
		organizationInviteMapper = Mappers.getMapper(OrganizationInviteMapper.class);
		organizationInviteService = new OrganizationInviteService(
				organizationInviteRepository,
				organizationService,
				organizationUserService,
				userService,
				organizationInviteMapper
		);

		manager = User.builder()
				.id(1L)
				.username("manager1")
				.displayName("Manager One")
				.email("manager1@example.com")
				.build();

		targetUser = User.builder()
				.id(2L)
				.username("member2")
				.displayName("Member Two")
				.email("member2@example.com")
				.build();

		organization = Organization.builder()
				.id(10L)
				.name("Bio Lab")
				.code("BIOLAB1")
				.privacy(Organization.Privacy.PRIVATE)
				.creator(manager)
				.build();
	}

	@Test
	void sendInvite_byIdentifierSuccess() {
		CreateInviteRequestDto request = CreateInviteRequestDto.builder()
				.identifier("member2@example.com")
				.build();

		when(organizationService.findByIdOrThrow(10L)).thenReturn(organization);
		when(userService.findByIdOrThrow(1L)).thenReturn(manager);
		when(userService.findByUsernameOrEmailOrThrow("member2@example.com")).thenReturn(targetUser);
		when(organizationUserService.isUserInOrganization(10L, 2L)).thenReturn(false);
		when(organizationInviteRepository.existsByOrganizationIdAndReceiverIdAndStatus(
				10L, 2L, OrganizationInvite.Status.PENDING
		)).thenReturn(false);
		when(organizationInviteRepository.save(any(OrganizationInvite.class))).thenAnswer(invocation -> {
			OrganizationInvite saved = invocation.getArgument(0);
			saved.setId(100L);
			return saved;
		});

		OrganizationInviteResponseDto result = organizationInviteService.sendInvite(10L, request, 1L);

		assertEquals(100L, result.getId());
		assertEquals(10L, result.getOrganizationId());
		assertEquals("Bio Lab", result.getOrganizationName());
		assertEquals(1L, result.getSenderUserId());
		assertEquals(2L, result.getReceiverUserId());
		assertEquals(OrganizationInvite.Status.PENDING, result.getStatus());
		assertNotNull(result.getSentAt());
	}

	@Test
	void sendInvite_selfInviteRejected() {
		CreateInviteRequestDto request = CreateInviteRequestDto.builder()
				.username("manager1")
				.build();

		when(organizationService.findByIdOrThrow(10L)).thenReturn(organization);
		when(userService.findByIdOrThrow(1L)).thenReturn(manager);
		when(userService.findByUsernameOrThrow("manager1")).thenReturn(manager);

		GlobalException ex = assertThrows(
				GlobalException.class,
				() -> organizationInviteService.sendInvite(10L, request, 1L)
		);
		assertEquals(400, ex.getCode());
	}

	@Test
	void sendInvite_alreadyMemberRejected() {
		CreateInviteRequestDto request = CreateInviteRequestDto.builder()
				.username("member2")
				.build();

		when(organizationService.findByIdOrThrow(10L)).thenReturn(organization);
		when(userService.findByIdOrThrow(1L)).thenReturn(manager);
		when(userService.findByUsernameOrThrow("member2")).thenReturn(targetUser);
		when(organizationUserService.isUserInOrganization(10L, 2L)).thenReturn(true);

		GlobalException ex = assertThrows(
				GlobalException.class,
				() -> organizationInviteService.sendInvite(10L, request, 1L)
		);
		assertEquals(409, ex.getCode());
	}

	@Test
	void sendInvite_duplicatePendingRejected() {
		CreateInviteRequestDto request = CreateInviteRequestDto.builder()
				.username("member2")
				.build();

		when(organizationService.findByIdOrThrow(10L)).thenReturn(organization);
		when(userService.findByIdOrThrow(1L)).thenReturn(manager);
		when(userService.findByUsernameOrThrow("member2")).thenReturn(targetUser);
		when(organizationUserService.isUserInOrganization(10L, 2L)).thenReturn(false);
		when(organizationInviteRepository.existsByOrganizationIdAndReceiverIdAndStatus(
				10L, 2L, OrganizationInvite.Status.PENDING
		)).thenReturn(true);

		GlobalException ex = assertThrows(
				GlobalException.class,
				() -> organizationInviteService.sendInvite(10L, request, 1L)
		);
		assertEquals(409, ex.getCode());
	}

	@Test
	void sendInvite_nonManagerForbidden() {
		CreateInviteRequestDto request = CreateInviteRequestDto.builder()
				.username("member2")
				.build();

		when(organizationService.findByIdOrThrow(10L)).thenReturn(organization);
		doThrow(new GlobalException(GlobalException.Type.FORBIDDEN, "No management permission"))
				.when(organizationUserService).requireManager(10L, 99L);

		GlobalException ex = assertThrows(
				GlobalException.class,
				() -> organizationInviteService.sendInvite(10L, request, 99L)
		);
		assertEquals(403, ex.getCode());
		verify(organizationInviteRepository, never()).save(any());
	}

	@Test
	void approveInvite_successAddsMemberAndMarksApproved() {
		OrganizationInvite invite = OrganizationInvite.create(organization, manager, targetUser);
		invite.setId(50L);

		when(organizationInviteRepository.findById(50L)).thenReturn(Optional.of(invite));
		when(organizationUserService.isUserInOrganization(10L, 2L)).thenReturn(false);
		when(organizationInviteRepository.save(any(OrganizationInvite.class))).thenAnswer(inv -> inv.getArgument(0));

		OrganizationInviteResponseDto result = organizationInviteService.approveInvite(50L, 2L);

		assertEquals(OrganizationInvite.Status.APPROVED, result.getStatus());
		assertNotNull(result.getRespondedAt());
		verify(organizationUserService).createMember(organization, targetUser, OrganizationUser.Role.MEMBER);
	}

	@Test
	void approveInvite_nonReceiverForbidden() {
		OrganizationInvite invite = OrganizationInvite.create(organization, manager, targetUser);
		invite.setId(50L);

		when(organizationInviteRepository.findById(50L)).thenReturn(Optional.of(invite));

		GlobalException ex = assertThrows(
				GlobalException.class,
				() -> organizationInviteService.approveInvite(50L, 1L)
		);
		assertEquals(403, ex.getCode());
		verify(organizationUserService, never()).createMember(any(), any(), any());
	}

	@Test
	void approveInvite_nonPendingInvalid() {
		OrganizationInvite invite = OrganizationInvite.create(organization, manager, targetUser);
		invite.setId(50L);
		invite.reject();

		when(organizationInviteRepository.findById(50L)).thenReturn(Optional.of(invite));

		GlobalException ex = assertThrows(
				GlobalException.class,
				() -> organizationInviteService.approveInvite(50L, 2L)
		);
		assertEquals(400, ex.getCode());
	}

	@Test
	void rejectInvite_successAndNonReceiverForbidden() {
		OrganizationInvite invite = OrganizationInvite.create(organization, manager, targetUser);
		invite.setId(51L);

		when(organizationInviteRepository.findById(51L)).thenReturn(Optional.of(invite));
		GlobalException forbidden = assertThrows(
				GlobalException.class,
				() -> organizationInviteService.rejectInvite(51L, 1L)
		);
		assertEquals(403, forbidden.getCode());

		when(organizationInviteRepository.save(any(OrganizationInvite.class))).thenAnswer(inv -> inv.getArgument(0));
		OrganizationInviteResponseDto result = organizationInviteService.rejectInvite(51L, 2L);
		assertEquals(OrganizationInvite.Status.REJECTED, result.getStatus());
		assertNotNull(result.getRespondedAt());
	}

	@Test
	void cancelInvite_successByManagerAndNonPendingInvalid() {
		OrganizationInvite invite = OrganizationInvite.create(organization, manager, targetUser);
		invite.setId(52L);

		when(organizationInviteRepository.findById(52L)).thenReturn(Optional.of(invite));
		when(organizationInviteRepository.save(any(OrganizationInvite.class))).thenAnswer(inv -> inv.getArgument(0));

		OrganizationInviteResponseDto result = organizationInviteService.cancelInvite(52L, 1L);
		assertEquals(OrganizationInvite.Status.CANCELLED, result.getStatus());
		assertNotNull(result.getRespondedAt());
		verify(organizationUserService).requireManager(10L, 1L);

		GlobalException invalid = assertThrows(
				GlobalException.class,
				() -> organizationInviteService.cancelInvite(52L, 1L)
		);
		assertEquals(400, invalid.getCode());
	}

}
