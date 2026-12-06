package com.thienbao.laboratorymanagement.backend.domain.audit_log.mapper;

import com.thienbao.laboratorymanagement.backend.config.MapStructConfig;
import com.thienbao.laboratorymanagement.backend.domain.audit_log.dto.AuditLogResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.audit_log.entity.AuditLog;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import java.util.List;

@Mapper(config = MapStructConfig.class)
public interface AuditLogMapper {

	@Mapping(target = "organizationId", source = "organization.id")
	@Mapping(target = "laboratoryId", source = "laboratory.id")
	@Mapping(target = "laboratoryName", source = "laboratory.name")
	@Mapping(target = "actorUserId", source = "actor.id")
	@Mapping(target = "actorUsername", source = "actor.username")
	@Mapping(target = "actorDisplayName", source = "actor.displayName")
	AuditLogResponseDto toDto(AuditLog auditLog);

	List<AuditLogResponseDto> toDtoList(List<AuditLog> auditLogs);

}
