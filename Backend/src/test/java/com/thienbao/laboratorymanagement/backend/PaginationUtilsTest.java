package com.thienbao.laboratorymanagement.backend;

import com.thienbao.laboratorymanagement.backend.common.dto.PageResponseDto;
import com.thienbao.laboratorymanagement.backend.common.util.PaginationUtils;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;

import java.util.List;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PaginationUtilsTest {

	@Test
	void normalize_clampsOversizedAndInvalidPageAndFiltersSort() {
		var raw = PageRequest.of(2, 5000, Sort.by(Sort.Order.asc("unknownField"), Sort.Order.asc("name")));
		var normalized = PaginationUtils.normalize(
				raw,
				10,
				100,
				Sort.by(Sort.Direction.DESC, "createdAt"),
				Set.of("name", "createdAt", "id")
		);

		assertEquals(2, normalized.getPageNumber());
		assertEquals(100, normalized.getPageSize());
		assertEquals(Sort.Direction.ASC, normalized.getSort().getOrderFor("name").getDirection());
		assertNull(normalized.getSort().getOrderFor("unknownField"));
		assertEquals(Sort.Direction.DESC, normalized.getSort().getOrderFor("id").getDirection());
	}

	@Test
	void normalize_fallsBackToDefaultSortAndSizeWhenUnpagedOrZero() {
		var normalized = PaginationUtils.normalize(
				null,
				15,
				100,
				Sort.by(Sort.Direction.DESC, "createdAt"),
				Set.of("createdAt", "id")
		);

		assertEquals(0, normalized.getPageNumber());
		assertEquals(15, normalized.getPageSize());
		assertEquals(Sort.Direction.DESC, normalized.getSort().getOrderFor("createdAt").getDirection());
		assertEquals(Sort.Direction.DESC, normalized.getSort().getOrderFor("id").getDirection());
	}

	@Test
	void toLikePattern_escapesSqlWildcards() {
		assertNull(PaginationUtils.toLikePattern("   "));
		assertEquals("%100\\%\\_lab\\\\%", PaginationUtils.toLikePattern("  100%_Lab\\ "));
	}

	@Test
	void pageResponseDto_preservesPaginationMetadata() {
		var page = new PageImpl<>(List.of("a", "b"), PageRequest.of(1, 2), 5);
		var dto = PageResponseDto.of(page, List.of("A", "B"));

		assertEquals(List.of("A", "B"), dto.getContent());
		assertEquals(5L, dto.getTotalElements());
		assertEquals(3, dto.getTotalPages());
		assertEquals(2, dto.getSize());
		assertEquals(1, dto.getNumber());
		assertFalse(dto.isFirst());
		assertFalse(dto.isLast());
		assertFalse(dto.isEmpty());

		var empty = PageResponseDto.<String>empty(0, 10);
		assertTrue(empty.isEmpty());
		assertTrue(empty.isFirst());
		assertTrue(empty.isLast());
		assertEquals(0L, empty.getTotalElements());
	}

}
