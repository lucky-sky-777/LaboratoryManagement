package com.thienbao.laboratorymanagement.backend.common.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.FieldDefaults;
import org.springframework.data.domain.Page;

import java.util.List;
import java.util.function.Function;

@FieldDefaults(level = AccessLevel.PRIVATE)
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PageResponseDto<T> {

	@JsonProperty("content")
	List<T> content;

	@JsonProperty("totalElements")
	long totalElements;

	@JsonProperty("totalPages")
	int totalPages;

	@JsonProperty("size")
	int size;

	@JsonProperty("number")
	int number;

	@JsonProperty("first")
	boolean first;

	@JsonProperty("last")
	boolean last;

	@JsonProperty("empty")
	boolean empty;

	public static <E, T> PageResponseDto<T> from(Page<E> page, Function<E, T> mapper) {
		return PageResponseDto.<T>builder()
				.content(page.getContent().stream().map(mapper).toList())
				.totalElements(page.getTotalElements())
				.totalPages(page.getTotalPages())
				.size(page.getSize())
				.number(page.getNumber())
				.first(page.isFirst())
				.last(page.isLast())
				.empty(page.isEmpty())
				.build();
	}

	public static <T> PageResponseDto<T> of(Page<?> page, List<T> mappedContent) {
		return PageResponseDto.<T>builder()
				.content(mappedContent)
				.totalElements(page.getTotalElements())
				.totalPages(page.getTotalPages())
				.size(page.getSize())
				.number(page.getNumber())
				.first(page.isFirst())
				.last(page.isLast())
				.empty(mappedContent.isEmpty())
				.build();
	}

	public static <T> PageResponseDto<T> from(Page<T> page) {
		return PageResponseDto.<T>builder()
				.content(page.getContent())
				.totalElements(page.getTotalElements())
				.totalPages(page.getTotalPages())
				.size(page.getSize())
				.number(page.getNumber())
				.first(page.isFirst())
				.last(page.isLast())
				.empty(page.isEmpty())
				.build();
	}

	public static <T> PageResponseDto<T> empty(int page, int size) {
		return PageResponseDto.<T>builder()
				.content(List.of())
				.totalElements(0L)
				.totalPages(0)
				.size(size)
				.number(Math.max(0, page))
				.first(true)
				.last(true)
				.empty(true)
				.build();
	}

}
