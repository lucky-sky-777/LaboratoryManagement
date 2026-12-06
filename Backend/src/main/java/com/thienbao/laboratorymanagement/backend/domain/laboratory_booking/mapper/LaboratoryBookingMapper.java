package com.thienbao.laboratorymanagement.backend.domain.laboratory_booking.mapper;

import com.thienbao.laboratorymanagement.backend.config.MapStructConfig;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_booking.dto.LaboratoryBookingResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_booking.entity.LaboratoryBooking;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import java.util.List;

@Mapper(config = MapStructConfig.class)
public interface LaboratoryBookingMapper {

	@Mapping(target = "organizationId", source = "laboratory.organization.id")
	@Mapping(target = "organizationName", source = "laboratory.organization.name")
	@Mapping(target = "laboratoryId", source = "laboratory.id")
	@Mapping(target = "laboratoryName", source = "laboratory.name")
	@Mapping(target = "laboratoryLocation", source = "laboratory.location")
	@Mapping(target = "laboratoryStatus", source = "laboratory.status")
	@Mapping(target = "creatorUserId", source = "creator.id")
	@Mapping(target = "creatorUsername", source = "creator.username")
	@Mapping(target = "creatorDisplayName", source = "creator.displayName")
	@Mapping(target = "creatorEmail", source = "creator.email")
	@Mapping(target = "actorUserId", source = "actor.id")
	@Mapping(target = "actorUsername", source = "actor.username")
	@Mapping(target = "actorDisplayName", source = "actor.displayName")
	@Mapping(target = "canManage", ignore = true)
	LaboratoryBookingResponseDto toDto(LaboratoryBooking booking);

	List<LaboratoryBookingResponseDto> toDtoList(List<LaboratoryBooking> bookings);

}
