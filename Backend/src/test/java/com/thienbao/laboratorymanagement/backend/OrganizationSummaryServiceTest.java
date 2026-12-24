package com.thienbao.laboratorymanagement.backend;

import com.thienbao.laboratorymanagement.backend.common.exception.entity.GlobalException;
import com.thienbao.laboratorymanagement.backend.domain.equipment.repository.EquipmentRepository;
import com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.entity.EquipmentBorrow;
import com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.repository.EquipmentBorrowRepository;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.repository.LaboratoryRepository;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_booking.entity.LaboratoryBooking;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_booking.repository.LaboratoryBookingRepository;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.repository.LaboratoryManagerRepository;
import com.thienbao.laboratorymanagement.backend.domain.org.dto.response.OrganizationSummaryResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.org.service.OrganizationSummaryService;
import com.thienbao.laboratorymanagement.backend.domain.org_invite.entity.OrganizationInvite;
import com.thienbao.laboratorymanagement.backend.domain.org_invite.repository.OrganizationInviteRepository;
import com.thienbao.laboratorymanagement.backend.domain.org_join_request.entity.OrganizationJoinRequest;
import com.thienbao.laboratorymanagement.backend.domain.org_join_request.repository.OrganizationJoinRequestRepository;
import com.thienbao.laboratorymanagement.backend.domain.org_user.entity.OrganizationUser;
import com.thienbao.laboratorymanagement.backend.domain.org_user.repository.OrganizationUserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OrganizationSummaryServiceTest {

	@Mock
	OrganizationUserRepository organizationUserRepository;
	@Mock
	LaboratoryRepository laboratoryRepository;
	@Mock
	EquipmentRepository equipmentRepository;
	@Mock
	LaboratoryBookingRepository laboratoryBookingRepository;
	@Mock
	EquipmentBorrowRepository equipmentBorrowRepository;
	@Mock
	OrganizationJoinRequestRepository organizationJoinRequestRepository;
	@Mock
	OrganizationInviteRepository organizationInviteRepository;
	@Mock
	LaboratoryManagerRepository laboratoryManagerRepository;

	OrganizationSummaryService organizationSummaryService;

	@BeforeEach
	void setUp() {
		organizationSummaryService = new OrganizationSummaryService(
				organizationUserRepository,
				laboratoryRepository,
				equipmentRepository,
				laboratoryBookingRepository,
				equipmentBorrowRepository,
				organizationJoinRequestRepository,
				organizationInviteRepository,
				laboratoryManagerRepository
		);
	}

	@Test
	void getOrganizationSummary_nonMemberForbidden() {
		when(organizationUserRepository.findByOrganizationIdAndUserId(10L, 99L)).thenReturn(Optional.empty());

		GlobalException ex = assertThrows(
				GlobalException.class,
				() -> organizationSummaryService.getOrganizationSummary(10L, 99L)
		);
		assertEquals(403, ex.getCode());
	}

	@Test
	void getOrganizationSummary_ownerReceivesOrgWideCounts() {
		OrganizationUser owner = OrganizationUser.builder().id(1L).role(OrganizationUser.Role.OWNER).build();
		when(organizationUserRepository.findByOrganizationIdAndUserId(10L, 1L)).thenReturn(Optional.of(owner));
		when(organizationUserRepository.countByOrganizationId(10L)).thenReturn(12L);
		when(organizationUserRepository.countByOrganizationIdAndRoleIn(eq(10L), anyCollection())).thenReturn(4L);
		when(organizationUserRepository.countByOrganizationIdAndRole(10L, OrganizationUser.Role.MEMBER)).thenReturn(8L);
		when(laboratoryRepository.countByOrganizationId(10L)).thenReturn(3L);
		when(equipmentRepository.countByLaboratoryOrganizationId(10L)).thenReturn(25L);
		when(laboratoryBookingRepository.countByLaboratoryOrganizationIdAndStatus(10L, LaboratoryBooking.Status.PENDING))
				.thenReturn(2L);
		when(equipmentBorrowRepository.countByEquipmentLaboratoryOrganizationIdAndStatus(10L, EquipmentBorrow.Status.PENDING))
				.thenReturn(5L);
		when(organizationJoinRequestRepository.countByOrganizationIdAndStatus(10L, OrganizationJoinRequest.Status.PENDING))
				.thenReturn(3L);
		when(organizationInviteRepository.countByOrganizationIdAndStatus(10L, OrganizationInvite.Status.PENDING))
				.thenReturn(1L);

		OrganizationSummaryResponseDto summary = organizationSummaryService.getOrganizationSummary(10L, 1L);

		assertEquals(10L, summary.getOrganizationId());
		assertEquals(12L, summary.getMembersCount());
		assertEquals(4L, summary.getManagersCount());
		assertEquals(8L, summary.getRegularMembersCount());
		assertEquals(3L, summary.getLabsCount());
		assertEquals(25L, summary.getEquipmentsCount());
		assertEquals(2L, summary.getPendingBookingsCount());
		assertEquals(5L, summary.getPendingBorrowsCount());
		assertEquals(3L, summary.getPendingRequestsCount());
		assertEquals(1L, summary.getPendingInvitesCount());
	}

	@Test
	void getOrganizationSummary_labManagerReceivesScopedPendingCountsAndZeroOrgRequests() {
		OrganizationUser labMgr = OrganizationUser.builder().id(2L).role(OrganizationUser.Role.LABORATORY_MANAGER).build();
		when(organizationUserRepository.findByOrganizationIdAndUserId(10L, 2L)).thenReturn(Optional.of(labMgr));
		when(organizationUserRepository.countByOrganizationId(10L)).thenReturn(12L);
		when(organizationUserRepository.countByOrganizationIdAndRoleIn(eq(10L), anyCollection())).thenReturn(4L);
		when(organizationUserRepository.countByOrganizationIdAndRole(10L, OrganizationUser.Role.MEMBER)).thenReturn(8L);
		when(laboratoryRepository.countByOrganizationId(10L)).thenReturn(3L);
		when(equipmentRepository.countByLaboratoryOrganizationId(10L)).thenReturn(25L);
		when(laboratoryManagerRepository.findManagedLaboratoryIdsByUserIdAndOrgId(2L, 10L))
				.thenReturn(Set.of(100L));
		when(laboratoryBookingRepository.countByOrgAndStatusForLabManager(
				10L, LaboratoryBooking.Status.PENDING, 2L, Set.of(100L)))
				.thenReturn(1L);
		when(equipmentBorrowRepository.countByOrgAndStatusForLabManager(
				10L, EquipmentBorrow.Status.PENDING, 2L, Set.of(100L)))
				.thenReturn(2L);

		OrganizationSummaryResponseDto summary = organizationSummaryService.getOrganizationSummary(10L, 2L);

		assertEquals(1L, summary.getPendingBookingsCount());
		assertEquals(2L, summary.getPendingBorrowsCount());
		assertEquals(0L, summary.getPendingRequestsCount());
		assertEquals(0L, summary.getPendingInvitesCount());
		verifyNoInteractions(organizationJoinRequestRepository, organizationInviteRepository);
	}

}
