package com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.repository;

import com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.entity.EquipmentBorrow;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface EquipmentBorrowRepository extends JpaRepository<EquipmentBorrow, Long> {

	List<EquipmentBorrow> findAllByEquipmentIdAndStatusIn(Long equipmentId, Collection<EquipmentBorrow.Status> statuses);

	List<EquipmentBorrow> findAllByEquipmentLaboratoryOrganizationIdOrderByCreatedAtDesc(Long organizationId);

	List<EquipmentBorrow> findAllByEquipmentLaboratoryOrganizationIdAndCreatorIdOrderByCreatedAtDesc(
			Long organizationId,
			Long creatorId
	);

	List<EquipmentBorrow> findAllByCreatorIdOrderByCreatedAtDesc(Long creatorId);

	List<EquipmentBorrow> findAllByEquipmentLaboratoryIdInOrderByCreatedAtDesc(Collection<Long> laboratoryIds);

	Optional<EquipmentBorrow> findByIdAndEquipmentLaboratoryOrganizationId(Long id, Long organizationId);

	List<EquipmentBorrow> findAllByStatusAndEndAtBefore(EquipmentBorrow.Status status, Instant now);

	@Query("""
			select coalesce(sum(b.quantity), 0)
			from EquipmentBorrow b
			where b.equipment.id = :equipmentId
			  and b.status in :statuses
			""")
	long sumQuantityByEquipmentIdAndStatusIn(
			@Param("equipmentId") Long equipmentId,
			@Param("statuses") Collection<EquipmentBorrow.Status> statuses
	);

	@Query("""
			select b.equipment.id, coalesce(sum(b.quantity), 0)
			from EquipmentBorrow b
			where b.equipment.id in :equipmentIds
			  and b.status in :statuses
			group by b.equipment.id
			""")
	List<Object[]> sumQuantityByEquipmentIdsAndStatusIn(
			@Param("equipmentIds") Collection<Long> equipmentIds,
			@Param("statuses") Collection<EquipmentBorrow.Status> statuses
	);

}
