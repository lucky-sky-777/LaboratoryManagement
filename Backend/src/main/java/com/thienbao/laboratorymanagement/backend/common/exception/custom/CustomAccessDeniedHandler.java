package com.thienbao.laboratorymanagement.backend.common.exception.custom;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.json.JsonMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.dto.ResponseDTO;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.jspecify.annotations.NonNull;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;

@Component
public class CustomAccessDeniedHandler implements AccessDeniedHandler {

	private static final ObjectMapper OBJECT_MAPPER = JsonMapper.builder()
			.addModule(new JavaTimeModule())
			.build();

	@Override
	public void handle(
			@NonNull HttpServletRequest httpServletRequest,
			@NonNull HttpServletResponse httpServletResponse,
			@NonNull AccessDeniedException accessDeniedException
	) throws IOException {
		httpServletResponse.setStatus(HttpServletResponse.SC_FORBIDDEN);
		httpServletResponse.setContentType("application/json;charset=UTF-8");
		httpServletResponse.setCharacterEncoding("UTF-8");

		ResponseDTO<?> responseDTO = ResponseDTO.fail(
				httpServletResponse.getStatus(),
				accessDeniedException.getMessage()
		);

		httpServletResponse.getWriter().write(OBJECT_MAPPER.writeValueAsString(responseDTO));
	}

}