package com.thienbao.laboratorymanagement.backend.domain.laboratory.mapper;

import com.thienbao.laboratorymanagement.backend.config.MapStructConfig;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.dto.LaboratoryResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.entity.Laboratory;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import java.util.List;

@Mapper(config = MapStructConfig.class)
public interface LaboratoryMapper {

	@Mapping(target = "organizationId", source = "organization.id")
	@Mapping(target = "organizationName", source = "organization.name")
	@Mapping(target = "organizationCode", source = "organization.code")
	@Mapping(target = "creatorUserId", source = "creator.id")
	@Mapping(target = "creatorUsername", source = "creator.username")
	@Mapping(target = "creatorDisplayName", source = "creator.displayName")
	@Mapping(target = "creatorAvatarUrl", source = "creator.avatarUrl")
	@Mapping(target = "creatorEmail", source = "creator.email")
	@Mapping(target = "managers", ignore = true)
	@Mapping(target = "canManage", ignore = true)
	LaboratoryResponseDto toDto(Laboratory laboratory);

	List<LaboratoryResponseDto> toDtoList(List<Laboratory> laboratories);

}
