package com.thienbao.laboratorymanagement.backend.domain.audit_log.service;

import com.thienbao.laboratorymanagement.backend.common.exception.entity.GlobalException;
import com.thienbao.laboratorymanagement.backend.domain.audit_log.dto.AuditLogResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.audit_log.entity.AuditLog;
import com.thienbao.laboratorymanagement.backend.domain.audit_log.mapper.AuditLogMapper;
import com.thienbao.laboratorymanagement.backend.domain.audit_log.repository.AuditLogRepository;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.entity.User;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.entity.Laboratory;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.entity.LaboratoryManager;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.repository.LaboratoryManagerRepository;
import com.thienbao.laboratorymanagement.backend.domain.org.entity.Organization;
import com.thienbao.laboratorymanagement.backend.domain.org.service.OrganizationService;
import com.thienbao.laboratorymanagement.backend.domain.org_user.entity.OrganizationUser;
import com.thienbao.laboratorymanagement.backend.domain.org_user.service.OrganizationUserService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collections;
import java.util.List;
import java.util.Map;

@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@RequiredArgsConstructor
@Service
public class AuditLogService {

	AuditLogRepository auditLogRepository;
	OrganizationService organizationService;
	OrganizationUserService organizationUserService;
	LaboratoryManagerRepository laboratoryManagerRepository;
	AuditLogMapper auditLogMapper;

	@Transactional
	public void record(
			Organization organization,
			Laboratory laboratory,
			User actor,
			String action,
			String entityType,
			Long entityId,
			Map<String, Object> oldValue,
			Map<String, Object> newValue
	) {
		AuditLog log = AuditLog.create(organization, laboratory, actor, action, entityType, entityId, oldValue, newValue);
		auditLogRepository.save(log);
	}

	@Transactional(readOnly = true)
	public List<AuditLogResponseDto> getOrganizationAuditLogs(
			Long orgId,
			Long labId,
			String entityType,
			Long entityId,
			Long currentUserId
	) {
		organizationService.throwIfNotExistsById(orgId);
		OrganizationUser member = organizationUserService.getMemberOrThrow(orgId, currentUserId);

		boolean isOrgManager = OrganizationUser.Role.OWNER.equals(member.getRole())
				|| OrganizationUser.Role.ORGANIZATION_MANAGER.equals(member.getRole());

		if (!isOrgManager && !OrganizationUser.Role.LABORATORY_MANAGER.equals(member.getRole())) {
			throw new GlobalException(
					GlobalException.Type.FORBIDDEN,
					"You do not have permission to view organization audit logs"
			);
		}

		if (entityType != null && entityId != null) {
			List<AuditLog> entityLogs = auditLogRepository
					.findTop50ByOrganizationIdAndEntityTypeAndEntityIdOrderByCreatedAtDesc(orgId, entityType, entityId);
			if (isOrgManager) {
				return auditLogMapper.toDtoList(entityLogs);
			}
			List<Long> managedLabIds = getManagedLabIds(orgId, currentUserId);
			return auditLogMapper.toDtoList(
					entityLogs.stream()
							.filter(l -> l.getLaboratory() != null && managedLabIds.contains(l.getLaboratory().getId()))
							.toList()
			);
		}

		if (isOrgManager) {
			List<AuditLog> logs = labId != null
					? auditLogRepository.findTop100ByOrganizationIdAndLaboratoryIdOrderByCreatedAtDesc(orgId, labId)
					: auditLogRepository.findTop100ByOrganizationIdOrderByCreatedAtDesc(orgId);
			return auditLogMapper.toDtoList(logs);
		}

		List<Long> managedLabIds = getManagedLabIds(orgId, currentUserId);
		if (managedLabIds.isEmpty()) {
			return Collections.emptyList();
		}
		if (labId != null) {
			if (!managedLabIds.contains(labId)) {
				throw new GlobalException(GlobalException.Type.FORBIDDEN, "You do not manage this laboratory");
			}
			return auditLogMapper.toDtoList(
					auditLogRepository.findTop100ByOrganizationIdAndLaboratoryIdOrderByCreatedAtDesc(orgId, labId)
			);
		}
		return auditLogMapper.toDtoList(
				auditLogRepository.findTop100ByOrganizationIdAndLaboratoryIdInOrderByCreatedAtDesc(orgId, managedLabIds)
		);
	}

	private List<Long> getManagedLabIds(Long orgId, Long userId) {
		return laboratoryManagerRepository
				.findAllByOrganizationUserUserIdAndLaboratoryOrganizationId(userId, orgId)
				.stream()
				.map(LaboratoryManager::getLaboratory)
				.map(Laboratory::getId)
				.toList();
	}

}
