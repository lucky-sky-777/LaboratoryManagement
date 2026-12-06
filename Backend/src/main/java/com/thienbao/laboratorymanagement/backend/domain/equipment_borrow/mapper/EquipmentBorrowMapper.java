package com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.mapper;

import com.thienbao.laboratorymanagement.backend.config.MapStructConfig;
import com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.dto.EquipmentBorrowResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.entity.EquipmentBorrow;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import java.util.List;

@Mapper(config = MapStructConfig.class)
public interface EquipmentBorrowMapper {

	@Mapping(target = "organizationId", source = "equipment.laboratory.organization.id")
	@Mapping(target = "organizationName", source = "equipment.laboratory.organization.name")
	@Mapping(target = "laboratoryId", source = "equipment.laboratory.id")
	@Mapping(target = "laboratoryName", source = "equipment.laboratory.name")
	@Mapping(target = "equipmentId", source = "equipment.id")
	@Mapping(target = "equipmentName", source = "equipment.name")
	@Mapping(target = "equipmentQrCode", source = "equipment.qrCode")
	@Mapping(target = "equipmentTrackingType", source = "equipment.trackingType")
	@Mapping(target = "creatorUserId", source = "creator.id")
	@Mapping(target = "creatorUsername", source = "creator.username")
	@Mapping(target = "creatorDisplayName", source = "creator.displayName")
	@Mapping(target = "creatorEmail", source = "creator.email")
	@Mapping(target = "actorUserId", source = "actor.id")
	@Mapping(target = "actorUsername", source = "actor.username")
	@Mapping(target = "actorDisplayName", source = "actor.displayName")
	@Mapping(target = "canManage", ignore = true)
	EquipmentBorrowResponseDto toDto(EquipmentBorrow borrow);

	List<EquipmentBorrowResponseDto> toDtoList(List<EquipmentBorrow> borrows);

}
