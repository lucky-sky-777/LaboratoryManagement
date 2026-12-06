package com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.mapper;

import com.thienbao.laboratorymanagement.backend.config.MapStructConfig;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.dto.LaboratoryManagerResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.entity.LaboratoryManager;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import java.util.List;

@Mapper(config = MapStructConfig.class)
public interface LaboratoryManagerMapper {

	@Mapping(target = "laboratoryId", source = "laboratory.id")
	@Mapping(target = "organizationUserId", source = "organizationUser.id")
	@Mapping(target = "userId", source = "organizationUser.user.id")
	@Mapping(target = "username", source = "organizationUser.user.username")
	@Mapping(target = "displayName", source = "organizationUser.user.displayName")
	@Mapping(target = "avatarUrl", source = "organizationUser.user.avatarUrl")
	@Mapping(target = "email", source = "organizationUser.user.email")
	@Mapping(target = "assignedByUserId", source = "assignedBy.id")
	@Mapping(target = "assignedByUsername", source = "assignedBy.username")
	@Mapping(target = "assignedByDisplayName", source = "assignedBy.displayName")
	LaboratoryManagerResponseDto toDto(LaboratoryManager laboratoryManager);

	List<LaboratoryManagerResponseDto> toDtoList(List<LaboratoryManager> managers);

}
