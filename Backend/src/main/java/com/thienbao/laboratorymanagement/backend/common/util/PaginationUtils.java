package com.thienbao.laboratorymanagement.backend.common.util;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import java.util.List;
import java.util.Locale;
import java.util.Set;

public final class PaginationUtils {

	public static final int DEFAULT_PAGE = 0;
	public static final int DEFAULT_SIZE = 10;
	public static final int MAX_SIZE = 100;

	private PaginationUtils() {
	}

	public static Pageable normalize(Pageable pageable, Sort defaultSort) {
		return normalize(pageable, DEFAULT_SIZE, MAX_SIZE, defaultSort, Set.of());
	}

	public static Pageable normalize(
			Pageable pageable,
			int defaultSize,
			int maxSize,
			Sort defaultSort,
			Set<String> allowedSortProperties
	) {
		int page = pageable == null || pageable.isUnpaged()
				? DEFAULT_PAGE
				: Math.max(0, pageable.getPageNumber());
		int rawSize = pageable == null || pageable.isUnpaged()
				? defaultSize
				: pageable.getPageSize();
		int size = rawSize <= 0 ? defaultSize : Math.min(rawSize, maxSize);

		Sort sort = defaultSort;
		if (pageable != null && pageable.getSort().isSorted() && !allowedSortProperties.isEmpty()) {
			List<Sort.Order> safeOrders = pageable.getSort().stream()
					.filter(order -> allowedSortProperties.contains(order.getProperty()))
					.toList();
			if (!safeOrders.isEmpty()) {
				sort = Sort.by(safeOrders);
			}
		}

		if (sort != null && sort.isSorted() && sort.getOrderFor("id") == null) {
			sort = sort.and(Sort.by(Sort.Direction.DESC, "id"));
		}

		return PageRequest.of(page, size, sort == null ? Sort.unsorted() : sort);
	}

	public static String normalizeKeyword(String keyword) {
		if (keyword == null) {
			return null;
		}
		String trimmed = keyword.trim();
		return trimmed.isEmpty() ? null : trimmed;
	}

	public static String toLikePattern(String keyword) {
		String normalized = normalizeKeyword(keyword);
		if (normalized == null) {
			return null;
		}
		String escaped = normalized
				.toLowerCase(Locale.ROOT)
				.replace("\\", "\\\\")
				.replace("%", "\\%")
				.replace("_", "\\_");
		return "%" + escaped + "%";
	}

}
