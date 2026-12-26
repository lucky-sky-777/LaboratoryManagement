package com.thienbao.laboratorymanagement.backend.domain.org_user.service;

import com.thienbao.laboratorymanagement.backend.common.dto.PageResponseDto;
import com.thienbao.laboratorymanagement.backend.common.util.PaginationUtils;
import com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.repository.EquipmentBorrowRepository;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_booking.repository.LaboratoryBookingRepository;
import com.thienbao.laboratorymanagement.backend.domain.org_invite.entity.OrganizationInvite;
import com.thienbao.laboratorymanagement.backend.domain.org_invite.repository.OrganizationInviteRepository;
import com.thienbao.laboratorymanagement.backend.domain.org_user.dto.PersonalWorkspaceSummaryDto;
import com.thienbao.laboratorymanagement.backend.domain.workflow.WorkflowGuard;
import com.thienbao.laboratorymanagement.backend.common.exception.entity.GlobalException;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.entity.User;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.service.UserService;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.repository.LaboratoryManagerRepository;
import com.thienbao.laboratorymanagement.backend.domain.org.entity.Organization;
import com.thienbao.laboratorymanagement.backend.domain.org.service.OrganizationService;
import com.thienbao.laboratorymanagement.backend.domain.org_join_request.entity.OrganizationJoinRequest;
import com.thienbao.laboratorymanagement.backend.domain.org_join_request.repository.OrganizationJoinRequestRepository;
import com.thienbao.laboratorymanagement.backend.domain.org_user.dto.AddMemberRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.org_user.dto.OrganizationUserResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.org_user.entity.OrganizationUser;
import com.thienbao.laboratorymanagement.backend.domain.org_user.mapper.OrganizationUserMapper;
import com.thienbao.laboratorymanagement.backend.domain.org_user.repository.OrganizationUserRepository;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Subquery;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@RequiredArgsConstructor
@Service
public class OrganizationUserService {

	private static final Set<String> ALLOWED_MEMBER_SORTS = Set.of("joinedAt", "id");
	private static final List<OrganizationUser.Role> MANAGER_ROLES = List.of(
			OrganizationUser.Role.OWNER,
			OrganizationUser.Role.ORGANIZATION_MANAGER,
			OrganizationUser.Role.LABORATORY_MANAGER
	);
	private static final List<OrganizationUser.Role> ORG_MANAGER_ROLES = List.of(
			OrganizationUser.Role.OWNER,
			OrganizationUser.Role.ORGANIZATION_MANAGER
	);

	WorkflowGuard workflow;
	Clock clock;

	OrganizationUserRepository organizationUserRepository;
	OrganizationJoinRequestRepository organizationJoinRequestRepository;
	OrganizationInviteRepository organizationInviteRepository;
	EquipmentBorrowRepository equipmentBorrowRepository;
	LaboratoryBookingRepository laboratoryBookingRepository;
	LaboratoryManagerRepository laboratoryManagerRepository;
	OrganizationService organizationService;
	UserService userService;
	OrganizationUserMapper organizationUserMapper;

	@Transactional(readOnly = true)
	public boolean isUserInOrganization(Long orgId, Long userId) {
		return organizationUserRepository.existsByOrganizationIdAndUserId(orgId, userId);
	}

	@Transactional(readOnly = true)
	public Optional<OrganizationUser> findMember(Long orgId, Long userId) {
		return organizationUserRepository.findByOrganizationIdAndUserId(orgId, userId);
	}

	@Transactional(readOnly = true)
	public OrganizationUser getMemberOrThrow(Long orgId, Long userId) {
		return organizationUserRepository
				.findByOrganizationIdAndUserId(orgId, userId)
				.orElseThrow(() ->
						new GlobalException(GlobalException.Type.NOT_FOUND, "User is not a member of this organization")
				);
	}

	@Transactional(readOnly = true)
	public boolean isOwner(Long orgId, Long userId) {
		return organizationUserRepository
				.findByOrganizationIdAndUserId(orgId, userId)
				.map(member -> OrganizationUser.Role.OWNER.equals(member.getRole()))
				.orElse(false);
	}

	@Transactional(readOnly = true)
	public boolean isManager(Long orgId, Long userId) {
		return organizationUserRepository
				.findByOrganizationIdAndUserId(orgId, userId)
				.map(member -> OrganizationUser.Role.OWNER.equals(member.getRole())
						|| OrganizationUser.Role.ORGANIZATION_MANAGER.equals(member.getRole()))
				.orElse(false);
	}

	@Transactional(readOnly = true)
	public void requireManager(Long orgId, Long userId) {
		OrganizationUser member = organizationUserRepository.findByOrganizationIdAndUserId(orgId, userId).orElse(null);
		boolean allowed = member != null
				&& (OrganizationUser.Role.OWNER.equals(member.getRole())
				|| OrganizationUser.Role.ORGANIZATION_MANAGER.equals(member.getRole()));
		if (!allowed) {
			throw new GlobalException(GlobalException.Type.FORBIDDEN, "You do not have management permissions for this organization");
		}
	}

	@Transactional(readOnly = true)
	public void requireOwner(Long orgId, Long userId) {
		OrganizationUser member = organizationUserRepository.findByOrganizationIdAndUserId(orgId, userId).orElse(null);
		if (member == null || !OrganizationUser.Role.OWNER.equals(member.getRole())) {
			throw new GlobalException(GlobalException.Type.FORBIDDEN, "Only the organization owner can perform this action");
		}
	}

	@Transactional(readOnly = true)
	public PageResponseDto<OrganizationUserResponseDto> getOrganizationMembers(
			Long orgId,
			String keyword,
			OrganizationUser.Role role,
			Long currentUserId,
			Pageable pageable
	) {
		organizationService.throwIfNotExistsById(orgId);
		if (!organizationUserRepository.existsByOrganizationIdAndUserId(orgId, currentUserId)) {
			throw new GlobalException(GlobalException.Type.FORBIDDEN, "You must be a member of this organization to view its members");
		}

		Pageable normalized = PaginationUtils.normalize(
				pageable,
				PaginationUtils.DEFAULT_SIZE,
				PaginationUtils.MAX_SIZE,
				Sort.by(Sort.Direction.DESC, "joinedAt"),
				ALLOWED_MEMBER_SORTS
		);
		String likePattern = PaginationUtils.toLikePattern(keyword);

		Specification<OrganizationUser> spec = (root, query, cb) -> {
			List<Predicate> predicates = new ArrayList<>();
			predicates.add(cb.equal(root.get("organization").get("id"), orgId));
			if (role != null) {
				predicates.add(cb.equal(root.get("role"), role));
			}
			if (likePattern != null) {
				Join<Object, Object> userJoin = root.join("user", JoinType.INNER);
				predicates.add(cb.or(
						cb.like(cb.lower(cb.coalesce(userJoin.get("displayName"), "")), likePattern, '\\'),
						cb.like(cb.lower(cb.coalesce(userJoin.get("username"), "")), likePattern, '\\'),
						cb.like(cb.lower(cb.coalesce(userJoin.get("email"), "")), likePattern, '\\')
				));
			}
			return cb.and(predicates.toArray(new Predicate[0]));
		};

		Page<OrganizationUser> members = organizationUserRepository.findAll(spec, normalized);
		return PageResponseDto.of(members, organizationUserMapper.toDtoList(members.getContent()));
	}

	@Transactional(readOnly = true)
	public PageResponseDto<OrganizationUserResponseDto> getMyOrganizations(
			Long currentUserId,
			String keyword,
			String roleGroup,
			Organization.Privacy privacy,
			String sortBy,
			Pageable pageable
	) {
		int pageNum = pageable == null || pageable.isUnpaged()
				? PaginationUtils.DEFAULT_PAGE
				: Math.max(0, pageable.getPageNumber());
		int rawSize = pageable == null || pageable.isUnpaged()
				? PaginationUtils.DEFAULT_SIZE
				: pageable.getPageSize();
		int pageSize = rawSize <= 0 ? PaginationUtils.DEFAULT_SIZE : Math.min(rawSize, PaginationUtils.MAX_SIZE);

		String resolvedSort = sortBy != null ? sortBy.trim().toLowerCase(Locale.ROOT) : "name";
		String likePattern = PaginationUtils.toLikePattern(keyword);
		String normalizedRoleGroup = roleGroup != null ? roleGroup.trim().toLowerCase(Locale.ROOT) : "all";

		Pageable effectivePageable = switch (resolvedSort) {
			case "members" -> PageRequest.of(pageNum, pageSize, Sort.unsorted());
			case "joined_at" -> PageRequest.of(
					pageNum,
					pageSize,
					Sort.by(Sort.Direction.DESC, "joinedAt").and(Sort.by(Sort.Direction.DESC, "id"))
			);
			default -> PageRequest.of(
					pageNum,
					pageSize,
					Sort.by(Sort.Direction.ASC, "organization.name").and(Sort.by(Sort.Direction.DESC, "id"))
			);
		};

		Specification<OrganizationUser> spec = (root, query, cb) -> {
			List<Predicate> predicates = new ArrayList<>();
			predicates.add(cb.equal(root.get("user").get("id"), currentUserId));

			if ("managed".equals(normalizedRoleGroup)) {
				predicates.add(root.get("role").in(MANAGER_ROLES));
			} else if ("joined".equals(normalizedRoleGroup)) {
				predicates.add(cb.equal(root.get("role"), OrganizationUser.Role.MEMBER));
			}

			Join<Object, Object> orgJoin = root.join("organization", JoinType.INNER);
			if (privacy != null) {
				predicates.add(cb.equal(orgJoin.get("privacy"), privacy));
			}
			if (likePattern != null) {
				Join<Object, Object> creatorJoin = orgJoin.join("creator", JoinType.LEFT);
				predicates.add(cb.or(
						cb.like(cb.lower(cb.coalesce(orgJoin.get("name"), "")), likePattern, '\\'),
						cb.like(cb.lower(cb.coalesce(orgJoin.get("code"), "")), likePattern, '\\'),
						cb.like(cb.lower(cb.coalesce(orgJoin.get("description"), "")), likePattern, '\\'),
						cb.like(cb.lower(cb.coalesce(creatorJoin.get("displayName"), "")), likePattern, '\\')
				));
			}

			if ("members".equals(resolvedSort)
					&& query.getResultType() != Long.class
					&& query.getResultType() != long.class) {
				Subquery<Long> countSub = query.subquery(Long.class);
				var ou2 = countSub.from(OrganizationUser.class);
				countSub.select(cb.count(ou2))
						.where(cb.equal(ou2.get("organization").get("id"), orgJoin.get("id")));
				query.orderBy(cb.desc(countSub), cb.desc(root.get("id")));
			}

			return cb.and(predicates.toArray(new Predicate[0]));
		};

		Page<OrganizationUser> page = organizationUserRepository.findAll(spec, effectivePageable);
		List<OrganizationUser> memberships = page.getContent();
		if (memberships.isEmpty()) {
			return PageResponseDto.of(page, List.of());
		}

		List<Long> orgIds = new ArrayList<>(memberships.size());
		List<Long> managedOrgIds = new ArrayList<>();
		for (OrganizationUser membership : memberships) {
			Long orgId = membership.getOrganization().getId();
			orgIds.add(orgId);
			if (OrganizationUser.Role.OWNER.equals(membership.getRole())
					|| OrganizationUser.Role.ORGANIZATION_MANAGER.equals(membership.getRole())) {
				managedOrgIds.add(orgId);
			}
		}

		Map<Long, Long> memberCounts = new HashMap<>();
		for (Object[] row : organizationUserRepository.countMembersByOrganizationIds(orgIds)) {
			memberCounts.put((Long) row[0], ((Number) row[1]).longValue());
		}

		Map<Long, Long> pendingRequestCounts = new HashMap<>();
		if (!managedOrgIds.isEmpty()) {
			for (Object[] row : organizationJoinRequestRepository.countByOrganizationIdsAndStatus(
					managedOrgIds,
					OrganizationJoinRequest.Status.PENDING
			)) {
				pendingRequestCounts.put((Long) row[0], ((Number) row[1]).longValue());
			}
		}

		List<OrganizationUserResponseDto> result = new ArrayList<>(memberships.size());
		for (OrganizationUser membership : memberships) {
			OrganizationUserResponseDto dto = organizationUserMapper.toDto(membership);
			Organization org = membership.getOrganization();
			Long orgId = org.getId();
			User creator = org.getCreator();

			dto.setOrganizationDescription(org.getDescription());
			dto.setOrganizationPrivacy(org.getPrivacy());
			dto.setOrganizationCreatedAt(org.getCreatedAt());
			if (creator != null) {
				dto.setOrganizationCreatorId(creator.getId());
				dto.setOrganizationCreatorDisplayName(creator.getDisplayName());
				dto.setOrganizationCreatorAvatarUrl(creator.getAvatarUrl());
			}
			dto.setMemberCount(memberCounts.getOrDefault(orgId, 1L));
			boolean isOrgManager = OrganizationUser.Role.OWNER.equals(membership.getRole())
					|| OrganizationUser.Role.ORGANIZATION_MANAGER.equals(membership.getRole());
			dto.setPendingJoinRequestCount(isOrgManager ? pendingRequestCounts.getOrDefault(orgId, 0L) : 0L);

			result.add(dto);
		}
		return PageResponseDto.of(page, result);
	}

	@Transactional(readOnly = true)
	public PersonalWorkspaceSummaryDto getPersonalWorkspaceSummary(Long currentUserId) {
		Instant now = clock.instant();
		long joinedOrgsCount = organizationUserRepository.countByUserId(currentUserId);
		long managedOrgsCount = organizationUserRepository.countByUserIdAndRoleIn(currentUserId, MANAGER_ROLES);
		long memberOrgsCount = organizationUserRepository.countByUserIdAndRole(currentUserId, OrganizationUser.Role.MEMBER);

		List<Long> managedOrgIds = organizationUserRepository.findManagedOrganizationIdsByUserId(
				currentUserId,
				ORG_MANAGER_ROLES
		);
		long pendingJoinRequestsCount = managedOrgIds.isEmpty()
				? 0L
				: organizationJoinRequestRepository.countByOrganizationIdInAndStatus(
						managedOrgIds,
						OrganizationJoinRequest.Status.PENDING
				);

		long pendingInvitesCount = organizationInviteRepository.countByReceiverIdAndStatus(
				currentUserId,
				OrganizationInvite.Status.PENDING
		);
		long activeBorrowsCount = equipmentBorrowRepository.countActiveByCreatorId(currentUserId, now);
		long overdueBorrowsCount = equipmentBorrowRepository.countOverdueByCreatorId(currentUserId, now);
		long totalBorrowsCount = equipmentBorrowRepository.countByCreatorId(currentUserId);
		long activeBookingsCount = laboratoryBookingRepository.countActiveByCreatorId(currentUserId, now);
		long totalBookingsCount = laboratoryBookingRepository.countByCreatorId(currentUserId);

		return PersonalWorkspaceSummaryDto.builder()
				.joinedOrgsCount(joinedOrgsCount)
				.managedOrgsCount(managedOrgsCount)
				.memberOrgsCount(memberOrgsCount)
				.pendingJoinRequestsCount(pendingJoinRequestsCount)
				.pendingInvitesCount(pendingInvitesCount)
				.activeBorrowsCount(activeBorrowsCount)
				.overdueBorrowsCount(overdueBorrowsCount)
				.totalBorrowsCount(totalBorrowsCount)
				.activeBookingsCount(activeBookingsCount)
				.totalBookingsCount(totalBookingsCount)
				.build();
	}

	@Transactional
	public OrganizationUser createMember(Organization organization, User user, OrganizationUser.Role role) {
		if (isUserInOrganization(organization.getId(), user.getId())) {
			throw new GlobalException(GlobalException.Type.ALREADY_EXISTS, "User is already a member of this organization");
		}

		OrganizationUser organizationUser = OrganizationUser.create(
				organization,
				user,
				role != null ? role : OrganizationUser.Role.MEMBER
		);

		return organizationUserRepository.save(organizationUser);
	}

	@Transactional
	public OrganizationUserResponseDto addMember(Long orgId, AddMemberRequestDto request, Long currentUserId) {
		Organization organization = organizationService.findByIdOrThrow(orgId);
		OrganizationUser callerMember = organizationUserRepository.findByOrganizationIdAndUserId(orgId, currentUserId)
				.orElse(null);
		boolean isCurrentOwner = callerMember != null && OrganizationUser.Role.OWNER.equals(callerMember.getRole());
		boolean isCurrentManager = isCurrentOwner
				|| (callerMember != null && OrganizationUser.Role.ORGANIZATION_MANAGER.equals(callerMember.getRole()));
		if (!isCurrentManager) {
			throw new GlobalException(GlobalException.Type.FORBIDDEN, "You do not have management permissions for this organization");
		}

		OrganizationUser.Role role = request.getRole() != null ? request.getRole() : OrganizationUser.Role.MEMBER;

		if (OrganizationUser.Role.OWNER.equals(role)) {
			throw new GlobalException(GlobalException.Type.INVALID_REQUEST, "Cannot add a member as OWNER. Use transfer ownership instead.");
		}

		if (OrganizationUser.Role.ORGANIZATION_MANAGER.equals(role) && !isCurrentOwner) {
			throw new GlobalException(GlobalException.Type.FORBIDDEN, "Only the OWNER can appoint an Organization Manager.");
		}

		User targetUser;
		if (request.getUserId() != null) {
			targetUser = userService.findByIdOrThrow(request.getUserId());
		} else if (request.getIdentifier() != null && !request.getIdentifier().isBlank()) {
			targetUser = userService.findByUsernameOrEmailOrThrow(request.getIdentifier());
		} else if (request.getUsername() != null && !request.getUsername().isBlank()) {
			targetUser = userService.findByUsernameOrThrow(request.getUsername().trim());
		} else if (request.getEmail() != null && !request.getEmail().isBlank()) {
			targetUser = userService.findByEmailOrThrow(request.getEmail().trim());
		} else {
			throw new GlobalException(GlobalException.Type.INVALID_REQUEST, "User ID, username, or email must be provided");
		}

		OrganizationUser saved = createMember(organization, targetUser, role);
		return organizationUserMapper.toDto(saved);
	}

	@Transactional
	public OrganizationUserResponseDto updateMemberRole(
			Long orgId,
			Long targetUserId,
			OrganizationUser.Role newRole,
			Long currentUserId
	) {
		organizationService.throwIfNotExistsById(orgId);
		OrganizationUser targetMember = getMemberOrThrow(orgId, targetUserId);

		if (OrganizationUser.Role.OWNER.equals(targetMember.getRole())) {
			throw new GlobalException(GlobalException.Type.INVALID_REQUEST, "Cannot modify role of OWNER. Use transfer ownership instead.");
		}

		if (OrganizationUser.Role.OWNER.equals(newRole)) {
			throw new GlobalException(GlobalException.Type.INVALID_REQUEST, "Cannot assign OWNER role directly. Use transfer ownership instead.");
		}

		OrganizationUser callerMember = organizationUserRepository.findByOrganizationIdAndUserId(orgId, currentUserId)
				.orElse(null);
		boolean isCurrentOwner = callerMember != null && OrganizationUser.Role.OWNER.equals(callerMember.getRole());
		boolean isCurrentManager = isCurrentOwner
				|| (callerMember != null && OrganizationUser.Role.ORGANIZATION_MANAGER.equals(callerMember.getRole()));

		if (!isCurrentManager) {
			throw new GlobalException(GlobalException.Type.FORBIDDEN, "You do not have permission to update member roles");
		}

		if (!isCurrentOwner) {
			// Current user is ORGANIZATION_MANAGER
			if (OrganizationUser.Role.ORGANIZATION_MANAGER.equals(targetMember.getRole())) {
				throw new GlobalException(GlobalException.Type.FORBIDDEN, "Organization Manager cannot modify role of another Organization Manager");
			}
			if (OrganizationUser.Role.ORGANIZATION_MANAGER.equals(newRole)) {
				throw new GlobalException(GlobalException.Type.FORBIDDEN, "Organization Manager cannot appoint another Organization Manager");
			}
		}

		if (newRole == null) {
			throw new GlobalException(GlobalException.Type.INVALID_REQUEST, "New role must be provided");
		}

		OrganizationUser.Role previousRole = targetMember.getRole();
		targetMember.updateRole(newRole);
		OrganizationUser saved = organizationUserRepository.save(targetMember);

		if (OrganizationUser.Role.LABORATORY_MANAGER.equals(previousRole)
				&& !OrganizationUser.Role.LABORATORY_MANAGER.equals(newRole)) {
			laboratoryManagerRepository.deleteAllByOrganizationUserId(targetMember.getId());
		}

		return organizationUserMapper.toDto(saved);
	}

	@Transactional
	public void removeMember(Long orgId, Long targetUserId, Long currentUserId) {
		workflow.organization(orgId);
		organizationService.throwIfNotExistsById(orgId);
		OrganizationUser targetMember = getMemberOrThrow(orgId, targetUserId);

		if (OrganizationUser.Role.OWNER.equals(targetMember.getRole())) {
			throw new GlobalException(GlobalException.Type.INVALID_REQUEST, "Cannot remove the owner of the organization");
		}

		OrganizationUser callerMember = organizationUserRepository.findByOrganizationIdAndUserId(orgId, currentUserId)
				.orElse(null);
		boolean isCurrentOwner = callerMember != null && OrganizationUser.Role.OWNER.equals(callerMember.getRole());
		boolean isCurrentManager = isCurrentOwner
				|| (callerMember != null && OrganizationUser.Role.ORGANIZATION_MANAGER.equals(callerMember.getRole()));

		if (!isCurrentManager) {
			throw new GlobalException(GlobalException.Type.FORBIDDEN, "You do not have permission to remove members from this organization");
		}

		if (!isCurrentOwner && OrganizationUser.Role.ORGANIZATION_MANAGER.equals(targetMember.getRole())) {
			throw new GlobalException(GlobalException.Type.FORBIDDEN, "Organization Manager cannot remove another Organization Manager");
		}

		workflow.leaving(orgId, targetUserId, currentUserId);
		organizationUserRepository.delete(targetMember);
	}

	@Transactional
	public void leaveOrganization(Long orgId, Long currentUserId) {
		workflow.organization(orgId);
		organizationService.throwIfNotExistsById(orgId);
		OrganizationUser currentMember = getMemberOrThrow(orgId, currentUserId);

		if (OrganizationUser.Role.OWNER.equals(currentMember.getRole())) {
			throw new GlobalException(GlobalException.Type.INVALID_REQUEST, "Owner cannot leave the organization without transferring ownership");
		}

		workflow.leaving(orgId, currentUserId, currentUserId);
		organizationUserRepository.delete(currentMember);
	}

	@Transactional
	public OrganizationUserResponseDto transferOwnership(Long orgId, Long newOwnerUserId, Long currentUserId) {
		Organization organization = organizationService.findByIdOrThrow(orgId);
		OrganizationUser currentOwnerMember = organizationUserRepository.findByOrganizationIdAndUserId(orgId, currentUserId)
				.orElse(null);
		if (currentOwnerMember == null || !OrganizationUser.Role.OWNER.equals(currentOwnerMember.getRole())) {
			throw new GlobalException(GlobalException.Type.FORBIDDEN, "Only the organization owner can perform this action");
		}

		if (currentUserId.equals(newOwnerUserId)) {
			throw new GlobalException(GlobalException.Type.INVALID_REQUEST, "You are already the owner of this organization");
		}

		OrganizationUser newOwnerMember = getMemberOrThrow(orgId, newOwnerUserId);

		// Transfer
		currentOwnerMember.updateRole(OrganizationUser.Role.ORGANIZATION_MANAGER);
		newOwnerMember.updateRole(OrganizationUser.Role.OWNER);
		organization.setCreator(newOwnerMember.getUser());

		organizationUserRepository.save(currentOwnerMember);
		OrganizationUser savedNewOwner = organizationUserRepository.save(newOwnerMember);
		organizationService.save(organization);

		return organizationUserMapper.toDto(savedNewOwner);
	}

}
