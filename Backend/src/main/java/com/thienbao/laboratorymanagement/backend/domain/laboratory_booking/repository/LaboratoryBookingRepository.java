package com.thienbao.laboratorymanagement.backend.domain.laboratory_booking.repository;

import com.thienbao.laboratorymanagement.backend.domain.laboratory_booking.entity.LaboratoryBooking;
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
public interface LaboratoryBookingRepository
		extends JpaRepository<LaboratoryBooking, Long>, JpaSpecificationExecutor<LaboratoryBooking> {

	@Override
	@EntityGraph(attributePaths = {"laboratory", "laboratory.organization", "creator", "actor"})
	@NonNull
	Page<LaboratoryBooking> findAll(@Nullable Specification<LaboratoryBooking> spec, @NonNull Pageable pageable);

	long countByCreatorId(Long creatorId);

	@Query("""
			select count(b)
			from LaboratoryBooking b
			where b.creator.id = :userId
			  and (b.status = com.thienbao.laboratorymanagement.backend.domain.laboratory_booking.entity.LaboratoryBooking$Status.IN_USE
			       or (b.status in (com.thienbao.laboratorymanagement.backend.domain.laboratory_booking.entity.LaboratoryBooking$Status.PENDING,
			                        com.thienbao.laboratorymanagement.backend.domain.laboratory_booking.entity.LaboratoryBooking$Status.APPROVED)
			           and b.endAt > :now))
			""")
	long countActiveByCreatorId(@Param("userId") Long userId, @Param("now") Instant now);

	@EntityGraph(attributePaths = {"laboratory", "laboratory.organization", "creator", "actor"})
	List<LaboratoryBooking> findAllByLaboratoryIdAndStatusIn(
			Long laboratoryId,
			Collection<LaboratoryBooking.Status> statuses
	);

	@Query("""
			select b
			from LaboratoryBooking b
			where b.laboratory.id = :laboratoryId
			  and b.status in :statuses
			  and b.startAt < :endAt
			  and b.endAt > :startAt
			""")
	List<LaboratoryBooking> findConflictingByLaboratoryIdAndTimeRange(
			@Param("laboratoryId") Long laboratoryId,
			@Param("statuses") Collection<LaboratoryBooking.Status> statuses,
			@Param("startAt") Instant startAt,
			@Param("endAt") Instant endAt
	);

	@EntityGraph(attributePaths = {"laboratory", "laboratory.organization", "creator", "actor"})
	List<LaboratoryBooking> findAllByLaboratoryOrganizationIdOrderByCreatedAtDesc(Long organizationId);

	@EntityGraph(attributePaths = {"laboratory", "laboratory.organization", "creator", "actor"})
	List<LaboratoryBooking> findAllByLaboratoryOrganizationIdAndCreatorIdOrderByCreatedAtDesc(
			Long organizationId,
			Long creatorId
	);

	@EntityGraph(attributePaths = {"laboratory", "laboratory.organization", "creator", "actor"})
	List<LaboratoryBooking> findAllByCreatorIdOrderByCreatedAtDesc(Long creatorId);

	Optional<LaboratoryBooking> findByIdAndLaboratoryOrganizationId(Long id, Long organizationId);

	long countByLaboratoryIdAndStatusIn(Long laboratoryId, Collection<LaboratoryBooking.Status> statuses);

	@Query("select count(b) from LaboratoryBooking b where b.laboratory.organization.id = ?1 and b.status = ?2 and b.endAt > CURRENT_TIMESTAMP")
	long countByLaboratoryOrganizationIdAndStatus(Long organizationId, LaboratoryBooking.Status status);

	@Query("select count(b) from LaboratoryBooking b where b.laboratory.organization.id = ?1 and b.creator.id = ?2 and b.status = ?3 and b.endAt > CURRENT_TIMESTAMP")
	long countByLaboratoryOrganizationIdAndCreatorIdAndStatus(
			Long organizationId,
			Long creatorId,
			LaboratoryBooking.Status status
	);

	@Query("""
			select count(b)
			from LaboratoryBooking b
			where b.laboratory.organization.id = :orgId
			  and b.status = :status and b.endAt > CURRENT_TIMESTAMP
			  and (b.creator.id = :userId or b.laboratory.id in :labIds)
			""")
	long countByOrgAndStatusForLabManager(
			@Param("orgId") Long orgId,
			@Param("status") LaboratoryBooking.Status status,
			@Param("userId") Long userId,
			@Param("labIds") Collection<Long> labIds
	);

	@Query(value = """
			select b.* from laboratory_bookings b
			join laboratories l on l.id=b.laboratory_id
			where l.organization_id=:orgId and (cast(:labId as bigint) is null or l.id=:labId)
			and (cast(:userId as bigint) is null or b.creator_user_id=:userId)
			and (b.status in ('IN_USE') or (b.status in ('PENDING','APPROVED') and b.end_at > statement_timestamp()))
			order by b.id for update of b
			""", nativeQuery = true)
	List<LaboratoryBooking> openForUpdate(@Param("orgId") Long orgId, @Param("labId") Long labId,
			@Param("userId") Long userId);

	List<LaboratoryBooking> findAllByLaboratoryIdInAndStatusIn(Collection<Long> ids, Collection<LaboratoryBooking.Status> statuses);
}
