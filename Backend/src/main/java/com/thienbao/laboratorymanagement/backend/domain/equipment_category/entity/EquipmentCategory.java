package com.thienbao.laboratorymanagement.backend.domain.equipment_category.entity;

import com.thienbao.laboratorymanagement.backend.domain.laboratory.entity.Laboratory;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.FieldDefaults;

import java.time.Instant;

@Entity
@FieldDefaults(level = AccessLevel.PRIVATE)
@Setter
@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(
		name = "equipment_categories",
		uniqueConstraints = @UniqueConstraint(columnNames = {"laboratory_id", "name"})
)
public class EquipmentCategory {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	@Column(name = "id", nullable = false)
	Long id;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "laboratory_id", nullable = false)
	Laboratory laboratory;

	@Column(name = "name", nullable = false)
	String name;

	@Column(name = "created_at", nullable = false, insertable = false, updatable = false)
	Instant createdAt;

	public static EquipmentCategory create(Laboratory laboratory, String name) {
		return EquipmentCategory.builder()
				.laboratory(laboratory)
				.name(name)
				.createdAt(Instant.now())
				.build();
	}

}
