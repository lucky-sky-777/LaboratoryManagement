package com.thienbao.laboratorymanagement.backend.domain.laboratory_booking.controller;

import com.thienbao.laboratorymanagement.backend.domain.auth.internal.dto.ResponseDTO;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.service.AuthService;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.service.JwtService;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_booking.dto.CreateLaboratoryBookingRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_booking.dto.LaboratoryBookingResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_booking.dto.RejectLaboratoryBookingRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_booking.entity.LaboratoryBooking;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_booking.service.LaboratoryBookingService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@RequiredArgsConstructor
@PreAuthorize("@TokenSecurity.isValid()")
@RequestMapping("/api")
@RestController
public class LaboratoryBookingController {

	LaboratoryBookingService laboratoryBookingService;
	AuthService authService;
	JwtService jwtService;

	private Long getCurrentUserId() {
		Authentication authentication = authService.getAuthentication();
		return jwtService.extractUserIdFromAuthentication(authentication);
	}

	@GetMapping("/bookings/my")
	public ResponseDTO<List<LaboratoryBookingResponseDto>> getMyBookings(
			@RequestParam(name = "status", required = false) LaboratoryBooking.Status status
	) {
		List<LaboratoryBookingResponseDto> list = laboratoryBookingService.getMyBookingsAcrossOrgs(
				status,
				getCurrentUserId()
		);
		return ResponseDTO.ok("Get my laboratory bookings successful", list);
	}

	@PostMapping("/organizations/{orgId}/laboratories/{labId}/bookings")
	public ResponseDTO<LaboratoryBookingResponseDto> createBooking(
			@PathVariable("orgId") Long orgId,
			@PathVariable("labId") Long labId,
			@RequestBody CreateLaboratoryBookingRequestDto request
	) {
		LaboratoryBookingResponseDto created = laboratoryBookingService.createBooking(
				orgId,
				labId,
				request,
				getCurrentUserId()
		);
		return ResponseDTO.ok("Create laboratory booking successful", created);
	}

	@GetMapping("/organizations/{orgId}/laboratories/{labId}/bookings/schedule")
	public ResponseDTO<List<LaboratoryBookingResponseDto>> getLaboratorySchedule(
			@PathVariable("orgId") Long orgId,
			@PathVariable("labId") Long labId
	) {
		List<LaboratoryBookingResponseDto> list = laboratoryBookingService.getLaboratorySchedule(
				orgId,
				labId,
				getCurrentUserId()
		);
		return ResponseDTO.ok("Get laboratory booking schedule successful", list);
	}

	@GetMapping("/organizations/{orgId}/bookings")
	public ResponseDTO<List<LaboratoryBookingResponseDto>> getOrganizationBookings(
			@PathVariable("orgId") Long orgId,
			@RequestParam(name = "lab_id", required = false) Long labId,
			@RequestParam(name = "status", required = false) LaboratoryBooking.Status status,
			@RequestParam(name = "mine_only", required = false) Boolean mineOnly
	) {
		List<LaboratoryBookingResponseDto> list = laboratoryBookingService.getOrganizationBookings(
				orgId,
				labId,
				status,
				mineOnly,
				getCurrentUserId()
		);
		return ResponseDTO.ok("Get organization bookings successful", list);
	}

	@GetMapping("/organizations/{orgId}/bookings/my")
	public ResponseDTO<List<LaboratoryBookingResponseDto>> getMyOrganizationBookings(
			@PathVariable("orgId") Long orgId,
			@RequestParam(name = "status", required = false) LaboratoryBooking.Status status
	) {
		List<LaboratoryBookingResponseDto> list = laboratoryBookingService.getOrganizationBookings(
				orgId,
				null,
				status,
				true,
				getCurrentUserId()
		);
		return ResponseDTO.ok("Get my organization bookings successful", list);
	}

	@GetMapping("/organizations/{orgId}/bookings/{bookingId}")
	public ResponseDTO<LaboratoryBookingResponseDto> getBookingById(
			@PathVariable("orgId") Long orgId,
			@PathVariable("bookingId") Long bookingId
	) {
		LaboratoryBookingResponseDto dto = laboratoryBookingService.getBookingById(
				orgId,
				bookingId,
				getCurrentUserId()
		);
		return ResponseDTO.ok("Get laboratory booking successful", dto);
	}

	@PostMapping("/organizations/{orgId}/bookings/{bookingId}/approve")
	public ResponseDTO<LaboratoryBookingResponseDto> approveBooking(
			@PathVariable("orgId") Long orgId,
			@PathVariable("bookingId") Long bookingId
	) {
		LaboratoryBookingResponseDto dto = laboratoryBookingService.approveBooking(
				orgId,
				bookingId,
				getCurrentUserId()
		);
		return ResponseDTO.ok("Approve laboratory booking successful", dto);
	}

	@PostMapping("/organizations/{orgId}/bookings/{bookingId}/reject")
	public ResponseDTO<LaboratoryBookingResponseDto> rejectBooking(
			@PathVariable("orgId") Long orgId,
			@PathVariable("bookingId") Long bookingId,
			@RequestBody(required = false) RejectLaboratoryBookingRequestDto request
	) {
		LaboratoryBookingResponseDto dto = laboratoryBookingService.rejectBooking(
				orgId,
				bookingId,
				request,
				getCurrentUserId()
		);
		return ResponseDTO.ok("Reject laboratory booking successful", dto);
	}

	@PostMapping("/organizations/{orgId}/bookings/{bookingId}/cancel")
	public ResponseDTO<LaboratoryBookingResponseDto> cancelBooking(
			@PathVariable("orgId") Long orgId,
			@PathVariable("bookingId") Long bookingId
	) {
		LaboratoryBookingResponseDto dto = laboratoryBookingService.cancelBooking(
				orgId,
				bookingId,
				getCurrentUserId()
		);
		return ResponseDTO.ok("Cancel laboratory booking successful", dto);
	}

	@PostMapping("/organizations/{orgId}/bookings/{bookingId}/check-in")
	public ResponseDTO<LaboratoryBookingResponseDto> checkInBooking(
			@PathVariable("orgId") Long orgId,
			@PathVariable("bookingId") Long bookingId
	) {
		LaboratoryBookingResponseDto dto = laboratoryBookingService.checkInBooking(
				orgId,
				bookingId,
				getCurrentUserId()
		);
		return ResponseDTO.ok("Check in laboratory booking successful", dto);
	}

	@PostMapping("/organizations/{orgId}/bookings/{bookingId}/check-out")
	public ResponseDTO<LaboratoryBookingResponseDto> checkOutBooking(
			@PathVariable("orgId") Long orgId,
			@PathVariable("bookingId") Long bookingId
	) {
		LaboratoryBookingResponseDto dto = laboratoryBookingService.checkOutBooking(
				orgId,
				bookingId,
				getCurrentUserId()
		);
		return ResponseDTO.ok("Check out laboratory booking successful", dto);
	}

}
