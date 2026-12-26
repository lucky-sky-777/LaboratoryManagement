package com.thienbao.laboratorymanagement.backend.domain.equipment.service;

import com.thienbao.laboratorymanagement.backend.common.dto.PageResponseDto;
import com.thienbao.laboratorymanagement.backend.common.util.PaginationUtils;
import com.thienbao.laboratorymanagement.backend.domain.workflow.WorkflowGuard;
import com.thienbao.laboratorymanagement.backend.common.exception.entity.GlobalException;
import com.thienbao.laboratorymanagement.backend.domain.audit_log.service.AuditLogService;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.entity.User;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.service.UserService;
import com.thienbao.laboratorymanagement.backend.domain.equipment.dto.CreateEquipmentRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.equipment.dto.EquipmentResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.equipment.dto.UpdateEquipmentRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.equipment.entity.Equipment;
import com.thienbao.laboratorymanagement.backend.domain.equipment.mapper.EquipmentMapper;
import com.thienbao.laboratorymanagement.backend.domain.equipment.repository.EquipmentRepository;
import com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.entity.EquipmentBorrow;
import com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.repository.EquipmentBorrowRepository;
import com.thienbao.laboratorymanagement.backend.domain.equipment_category.entity.EquipmentCategory;
import com.thienbao.laboratorymanagement.backend.domain.equipment_category.service.EquipmentCategoryService;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.entity.Laboratory;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.service.LaboratoryService;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.repository.LaboratoryManagerRepository;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.service.LaboratoryManagerService;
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
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;

@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@RequiredArgsConstructor
@Service
public class EquipmentService {

	private static final Set<String> ALLOWED_SORTS = Set.of("createdAt", "name", "quantity", "id");

	WorkflowGuard workflow;

	private static final List<EquipmentBorrow.Status> HELD_BORROW_STATUSES = List.of(
			EquipmentBorrow.Status.HANDED_OVER,
			EquipmentBorrow.Status.OVERDUE
	);

	EquipmentRepository equipmentRepository;
	EquipmentBorrowRepository equipmentBorrowRepository;
	LaboratoryService laboratoryService;
	LaboratoryManagerService laboratoryManagerService;
	LaboratoryManagerRepository laboratoryManagerRepository;
	EquipmentCategoryService equipmentCategoryService;
	OrganizationService organizationService;
	OrganizationUserService organizationUserService;
	UserService userService;
	AuditLogService auditLogService;
	EquipmentMapper equipmentMapper;

	@Transactional(readOnly = true)
	public PageResponseDto<EquipmentResponseDto> getEquipments(
			Long orgId,
			Long labId,
			Long categoryId,
			Equipment.Status status,
			String keyword,
			Long currentUserId,
			Pageable pageable
	) {
		organizationService.throwIfNotExistsById(orgId);
		requireOrgMember(orgId, currentUserId);

		if (labId != null) {
			laboratoryService.findByIdAndOrganizationIdOrThrow(labId, orgId);
		}

		Pageable normalized = PaginationUtils.normalize(
				pageable,
				PaginationUtils.DEFAULT_SIZE,
				PaginationUtils.MAX_SIZE,
				Sort.by(Sort.Direction.DESC, "createdAt"),
				ALLOWED_SORTS
		);
		String likePattern = PaginationUtils.toLikePattern(keyword);

		Specification<Equipment> spec = (root, query, cb) -> {
			List<Predicate> predicates = new ArrayList<>();
			predicates.add(cb.equal(root.get("laboratory").get("organization").get("id"), orgId));
			if (labId != null) {
				predicates.add(cb.equal(root.get("laboratory").get("id"), labId));
			}
			if (categoryId != null) {
				predicates.add(cb.equal(root.get("category").get("id"), categoryId));
			}
			if (status != null) {
				if (status == Equipment.Status.MAINTENANCE) {
					predicates.add(cb.or(
							cb.equal(root.get("status"), Equipment.Status.MAINTENANCE),
							cb.greaterThan(cb.coalesce(root.get("maintenanceQuantity"), 0), 0)
					));
				} else if (status == Equipment.Status.BROKEN) {
					predicates.add(cb.or(
							cb.equal(root.get("status"), Equipment.Status.BROKEN),
							cb.greaterThan(cb.coalesce(root.get("brokenQuantity"), 0), 0)
					));
				} else if (status == Equipment.Status.BORROWED) {
					var subquery = query.subquery(Long.class);
					var borrowRoot = subquery.from(EquipmentBorrow.class);
					subquery.select(cb.literal(1L))
							.where(
									cb.equal(borrowRoot.get("equipment").get("id"), root.get("id")),
									borrowRoot.get("status").in(HELD_BORROW_STATUSES)
							);
					predicates.add(cb.or(
							cb.equal(root.get("status"), Equipment.Status.BORROWED),
							cb.exists(subquery)
					));
				} else {
					predicates.add(cb.equal(root.get("status"), status));
				}
			}
			if (likePattern != null) {
				predicates.add(cb.or(
						cb.like(cb.lower(root.get("name")), likePattern, '\\'),
						cb.like(cb.lower(cb.coalesce(root.get("description"), "")), likePattern, '\\'),
						cb.like(cb.lower(cb.coalesce(root.get("qrCode"), "")), likePattern, '\\'),
						cb.like(cb.lower(root.get("laboratory").get("name")), likePattern, '\\')
				));
			}
			return cb.and(predicates.toArray(new Predicate[0]));
		};

		Page<Equipment> page = equipmentRepository.findAll(spec, normalized);
		return PageResponseDto.of(page, enrichDtoList(page.getContent(), orgId, currentUserId));
	}

	@Transactional(readOnly = true)
	public EquipmentResponseDto getEquipmentById(Long orgId, Long equipmentId, Long currentUserId) {
		organizationService.throwIfNotExistsById(orgId);
		requireOrgMember(orgId, currentUserId);
		Equipment equipment = findByIdAndOrganizationIdOrThrow(equipmentId, orgId);
		return enrichDto(equipment, orgId, currentUserId);
	}

	@Transactional(readOnly = true)
	public EquipmentResponseDto getEquipmentByQrCode(Long orgId, String qrCode, Long currentUserId) {
		organizationService.throwIfNotExistsById(orgId);
		requireOrgMember(orgId, currentUserId);
		if (qrCode == null || qrCode.isBlank()) {
			throw new GlobalException(GlobalException.Type.INVALID_REQUEST, "QR code must not be empty");
		}
		Equipment equipment = equipmentRepository
				.findByQrCodeAndLaboratoryOrganizationId(qrCode.trim(), orgId)
				.orElseThrow(() -> new GlobalException(
						GlobalException.Type.NOT_FOUND,
						"Equipment not found for QR code: " + qrCode.trim()
				));
		return enrichDto(equipment, orgId, currentUserId);
	}

	@Transactional(readOnly = true)
	public EquipmentResponseDto getEquipmentByQrCodeGlobal(String qrCode, Long currentUserId) {
		if (qrCode == null || qrCode.isBlank()) {
			throw new GlobalException(GlobalException.Type.INVALID_REQUEST, "QR code must not be empty");
		}
		Equipment equipment = equipmentRepository
				.findByQrCode(qrCode.trim())
				.orElseThrow(() -> new GlobalException(
						GlobalException.Type.NOT_FOUND,
						"Equipment not found for QR code: " + qrCode.trim()
				));
		Long orgId = equipment.getLaboratory().getOrganization().getId();
		requireOrgMember(orgId, currentUserId);
		return enrichDto(equipment, orgId, currentUserId);
	}

	@Transactional
	public EquipmentResponseDto regenerateQrCode(
			Long orgId,
			Long labId,
			Long equipmentId,
			Long currentUserId
	) {
		workflow.equipment(orgId, equipmentId);
		organizationService.throwIfNotExistsById(orgId);
		Laboratory laboratory = laboratoryService.findByIdAndOrganizationIdOrThrow(labId, orgId);
		laboratoryManagerService.requireLabOrOrgManager(orgId, labId, currentUserId);

		Equipment equipment = findByIdAndLaboratoryIdOrThrow(equipmentId, labId);
		String oldQrCode = equipment.getQrCode();
		String newQrCode = UUID.randomUUID().toString();
		equipment.setQrCode(newQrCode);

		Equipment saved = equipmentRepository.save(equipment);
		User actor = userService.findByIdOrThrow(currentUserId);
		Map<String, Object> oldQrSnapshot = new HashMap<>();
		oldQrSnapshot.put("qr_code", oldQrCode);
		auditLogService.record(
				laboratory.getOrganization(),
				laboratory,
				actor,
				"EQUIPMENT_QR_REGENERATED",
				"EQUIPMENT",
				saved.getId(),
				oldQrSnapshot,
				Map.of("qr_code", newQrCode)
		);

		long heldQty = equipmentBorrowRepository.sumQuantityByEquipmentIdAndStatusIn(saved.getId(), HELD_BORROW_STATUSES);
		return enrichDto(saved, heldQty, true);
	}

	@Transactional
	public EquipmentResponseDto createEquipment(
			Long orgId,
			Long labId,
			CreateEquipmentRequestDto request,
			Long currentUserId
	) {
		organizationService.throwIfNotExistsById(orgId);
		Laboratory laboratory = laboratoryService.findByIdAndOrganizationIdOrThrow(labId, orgId);
		laboratoryManagerService.requireLabOrOrgManager(orgId, labId, currentUserId);

		if (request == null || request.getName() == null || request.getName().isBlank()) {
			throw new GlobalException(GlobalException.Type.INVALID_REQUEST, "Equipment name must not be empty");
		}

		Equipment.TrackingType trackingType = request.getTrackingType() != null
				? request.getTrackingType()
				: Equipment.TrackingType.INDIVIDUAL;

		int quantity;
		if (trackingType == Equipment.TrackingType.INDIVIDUAL) {
			if (request.getQuantity() != null && request.getQuantity() != 1) {
				throw new GlobalException(
						GlobalException.Type.INVALID_REQUEST,
						"INDIVIDUAL tracking equipment must have quantity equal to 1"
				);
			}
			quantity = 1;
		} else {
			quantity = request.getQuantity() != null ? request.getQuantity() : 1;
			if (quantity < 0) {
				throw new GlobalException(GlobalException.Type.INVALID_REQUEST, "Equipment quantity must be >= 0");
			}
		}

		EquipmentCategory category = null;
		if (request.getCategoryId() != null) {
			category = equipmentCategoryService.findByIdAndLaboratoryIdOrThrow(request.getCategoryId(), labId);
		}

		Equipment equipment = Equipment.create(
				laboratory,
				category,
				request.getName().trim(),
				normalizeOptionalText(request.getDescription()),
				trackingType,
				quantity,
				Equipment.Status.AVAILABLE
		);

		Equipment saved = equipmentRepository.save(equipment);
		User actor = userService.findByIdOrThrow(currentUserId);
		auditLogService.record(
				laboratory.getOrganization(),
				laboratory,
				actor,
				"EQUIPMENT_CREATED",
				"EQUIPMENT",
				saved.getId(),
				null,
				snapshotEquipment(saved)
		);

		return enrichDto(saved, 0L, true);
	}

	@Transactional
	public EquipmentResponseDto updateEquipment(
			Long orgId,
			Long labId,
			Long equipmentId,
			UpdateEquipmentRequestDto request,
			Long currentUserId
	) {
		workflow.equipment(orgId, equipmentId);
		organizationService.throwIfNotExistsById(orgId);
		Laboratory laboratory = laboratoryService.findByIdAndOrganizationIdOrThrow(labId, orgId);
		laboratoryManagerService.requireLabOrOrgManager(orgId, labId, currentUserId);

		if (request == null) {
			throw new GlobalException(GlobalException.Type.INVALID_REQUEST, "Update equipment request must not be empty");
		}

		Equipment equipment = findByIdAndLaboratoryIdOrThrow(equipmentId, labId);
		Map<String, Object> oldSnapshot = snapshotEquipment(equipment);
		Equipment.Status oldStatus = equipment.getStatus();
		Integer oldQuantity = equipment.getQuantity();
		int oldMaintenance = equipment.getSafeMaintenanceQuantity();
		int oldBroken = equipment.getSafeBrokenQuantity();

		if (request.getName() != null) {
			if (request.getName().isBlank()) {
				throw new GlobalException(GlobalException.Type.INVALID_REQUEST, "Equipment name must not be empty");
			}
			equipment.setName(request.getName().trim());
		}

		if (request.getDescription() != null) {
			equipment.setDescription(normalizeOptionalText(request.getDescription()));
		}

		if (Boolean.TRUE.equals(request.getClearCategory())) {
			equipment.setCategory(null);
		} else if (request.getCategoryId() != null) {
			EquipmentCategory category = equipmentCategoryService.findByIdAndLaboratoryIdOrThrow(request.getCategoryId(), labId);
			equipment.setCategory(category);
		}

		long heldQty = equipmentBorrowRepository.sumQuantityByEquipmentIdAndStatusIn(equipmentId, HELD_BORROW_STATUSES);

		int targetQuantity = equipment.getQuantity();
		if (request.getQuantity() != null) {
			if (equipment.getTrackingType() == Equipment.TrackingType.INDIVIDUAL && request.getQuantity() != 1) {
				throw new GlobalException(
						GlobalException.Type.INVALID_REQUEST,
						"INDIVIDUAL tracking equipment quantity must always be 1"
				);
			}
			if (request.getQuantity() < 0) {
				throw new GlobalException(GlobalException.Type.INVALID_REQUEST, "Equipment quantity must be >= 0");
			}
			if (request.getQuantity() < heldQty) {
				throw new GlobalException(
						GlobalException.Type.INVALID_REQUEST,
						"Equipment quantity cannot be less than currently borrowed quantity (" + heldQty + ")"
				);
			}
			targetQuantity = request.getQuantity();
		}

		if (equipment.getTrackingType() == Equipment.TrackingType.INDIVIDUAL) {
			equipment.setQuantity(targetQuantity);
			if (request.getStatus() != null) {
				Equipment.Status nextStatus = request.getStatus();
				if (nextStatus == Equipment.Status.BORROWED && heldQty == 0) {
					throw new GlobalException(
							GlobalException.Type.INVALID_REQUEST,
							"Equipment status BORROWED is managed automatically by active borrow hand-overs"
					);
				}
				if (nextStatus == Equipment.Status.AVAILABLE && heldQty > 0) {
					throw new GlobalException(
							GlobalException.Type.INVALID_REQUEST,
							"Cannot mark equipment AVAILABLE while all units are actively handed over"
					);
				}
				if ((nextStatus == Equipment.Status.MAINTENANCE || nextStatus == Equipment.Status.BROKEN) && heldQty > 0) {
					throw new GlobalException(
							GlobalException.Type.INVALID_REQUEST,
							"Cannot mark actively borrowed individual equipment as " + nextStatus + " before return"
					);
				}
				equipment.setMaintenanceQuantity(nextStatus == Equipment.Status.MAINTENANCE ? 1 : 0);
				equipment.setBrokenQuantity(nextStatus == Equipment.Status.BROKEN ? 1 : 0);
				equipment.setStatus(nextStatus);
			}
		} else {
			boolean hasQuantityBreakdown = request.getMaintenanceQuantity() != null || request.getBrokenQuantity() != null;
			if (hasQuantityBreakdown) {
				int nextMaint = request.getMaintenanceQuantity() != null
						? request.getMaintenanceQuantity()
						: equipment.getSafeMaintenanceQuantity();
				int nextBroken = request.getBrokenQuantity() != null
						? request.getBrokenQuantity()
						: equipment.getSafeBrokenQuantity();
				if (nextMaint < 0 || nextBroken < 0) {
					throw new GlobalException(
							GlobalException.Type.INVALID_REQUEST,
							"Maintenance and broken quantities must be >= 0"
					);
				}
				if (heldQty + nextMaint + nextBroken > targetQuantity) {
					throw new GlobalException(
							GlobalException.Type.INVALID_REQUEST,
							"Borrowed (" + heldQty + "), maintenance (" + nextMaint + "), and broken (" + nextBroken
									+ ") quantities cannot exceed total quantity (" + targetQuantity + ")"
					);
				}
				equipment.setQuantity(targetQuantity);
				equipment.setMaintenanceQuantity(nextMaint);
				equipment.setBrokenQuantity(nextBroken);
				equipment.syncStatusFromQuantities(heldQty);
			} else if (request.getStatus() != null) {
				Equipment.Status nextStatus = request.getStatus();
				if (nextStatus == Equipment.Status.BORROWED && (heldQty == 0 || heldQty < targetQuantity)) {
					throw new GlobalException(
							GlobalException.Type.INVALID_REQUEST,
							"Equipment status BORROWED is managed automatically by active borrow hand-overs"
					);
				}
				if (nextStatus == Equipment.Status.AVAILABLE && heldQty >= targetQuantity) {
					throw new GlobalException(
							GlobalException.Type.INVALID_REQUEST,
							"Cannot mark equipment AVAILABLE while all units are actively handed over"
					);
				}
				if (nextStatus == Equipment.Status.AVAILABLE) {
					equipment.setMaintenanceQuantity(0);
					equipment.setBrokenQuantity(0);
				} else if (nextStatus == Equipment.Status.MAINTENANCE) {
					equipment.setMaintenanceQuantity((int) Math.max(0L, targetQuantity - heldQty));
					equipment.setBrokenQuantity(0);
				} else if (nextStatus == Equipment.Status.BROKEN) {
					equipment.setBrokenQuantity((int) Math.max(0L, targetQuantity - heldQty));
					equipment.setMaintenanceQuantity(0);
				}
				equipment.setQuantity(targetQuantity);
				equipment.syncStatusFromQuantities(heldQty);
			} else {
				int currentMaint = equipment.getSafeMaintenanceQuantity();
				int currentBroken = equipment.getSafeBrokenQuantity();
				if (heldQty + currentMaint + currentBroken > targetQuantity) {
					throw new GlobalException(
							GlobalException.Type.INVALID_REQUEST,
							"Equipment quantity cannot be less than borrowed (" + heldQty + "), maintenance ("
									+ currentMaint + "), and broken (" + currentBroken + ") quantities"
					);
				}
				equipment.setQuantity(targetQuantity);
				equipment.syncStatusFromQuantities(heldQty);
			}
		}

		Equipment saved = equipmentRepository.save(equipment);
		User actor = userService.findByIdOrThrow(currentUserId);

		if (saved.getUsableQuantity() < oldQuantity - oldMaintenance - oldBroken) workflow.reconcile(saved, currentUserId);
		String action = "EQUIPMENT_UPDATED";
		if (oldStatus != saved.getStatus()
				|| oldMaintenance != saved.getSafeMaintenanceQuantity()
				|| oldBroken != saved.getSafeBrokenQuantity()) {
			action = "EQUIPMENT_STATUS_CHANGED";
		} else if (!Objects.equals(oldQuantity, saved.getQuantity())) {
			action = "EQUIPMENT_QUANTITY_CHANGED";
		}

		auditLogService.record(
				laboratory.getOrganization(),
				laboratory,
				actor,
				action,
				"EQUIPMENT",
				saved.getId(),
				oldSnapshot,
				snapshotEquipment(saved)
		);

		return enrichDto(saved, heldQty, true);
	}

	@Transactional
	public void deleteEquipment(Long orgId, Long labId, Long equipmentId, Long currentUserId) {
		workflow.equipment(orgId, equipmentId);
		organizationService.throwIfNotExistsById(orgId);
		Laboratory laboratory = laboratoryService.findByIdAndOrganizationIdOrThrow(labId, orgId);
		laboratoryManagerService.requireLabOrOrgManager(orgId, labId, currentUserId);

		Equipment equipment = findByIdAndLaboratoryIdOrThrow(equipmentId, labId);
		long heldQty = equipmentBorrowRepository.sumQuantityByEquipmentIdAndStatusIn(equipmentId, HELD_BORROW_STATUSES);
		if (heldQty > 0) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Cannot delete equipment while it is currently borrowed out"
			);
		}

		User actor = userService.findByIdOrThrow(currentUserId);
		Map<String, Object> oldSnapshot = snapshotEquipment(equipment);
		workflow.beforeDelete(orgId, labId, equipmentId);
		equipmentRepository.delete(equipment);

		auditLogService.record(
				laboratory.getOrganization(),
				laboratory,
				actor,
				"EQUIPMENT_DELETED",
				"EQUIPMENT",
				equipmentId,
				oldSnapshot,
				null
		);
	}

	@Transactional(readOnly = true)
	public Equipment findByIdAndOrganizationIdOrThrow(Long equipmentId, Long orgId) {
		return equipmentRepository.findByIdAndLaboratoryOrganizationId(equipmentId, orgId)
				.orElseThrow(() -> new GlobalException(
						GlobalException.Type.NOT_FOUND,
						"Equipment not found with ID: " + equipmentId + " in organization ID: " + orgId
				));
	}

	@Transactional(readOnly = true)
	public Equipment findByIdAndLaboratoryIdOrThrow(Long equipmentId, Long labId) {
		return equipmentRepository.findByIdAndLaboratoryId(equipmentId, labId)
				.orElseThrow(() -> new GlobalException(
						GlobalException.Type.NOT_FOUND,
						"Equipment not found with ID: " + equipmentId + " in laboratory ID: " + labId
				));
	}

	private void requireOrgMember(Long orgId, Long currentUserId) {
		if (!organizationUserService.isUserInOrganization(orgId, currentUserId)) {
			throw new GlobalException(
					GlobalException.Type.FORBIDDEN,
					"You must be a member of this organization to view equipments"
			);
		}
	}

	private EquipmentResponseDto enrichDto(Equipment equipment, Long orgId, Long currentUserId) {
		long heldQty = equipmentBorrowRepository.sumQuantityByEquipmentIdAndStatusIn(equipment.getId(), HELD_BORROW_STATUSES);
		boolean canManage = laboratoryManagerService.isLabOrOrgManager(orgId, equipment.getLaboratory().getId(), currentUserId);
		return enrichDto(equipment, heldQty, canManage);
	}

	private EquipmentResponseDto enrichDto(Equipment equipment, long heldQty, boolean canManage) {
		EquipmentResponseDto dto = equipmentMapper.toDto(equipment);
		int borrowed = (int) Math.min(Integer.MAX_VALUE, heldQty);
		int maint = equipment.getSafeMaintenanceQuantity();
		int broken = equipment.getSafeBrokenQuantity();
		dto.setBorrowedQuantity(borrowed);
		dto.setMaintenanceQuantity(maint);
		dto.setBrokenQuantity(broken);
		dto.setAvailableQuantity(Math.max(0, equipment.getUsableQuantity() - borrowed));
		dto.setCanManage(canManage);
		return dto;
	}

	private List<EquipmentResponseDto> enrichDtoList(List<Equipment> equipments, Long orgId, Long currentUserId) {
		if (equipments.isEmpty()) {
			return Collections.emptyList();
		}
		OrganizationUser caller = organizationUserService.findMember(orgId, currentUserId).orElse(null);
		boolean isOrgManager = caller != null
				&& (OrganizationUser.Role.OWNER.equals(caller.getRole())
				|| OrganizationUser.Role.ORGANIZATION_MANAGER.equals(caller.getRole()));
		boolean isLabManager = caller != null
				&& OrganizationUser.Role.LABORATORY_MANAGER.equals(caller.getRole());
		Set<Long> managedLabIds = isLabManager
				? laboratoryManagerRepository.findManagedLaboratoryIdsByUserIdAndOrgId(currentUserId, orgId)
				: Collections.emptySet();

		List<Long> eqIds = equipments.stream().map(Equipment::getId).toList();
		Map<Long, Integer> borrowedByEquipment = new HashMap<>();
		for (Object[] row : equipmentBorrowRepository.sumQuantityByEquipmentIdsAndStatusIn(eqIds, HELD_BORROW_STATUSES)) {
			Long eqId = (Long) row[0];
			Long sum = (Long) row[1];
			borrowedByEquipment.put(eqId, sum != null ? (int) Math.min(Integer.MAX_VALUE, sum) : 0);
		}

		return equipments.stream().map(eq -> {
			EquipmentResponseDto dto = equipmentMapper.toDto(eq);
			int borrowed = borrowedByEquipment.getOrDefault(eq.getId(), 0);
			dto.setBorrowedQuantity(borrowed);
			dto.setMaintenanceQuantity(eq.getSafeMaintenanceQuantity());
			dto.setBrokenQuantity(eq.getSafeBrokenQuantity());
			dto.setAvailableQuantity(Math.max(0, eq.getUsableQuantity() - borrowed));
			dto.setCanManage(isOrgManager || (isLabManager && managedLabIds.contains(eq.getLaboratory().getId())));
			return dto;
		}).toList();
	}

	private Map<String, Object> snapshotEquipment(Equipment eq) {
		Map<String, Object> map = new HashMap<>();
		map.put("name", eq.getName());
		map.put("status", eq.getStatus() != null ? eq.getStatus().name() : null);
		map.put("quantity", eq.getQuantity());
		map.put("maintenance_quantity", eq.getSafeMaintenanceQuantity());
		map.put("broken_quantity", eq.getSafeBrokenQuantity());
		map.put("tracking_type", eq.getTrackingType() != null ? eq.getTrackingType().name() : null);
		map.put("category_id", eq.getCategory() != null ? eq.getCategory().getId() : null);
		return map;
	}

	private String normalizeOptionalText(String value) {
		if (value == null) {
			return null;
		}
		String trimmed = value.trim();
		return trimmed.isEmpty() ? null : trimmed;
	}

}
