package com.thienbao.laboratorymanagement.backend.domain.org_invite.service;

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
import com.thienbao.laboratorymanagement.backend.domain.org_user.entity.OrganizationUser;
import com.thienbao.laboratorymanagement.backend.domain.org_user.service.OrganizationUserService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@RequiredArgsConstructor
@Service
public class OrganizationInviteService {

	OrganizationInviteRepository organizationInviteRepository;
	OrganizationService organizationService;
	OrganizationUserService organizationUserService;
	UserService userService;
	OrganizationInviteMapper organizationInviteMapper;

	@Transactional
	public OrganizationInviteResponseDto sendInvite(
			Long orgId,
			CreateInviteRequestDto request,
			Long currentUserId
	) {
		Organization organization = organizationService.findByIdOrThrow(orgId);
		organizationUserService.requireManager(orgId, currentUserId);
		User sender = userService.findByIdOrThrow(currentUserId);
		User receiver = resolveTargetUser(request);

		if (receiver.getId().equals(currentUserId)) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"You cannot invite yourself to the organization"
			);
		}

		if (organizationUserService.isUserInOrganization(orgId, receiver.getId())) {
			throw new GlobalException(
					GlobalException.Type.ALREADY_EXISTS,
					"User is already a member of this organization"
			);
		}

		if (organizationInviteRepository.existsByOrganizationIdAndReceiverIdAndStatus(
				orgId,
				receiver.getId(),
				OrganizationInvite.Status.PENDING
		)) {
			throw new GlobalException(
					GlobalException.Type.ALREADY_EXISTS,
					"A pending invitation already exists for this user"
			);
		}

		OrganizationInvite invite = OrganizationInvite.create(organization, sender, receiver);
		OrganizationInvite saved = organizationInviteRepository.save(invite);
		return organizationInviteMapper.toDto(saved);
	}

	@Transactional(readOnly = true)
	public List<OrganizationInviteResponseDto> getOrganizationInvites(
			Long orgId,
			OrganizationInvite.Status status,
			Long currentUserId
	) {
		organizationService.throwIfNotExistsById(orgId);
		organizationUserService.requireManager(orgId, currentUserId);

		List<OrganizationInvite> invites;
		if (status != null) {
			invites = organizationInviteRepository.findAllByOrganizationIdAndStatusOrderBySentAtDesc(orgId, status);
		} else {
			invites = organizationInviteRepository.findAllByOrganizationIdOrderBySentAtDesc(orgId);
		}

		return organizationInviteMapper.toDtoList(invites);
	}

	@Transactional(readOnly = true)
	public List<OrganizationInviteResponseDto> getMyInvites(
			OrganizationInvite.Status status,
			Long currentUserId
	) {
		List<OrganizationInvite> invites;
		if (status != null) {
			invites = organizationInviteRepository.findAllByReceiverIdAndStatusOrderBySentAtDesc(currentUserId, status);
		} else {
			invites = organizationInviteRepository.findAllByReceiverIdOrderBySentAtDesc(currentUserId);
		}

		return organizationInviteMapper.toDtoList(invites);
	}

	@Transactional
	public OrganizationInviteResponseDto approveInvite(Long inviteId, Long currentUserId) {
		OrganizationInvite invite = findByIdOrThrow(inviteId);

		if (!invite.isPending()) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Invitation is not pending (current status: " + invite.getStatus() + ")"
			);
		}

		if (!invite.getReceiver().getId().equals(currentUserId)) {
			throw new GlobalException(
					GlobalException.Type.FORBIDDEN,
					"You can only respond to invitations sent to you"
			);
		}

		if (!organizationUserService.isUserInOrganization(
				invite.getOrganization().getId(),
				invite.getReceiver().getId()
		)) {
			organizationUserService.createMember(
					invite.getOrganization(),
					invite.getReceiver(),
					OrganizationUser.Role.MEMBER
			);
		}

		invite.approve();
		OrganizationInvite saved = organizationInviteRepository.save(invite);
		return organizationInviteMapper.toDto(saved);
	}

	@Transactional
	public OrganizationInviteResponseDto rejectInvite(Long inviteId, Long currentUserId) {
		OrganizationInvite invite = findByIdOrThrow(inviteId);

		if (!invite.isPending()) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Invitation is not pending (current status: " + invite.getStatus() + ")"
			);
		}

		if (!invite.getReceiver().getId().equals(currentUserId)) {
			throw new GlobalException(
					GlobalException.Type.FORBIDDEN,
					"You can only respond to invitations sent to you"
			);
		}

		invite.reject();
		OrganizationInvite saved = organizationInviteRepository.save(invite);
		return organizationInviteMapper.toDto(saved);
	}

	@Transactional
	public OrganizationInviteResponseDto cancelInvite(Long inviteId, Long currentUserId) {
		OrganizationInvite invite = findByIdOrThrow(inviteId);

		if (!invite.isPending()) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Invitation is not pending (current status: " + invite.getStatus() + ")"
			);
		}

		organizationUserService.requireManager(invite.getOrganization().getId(), currentUserId);

		invite.cancel();
		OrganizationInvite saved = organizationInviteRepository.save(invite);
		return organizationInviteMapper.toDto(saved);
	}

	@Transactional(readOnly = true)
	public OrganizationInvite findByIdOrThrow(Long id) {
		return organizationInviteRepository
				.findById(id)
				.orElseThrow(() ->
						new GlobalException(GlobalException.Type.NOT_FOUND, "Invitation not found with ID: " + id)
				);
	}

	private User resolveTargetUser(CreateInviteRequestDto request) {
		if (request == null) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"User ID, username, or email must be provided"
			);
		}
		if (request.getUserId() != null) {
			return userService.findByIdOrThrow(request.getUserId());
		}
		if (request.getIdentifier() != null && !request.getIdentifier().isBlank()) {
			return userService.findByUsernameOrEmailOrThrow(request.getIdentifier());
		}
		if (request.getUsername() != null && !request.getUsername().isBlank()) {
			return userService.findByUsernameOrThrow(request.getUsername().trim());
		}
		if (request.getEmail() != null && !request.getEmail().isBlank()) {
			return userService.findByEmailOrThrow(request.getEmail().trim());
		}
		throw new GlobalException(
				GlobalException.Type.INVALID_REQUEST,
				"User ID, username, or email must be provided"
		);
	}

}
