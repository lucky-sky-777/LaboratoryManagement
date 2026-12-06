package com.thienbao.laboratorymanagement.backend.domain.laboratory_booking.repository;

import com.thienbao.laboratorymanagement.backend.domain.laboratory_booking.entity.LaboratoryBooking;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface LaboratoryBookingRepository extends JpaRepository<LaboratoryBooking, Long> {

	List<LaboratoryBooking> findAllByLaboratoryIdAndStatusIn(
			Long laboratoryId,
			Collection<LaboratoryBooking.Status> statuses
	);

	List<LaboratoryBooking> findAllByLaboratoryOrganizationIdOrderByCreatedAtDesc(Long organizationId);

	List<LaboratoryBooking> findAllByLaboratoryOrganizationIdAndCreatorIdOrderByCreatedAtDesc(
			Long organizationId,
			Long creatorId
	);

	List<LaboratoryBooking> findAllByCreatorIdOrderByCreatedAtDesc(Long creatorId);

	Optional<LaboratoryBooking> findByIdAndLaboratoryOrganizationId(Long id, Long organizationId);

	List<LaboratoryBooking> findAllByStatusAndEndAtBefore(LaboratoryBooking.Status status, Instant now);

	long countByLaboratoryIdAndStatusIn(Long laboratoryId, Collection<LaboratoryBooking.Status> statuses);

}
