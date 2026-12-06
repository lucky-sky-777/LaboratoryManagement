package com.thienbao.laboratorymanagement.backend.domain.equipment_category.mapper;

import com.thienbao.laboratorymanagement.backend.config.MapStructConfig;
import com.thienbao.laboratorymanagement.backend.domain.equipment_category.dto.EquipmentCategoryResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.equipment_category.entity.EquipmentCategory;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import java.util.List;

@Mapper(config = MapStructConfig.class)
public interface EquipmentCategoryMapper {

	@Mapping(target = "laboratoryId", source = "laboratory.id")
	@Mapping(target = "laboratoryName", source = "laboratory.name")
	EquipmentCategoryResponseDto toDto(EquipmentCategory category);

	List<EquipmentCategoryResponseDto> toDtoList(List<EquipmentCategory> categories);

}
