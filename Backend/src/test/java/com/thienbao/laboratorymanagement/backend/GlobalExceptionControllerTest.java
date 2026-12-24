package com.thienbao.laboratorymanagement.backend;

import com.thienbao.laboratorymanagement.backend.common.exception.controller.GlobalExceptionController;
import com.thienbao.laboratorymanagement.backend.common.exception.entity.GlobalException;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.dto.ResponseDTO;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.mock.http.MockHttpInputMessage;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;

class GlobalExceptionControllerTest {

	private final GlobalExceptionController controller = new GlobalExceptionController();

	@Test
	void globalException_singleArgConstructorSetsStatusCode() {
		GlobalException ex = new GlobalException(GlobalException.Type.FORBIDDEN);
		assertEquals(403, ex.getCode());
	}

	@Test
	void handleHttpMessageNotReadable_returns400ResponseDto() {
		HttpMessageNotReadableException ex = new HttpMessageNotReadableException(
				"bad json",
				new MockHttpInputMessage("{}".getBytes(StandardCharsets.UTF_8))
		);
		ResponseEntity<ResponseDTO<Void>> res = controller.handleHttpMessageNotReadableException(ex);
		assertEquals(400, res.getStatusCode().value());
		assertNotNull(res.getBody());
		assertFalse(res.getBody().getSuccess());
		assertEquals(400, res.getBody().getCode());
	}

	@Test
	void handleMethodNotSupported_returns405ResponseDto() {
		ResponseEntity<ResponseDTO<Void>> res = controller.handleMethodNotSupportedException(
				new HttpRequestMethodNotSupportedException("DELETE")
		);
		assertEquals(405, res.getStatusCode().value());
		assertNotNull(res.getBody());
		assertEquals(405, res.getBody().getCode());
	}

	@Test
	void handleNoResourceFound_returns404ResponseDto() {
		ResponseEntity<ResponseDTO<Void>> res = controller.handleNoResourceFoundException(
				new NoResourceFoundException(HttpMethod.GET, "/api/unknown", "/api/unknown")
		);
		assertEquals(404, res.getStatusCode().value());
		assertNotNull(res.getBody());
		assertEquals(404, res.getBody().getCode());
	}

	@Test
	void handleAccessDenied_returns403ResponseDto() {
		ResponseEntity<ResponseDTO<Void>> res = controller.handleAccessDeniedException(
				new AccessDeniedException("Denied")
		);
		assertEquals(403, res.getStatusCode().value());
		assertNotNull(res.getBody());
		assertEquals(403, res.getBody().getCode());
	}

	@Test
	void handleGenericException_returns500WithoutLeakingDetails() {
		ResponseEntity<ResponseDTO<Void>> res = controller.handleGenericException(
				new RuntimeException("sensitive internal SQL detail")
		);
		assertEquals(500, res.getStatusCode().value());
		assertNotNull(res.getBody());
		assertFalse(res.getBody().getSuccess());
		assertEquals("Internal server error", res.getBody().getMessage());
	}

}
