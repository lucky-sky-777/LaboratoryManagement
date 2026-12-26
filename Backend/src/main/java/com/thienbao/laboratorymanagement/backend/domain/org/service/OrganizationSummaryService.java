package com.thienbao.laboratorymanagement.backend.domain.org.service;

import com.thienbao.laboratorymanagement.backend.common.exception.entity.GlobalException;
import com.thienbao.laboratorymanagement.backend.domain.equipment.repository.EquipmentRepository;
import com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.entity.EquipmentBorrow;
import com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.repository.EquipmentBorrowRepository;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.repository.LaboratoryRepository;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_booking.entity.LaboratoryBooking;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_booking.repository.LaboratoryBookingRepository;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.repository.LaboratoryManagerRepository;
import com.thienbao.laboratorymanagement.backend.domain.org.dto.response.OrganizationSummaryResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.org_invite.entity.OrganizationInvite;
import com.thienbao.laboratorymanagement.backend.domain.org_invite.repository.OrganizationInviteRepository;
import com.thienbao.laboratorymanagement.backend.domain.org_join_request.entity.OrganizationJoinRequest;
import com.thienbao.laboratorymanagement.backend.domain.org_join_request.repository.OrganizationJoinRequestRepository;
import com.thienbao.laboratorymanagement.backend.domain.org_user.entity.OrganizationUser;
import com.thienbao.laboratorymanagement.backend.domain.org_user.repository.OrganizationUserRepository;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;

@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@RequiredArgsConstructor
@Service
public class OrganizationSummaryService {

	private static final List<OrganizationUser.Role> MANAGER_ROLES = List.of(
			OrganizationUser.Role.OWNER,
			OrganizationUser.Role.ORGANIZATION_MANAGER,
			OrganizationUser.Role.LABORATORY_MANAGER
	);

	OrganizationUserRepository organizationUserRepository;
	LaboratoryRepository laboratoryRepository;
	EquipmentRepository equipmentRepository;
	LaboratoryBookingRepository laboratoryBookingRepository;
	EquipmentBorrowRepository equipmentBorrowRepository;
	OrganizationJoinRequestRepository organizationJoinRequestRepository;
	OrganizationInviteRepository organizationInviteRepository;
	LaboratoryManagerRepository laboratoryManagerRepository;

	@Transactional(readOnly = true)
	public OrganizationSummaryResponseDto getOrganizationSummary(Long orgId, Long currentUserId) {
		OrganizationUser caller = organizationUserRepository.findByOrganizationIdAndUserId(orgId, currentUserId)
				.orElseThrow(() -> new GlobalException(
						GlobalException.Type.FORBIDDEN,
						"You must be a member of this organization to view its summary"
				));

		OrganizationUser.Role role = caller.getRole();
		boolean isOrgManager = OrganizationUser.Role.OWNER.equals(role)
				|| OrganizationUser.Role.ORGANIZATION_MANAGER.equals(role);
		boolean isLabManager = OrganizationUser.Role.LABORATORY_MANAGER.equals(role);

		long membersCount = organizationUserRepository.countByOrganizationId(orgId);
		long managersCount = organizationUserRepository.countByOrganizationIdAndRoleIn(orgId, MANAGER_ROLES);
		long regularMembersCount = organizationUserRepository.countByOrganizationIdAndRole(orgId, OrganizationUser.Role.MEMBER);
		long labsCount = laboratoryRepository.countByOrganizationId(orgId);
		long equipmentsCount = equipmentRepository.countByLaboratoryOrganizationId(orgId);

		long pendingBookingsCount;
		long pendingBorrowsCount;
		if (isOrgManager) {
			pendingBookingsCount = laboratoryBookingRepository.countByLaboratoryOrganizationIdAndStatus(
					orgId,
					LaboratoryBooking.Status.PENDING
			);
			pendingBorrowsCount = equipmentBorrowRepository.countByEquipmentLaboratoryOrganizationIdAndStatus(
					orgId,
					EquipmentBorrow.Status.PENDING
			);
		} else if (isLabManager) {
			Set<Long> managedLabIds = laboratoryManagerRepository.findManagedLaboratoryIdsByUserIdAndOrgId(currentUserId, orgId);
			if (managedLabIds.isEmpty()) {
				pendingBookingsCount = laboratoryBookingRepository.countByLaboratoryOrganizationIdAndCreatorIdAndStatus(
						orgId,
						currentUserId,
						LaboratoryBooking.Status.PENDING
				);
				pendingBorrowsCount = equipmentBorrowRepository.countByEquipmentLaboratoryOrganizationIdAndCreatorIdAndStatus(
						orgId,
						currentUserId,
						EquipmentBorrow.Status.PENDING
				);
			} else {
				pendingBookingsCount = laboratoryBookingRepository.countByOrgAndStatusForLabManager(
						orgId,
						LaboratoryBooking.Status.PENDING,
						currentUserId,
						managedLabIds
				);
				pendingBorrowsCount = equipmentBorrowRepository.countByOrgAndStatusForLabManager(
						orgId,
						EquipmentBorrow.Status.PENDING,
						currentUserId,
						managedLabIds
				);
			}
		} else {
			pendingBookingsCount = laboratoryBookingRepository.countByLaboratoryOrganizationIdAndCreatorIdAndStatus(
					orgId,
					currentUserId,
					LaboratoryBooking.Status.PENDING
			);
			pendingBorrowsCount = equipmentBorrowRepository.countByEquipmentLaboratoryOrganizationIdAndCreatorIdAndStatus(
					orgId,
					currentUserId,
					EquipmentBorrow.Status.PENDING
			);
		}

		long pendingRequestsCount = isOrgManager
				? organizationJoinRequestRepository.countByOrganizationIdAndStatus(orgId, OrganizationJoinRequest.Status.PENDING)
				: 0L;
		long pendingInvitesCount = isOrgManager
				? organizationInviteRepository.countByOrganizationIdAndStatus(orgId, OrganizationInvite.Status.PENDING)
				: 0L;

		return OrganizationSummaryResponseDto.builder()
				.organizationId(orgId)
				.membersCount(membersCount)
				.managersCount(managersCount)
				.regularMembersCount(regularMembersCount)
				.labsCount(labsCount)
				.equipmentsCount(equipmentsCount)
				.pendingBookingsCount(pendingBookingsCount)
				.pendingBorrowsCount(pendingBorrowsCount)
				.pendingRequestsCount(pendingRequestsCount)
				.pendingInvitesCount(pendingInvitesCount)
				.myRole(role != null ? role.name() : null)
				.myJoinedAt(caller.getJoinedAt())
				.build();
	}

}
