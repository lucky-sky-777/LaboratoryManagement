package com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.repository;

import com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.entity.EquipmentBorrow;
import org.jspecify.annotations.NonNull;
import org.jspecify.annotations.Nullable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface EquipmentBorrowRepository
		extends JpaRepository<EquipmentBorrow, Long>, JpaSpecificationExecutor<EquipmentBorrow> {

	@Override
	@EntityGraph(attributePaths = {"equipment", "equipment.laboratory", "equipment.laboratory.organization", "creator", "actor"})
	@NonNull
	Page<EquipmentBorrow> findAll(@Nullable Specification<EquipmentBorrow> spec, @NonNull Pageable pageable);

	long countByCreatorId(Long creatorId);

	@Query("""
			select count(b)
			from EquipmentBorrow b
			where b.creator.id = :userId
			  and (b.status in (com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.entity.EquipmentBorrow$Status.HANDED_OVER,
			                    com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.entity.EquipmentBorrow$Status.OVERDUE)
			       or (b.status in (com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.entity.EquipmentBorrow$Status.PENDING,
			                        com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.entity.EquipmentBorrow$Status.APPROVED)
			           and b.endAt > :now))
			""")
	long countActiveByCreatorId(@Param("userId") Long userId, @Param("now") Instant now);

	@Query("""
			select count(b)
			from EquipmentBorrow b
			where b.creator.id = :userId
			  and (b.status = com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.entity.EquipmentBorrow$Status.OVERDUE
			       or (b.status = com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.entity.EquipmentBorrow$Status.HANDED_OVER
			           and b.endAt <= :now))
			""")
	long countOverdueByCreatorId(@Param("userId") Long userId, @Param("now") Instant now);

	List<EquipmentBorrow> findAllByEquipmentIdAndStatusIn(Long equipmentId, Collection<EquipmentBorrow.Status> statuses);

	@Query("""
			select b
			from EquipmentBorrow b
			where b.equipment.id = :equipmentId
			  and b.status in :statuses
			  and b.startAt < :endAt
			  and b.endAt > :startAt
			""")
	List<EquipmentBorrow> findBlockingByEquipmentIdAndTimeRange(
			@Param("equipmentId") Long equipmentId,
			@Param("statuses") Collection<EquipmentBorrow.Status> statuses,
			@Param("startAt") Instant startAt,
			@Param("endAt") Instant endAt
	);

	@EntityGraph(attributePaths = {"equipment", "equipment.laboratory", "equipment.laboratory.organization", "creator", "actor"})
	List<EquipmentBorrow> findAllByEquipmentLaboratoryOrganizationIdOrderByCreatedAtDesc(Long organizationId);

	@EntityGraph(attributePaths = {"equipment", "equipment.laboratory", "equipment.laboratory.organization", "creator", "actor"})
	List<EquipmentBorrow> findAllByEquipmentLaboratoryOrganizationIdAndCreatorIdOrderByCreatedAtDesc(
			Long organizationId,
			Long creatorId
	);

	@EntityGraph(attributePaths = {"equipment", "equipment.laboratory", "equipment.laboratory.organization", "creator", "actor"})
	List<EquipmentBorrow> findAllByCreatorIdOrderByCreatedAtDesc(Long creatorId);

	@EntityGraph(attributePaths = {"equipment", "equipment.laboratory", "equipment.laboratory.organization", "creator", "actor"})
	List<EquipmentBorrow> findAllByEquipmentLaboratoryIdInOrderByCreatedAtDesc(Collection<Long> laboratoryIds);

	Optional<EquipmentBorrow> findByIdAndEquipmentLaboratoryOrganizationId(Long id, Long organizationId);

	@Query("select count(b) from EquipmentBorrow b where b.equipment.laboratory.organization.id = ?1 and b.status = ?2 and b.endAt > CURRENT_TIMESTAMP")
	long countByEquipmentLaboratoryOrganizationIdAndStatus(Long organizationId, EquipmentBorrow.Status status);

	@Query("select count(b) from EquipmentBorrow b where b.equipment.laboratory.organization.id = ?1 and b.creator.id = ?2 and b.status = ?3 and b.endAt > CURRENT_TIMESTAMP")
	long countByEquipmentLaboratoryOrganizationIdAndCreatorIdAndStatus(
			Long organizationId,
			Long creatorId,
			EquipmentBorrow.Status status
	);

	@Query("""
			select count(b)
			from EquipmentBorrow b
			where b.equipment.laboratory.organization.id = :orgId
			  and b.status = :status and b.endAt > CURRENT_TIMESTAMP
			  and (b.creator.id = :userId or b.equipment.laboratory.id in :labIds)
			""")
	long countByOrgAndStatusForLabManager(
			@Param("orgId") Long orgId,
			@Param("status") EquipmentBorrow.Status status,
			@Param("userId") Long userId,
			@Param("labIds") Collection<Long> labIds
	);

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

	@Query(value = """
			select b.* from equipment_borrows b
			join equipments e on e.id=b.equipment_id join laboratories l on l.id=e.laboratory_id
			where l.organization_id=:orgId and (cast(:labId as bigint) is null or l.id=:labId)
			and (cast(:equipmentId as bigint) is null or b.equipment_id=:equipmentId)
			and (cast(:userId as bigint) is null or b.creator_user_id=:userId)
			and (b.status in ('HANDED_OVER','OVERDUE') or (b.status in ('PENDING','APPROVED') and b.end_at > statement_timestamp()))
			order by b.id for update of b
			""", nativeQuery = true)
	List<EquipmentBorrow> openForUpdate(@Param("orgId") Long orgId, @Param("labId") Long labId,
			@Param("equipmentId") Long equipmentId, @Param("userId") Long userId);

	List<EquipmentBorrow> findAllByEquipmentIdInAndStatusIn(Collection<Long> ids, Collection<EquipmentBorrow.Status> statuses);
}
