package com.thienbao.laboratorymanagement.backend.common.exception.controller;

import com.thienbao.laboratorymanagement.backend.common.constant.WarningConstant;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.dto.ResponseDTO;
import com.thienbao.laboratorymanagement.backend.common.exception.entity.GlobalException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingRequestHeaderException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.util.stream.Collectors;

@Slf4j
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
		if (dataIntegrityViolationException.getMostSpecificCause() instanceof java.sql.SQLException sql &&
				("23P01".equals(sql.getSQLState()) || (sql.getMessage() != null &&
						(sql.getMessage().contains("one_in_use_per_lab") || sql.getMessage().contains("unique_index_laboratory_bookings"))))) {
			return handleGlobalException(new GlobalException(GlobalException.Type.CONFLICT, "Phòng đã có lịch trùng hoặc đang sử dụng."));
		}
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
								"Missing required parameter: " + missingServletRequestParameterException.getParameterName()
						)
				);
	}

	@ExceptionHandler(value = MethodArgumentNotValidException.class)
	public ResponseEntity<ResponseDTO<Void>> handleValidationException(MethodArgumentNotValidException methodArgumentNotValidException) {
		String details = methodArgumentNotValidException.getBindingResult().getFieldErrors().stream()
				.map(error -> error.getField() + ": " + error.getDefaultMessage())
				.collect(Collectors.joining(", "));
		String message = details.isBlank() ? "Invalid request" : details;

		return ResponseEntity
				.status(GlobalException.Type.INVALID_REQUEST.getCode())
				.body(
						ResponseDTO.fail(
								GlobalException.Type.INVALID_REQUEST.getCode(),
								message
						)
				);
	}

	@ExceptionHandler(value = HttpMessageNotReadableException.class)
	public ResponseEntity<ResponseDTO<Void>> handleHttpMessageNotReadableException(HttpMessageNotReadableException ex) {
		return ResponseEntity
				.status(GlobalException.Type.INVALID_REQUEST.getCode())
				.body(
						ResponseDTO.fail(
								GlobalException.Type.INVALID_REQUEST.getCode(),
								"Malformed JSON request or invalid field value"
						)
				);
	}

	@ExceptionHandler(value = MethodArgumentTypeMismatchException.class)
	public ResponseEntity<ResponseDTO<Void>> handleMethodArgumentTypeMismatchException(MethodArgumentTypeMismatchException ex) {
		return ResponseEntity
				.status(GlobalException.Type.INVALID_REQUEST.getCode())
				.body(
						ResponseDTO.fail(
								GlobalException.Type.INVALID_REQUEST.getCode(),
								"Invalid parameter: " + ex.getName()
						)
				);
	}

	@ExceptionHandler(value = HttpRequestMethodNotSupportedException.class)
	public ResponseEntity<ResponseDTO<Void>> handleMethodNotSupportedException(HttpRequestMethodNotSupportedException ex) {
		return ResponseEntity
				.status(HttpStatus.METHOD_NOT_ALLOWED)
				.body(
						ResponseDTO.fail(
								HttpStatus.METHOD_NOT_ALLOWED.value(),
								"Method not allowed"
						)
				);
	}

	@ExceptionHandler(value = NoResourceFoundException.class)
	public ResponseEntity<ResponseDTO<Void>> handleNoResourceFoundException(NoResourceFoundException ex) {
		return ResponseEntity
				.status(HttpStatus.NOT_FOUND)
				.body(
						ResponseDTO.fail(
								HttpStatus.NOT_FOUND.value(),
								"Resource not found"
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

	@ExceptionHandler(value = AccessDeniedException.class)
	public ResponseEntity<ResponseDTO<Void>> handleAccessDeniedException(AccessDeniedException ex) {
		return ResponseEntity
				.status(GlobalException.Type.FORBIDDEN.getCode())
				.body(
						ResponseDTO.fail(
								GlobalException.Type.FORBIDDEN.getCode(),
								"Forbidden"
						)
				);
	}

	@ExceptionHandler(value = Exception.class)
	public ResponseEntity<ResponseDTO<Void>> handleGenericException(Exception ex) {
		log.error("Unhandled unexpected exception", ex);
		return ResponseEntity
				.status(GlobalException.Type.INTERNAL_SERVER_ERROR.getCode())
				.body(
						ResponseDTO.fail(
								GlobalException.Type.INTERNAL_SERVER_ERROR.getCode(),
								"Internal server error"
						)
				);
	}

}