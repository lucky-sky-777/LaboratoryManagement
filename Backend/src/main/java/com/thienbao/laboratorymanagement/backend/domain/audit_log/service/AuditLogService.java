package com.thienbao.laboratorymanagement.backend.domain.audit_log.service;

import com.thienbao.laboratorymanagement.backend.common.dto.PageResponseDto;
import com.thienbao.laboratorymanagement.backend.common.exception.entity.GlobalException;
import com.thienbao.laboratorymanagement.backend.common.util.PaginationUtils;
import com.thienbao.laboratorymanagement.backend.domain.audit_log.dto.AuditLogResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.audit_log.entity.AuditLog;
import com.thienbao.laboratorymanagement.backend.domain.audit_log.mapper.AuditLogMapper;
import com.thienbao.laboratorymanagement.backend.domain.audit_log.repository.AuditLogRepository;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.entity.User;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.entity.Laboratory;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.repository.LaboratoryManagerRepository;
import com.thienbao.laboratorymanagement.backend.domain.org.entity.Organization;
import com.thienbao.laboratorymanagement.backend.domain.org.service.OrganizationService;
import com.thienbao.laboratorymanagement.backend.domain.org_user.entity.OrganizationUser;
import com.thienbao.laboratorymanagement.backend.domain.org_user.service.OrganizationUserService;
import jakarta.persistence.criteria.Predicate;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;

@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@RequiredArgsConstructor
@Service
public class AuditLogService {

	private static final Set<String> ALLOWED_SORTS = Set.of("createdAt", "id");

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
	public PageResponseDto<AuditLogResponseDto> getOrganizationAuditLogs(
			Long orgId,
			Long labId,
			String entityType,
			Long entityId,
			Long currentUserId,
			Pageable pageable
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

		Pageable normalized = PaginationUtils.normalize(
				pageable,
				20,
				PaginationUtils.MAX_SIZE,
				Sort.by(Sort.Direction.DESC, "createdAt"),
				ALLOWED_SORTS
		);

		Set<Long> managedLabIds = isOrgManager
				? Set.of()
				: laboratoryManagerRepository.findManagedLaboratoryIdsByUserIdAndOrgId(currentUserId, orgId);

		if (!isOrgManager) {
			if (managedLabIds.isEmpty()) {
				return PageResponseDto.empty(normalized.getPageNumber(), normalized.getPageSize());
			}
			if (labId != null && !managedLabIds.contains(labId)) {
				throw new GlobalException(GlobalException.Type.FORBIDDEN, "You do not manage this laboratory");
			}
		}

		String normalizedEntityType = PaginationUtils.normalizeKeyword(entityType);

		Specification<AuditLog> spec = (root, query, cb) -> {
			List<Predicate> predicates = new ArrayList<>();
			predicates.add(cb.equal(root.get("organization").get("id"), orgId));

			if (labId != null) {
				predicates.add(cb.equal(root.get("laboratory").get("id"), labId));
			} else if (!isOrgManager) {
				predicates.add(root.get("laboratory").get("id").in(managedLabIds));
			}

			if (normalizedEntityType != null) {
				predicates.add(cb.equal(root.get("entityType"), normalizedEntityType));
			}
			if (entityId != null) {
				predicates.add(cb.equal(root.get("entityId"), entityId));
			}

			return cb.and(predicates.toArray(new Predicate[0]));
		};

		Page<AuditLog> logs = auditLogRepository.findAll(spec, normalized);
		return PageResponseDto.of(logs, auditLogMapper.toDtoList(logs.getContent()));
	}

}
