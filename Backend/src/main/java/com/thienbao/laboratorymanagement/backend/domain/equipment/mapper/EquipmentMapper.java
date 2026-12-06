package com.thienbao.laboratorymanagement.backend.domain.equipment.mapper;

import com.thienbao.laboratorymanagement.backend.config.MapStructConfig;
import com.thienbao.laboratorymanagement.backend.domain.equipment.dto.EquipmentResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.equipment.entity.Equipment;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import java.util.List;

@Mapper(config = MapStructConfig.class)
public interface EquipmentMapper {

	@Mapping(target = "organizationId", source = "laboratory.organization.id")
	@Mapping(target = "laboratoryId", source = "laboratory.id")
	@Mapping(target = "laboratoryName", source = "laboratory.name")
	@Mapping(target = "laboratoryStatus", source = "laboratory.status")
	@Mapping(target = "categoryId", source = "category.id")
	@Mapping(target = "categoryName", source = "category.name")
	@Mapping(target = "availableQuantity", ignore = true)
	@Mapping(target = "borrowedQuantity", ignore = true)
	@Mapping(target = "canManage", ignore = true)
	EquipmentResponseDto toDto(Equipment equipment);

	List<EquipmentResponseDto> toDtoList(List<Equipment> equipments);

}
