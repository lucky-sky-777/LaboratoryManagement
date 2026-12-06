package com.thienbao.laboratorymanagement.backend.common.exception.controller;

import com.thienbao.laboratorymanagement.backend.common.constant.WarningConstant;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.dto.ResponseDTO;
import com.thienbao.laboratorymanagement.backend.common.exception.entity.GlobalException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingRequestHeaderException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@SuppressWarnings(value = {WarningConstant.UNUSED})
@RestControllerAdvice
public class GlobalExceptionController {

	@ExceptionHandler(value = GlobalException.class)
	public ResponseEntity<ResponseDTO<Void>> handleGlobalException(GlobalException globalException) {

		return ResponseEntity
				.status(globalException.getCode())
				.body(
						ResponseDTO.fail(
								globalException.getCode(),
								globalException.getMessage()
						)
				);
	}

	@ExceptionHandler(value = DataIntegrityViolationException.class)
	public ResponseEntity<ResponseDTO<Void>> handleDataIntegrityViolationException(DataIntegrityViolationException dataIntegrityViolationException) {
		return ResponseEntity
				.status(GlobalException.Type.INVALID_REQUEST.getCode())
				.body(
						ResponseDTO.fail(
								GlobalException.Type.INVALID_REQUEST.getCode(),
								"Invalid request"
						)
				);
	}

	@ExceptionHandler(value = MissingServletRequestParameterException.class)
	public ResponseEntity<ResponseDTO<Void>> handleMissingServletRequestParameterException(MissingServletRequestParameterException missingServletRequestParameterException) {
		return ResponseEntity
				.status(GlobalException.Type.INVALID_REQUEST.getCode())
				.body(
						ResponseDTO.fail(
								GlobalException.Type.INVALID_REQUEST.getCode(),
								"Invalid request"
						)
				);
	}

	@ExceptionHandler(value = MethodArgumentNotValidException.class)
	public ResponseEntity<ResponseDTO<Void>> handleValidationException(MethodArgumentNotValidException methodArgumentNotValidException) {
		return ResponseEntity
				.status(GlobalException.Type.INVALID_REQUEST.getCode())
				.body(
						ResponseDTO.fail(
								GlobalException.Type.INVALID_REQUEST.getCode(),
								"Invalid request"
						)
				);
	}

	@ExceptionHandler(value = MissingRequestHeaderException.class)
	public ResponseEntity<ResponseDTO<Void>> handleMissingRequestHeaderException(MissingRequestHeaderException ex) {
		return ResponseEntity
				.status(GlobalException.Type.INVALID_REQUEST.getCode())
				.body(
						ResponseDTO.fail(
								GlobalException.Type.INVALID_REQUEST.getCode(),
								"Missing required header: " + ex.getHeaderName()
						)
				);
	}

	@ExceptionHandler(value = JwtException.class)
	public ResponseEntity<ResponseDTO<Void>> handleJwtException(JwtException ex) {
		return ResponseEntity
				.status(GlobalException.Type.INVALID_AUTHENTICATION.getCode())
				.body(
						ResponseDTO.fail(
								GlobalException.Type.INVALID_AUTHENTICATION.getCode(),
								"Invalid or expired token"
						)
				);
	}

	@ExceptionHandler(value = AuthenticationException.class)
	public ResponseEntity<ResponseDTO<Void>> handleAuthenticationException(AuthenticationException ex) {
		return ResponseEntity
				.status(GlobalException.Type.INVALID_AUTHENTICATION.getCode())
				.body(
						ResponseDTO.fail(
								GlobalException.Type.INVALID_AUTHENTICATION.getCode(),
								ex.getMessage() != null ? ex.getMessage() : "Unauthorized"
						)
				);
	}

}