package com.thienbao.laboratorymanagement.backend;

import com.thienbao.laboratorymanagement.backend.common.constant.JwtConstant;
import com.thienbao.laboratorymanagement.backend.common.exception.entity.GlobalException;
import com.thienbao.laboratorymanagement.backend.common.security.validator.AccessTokenValidator;
import com.thienbao.laboratorymanagement.backend.common.security.validator.RefreshTokenValidator;
import com.thienbao.laboratorymanagement.backend.config.JwtConfig;
import com.thienbao.laboratorymanagement.backend.config.SecurityConfig;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.dto.signin.SignInResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.entity.RefreshToken;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.mapper.UserMapper;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.repository.RefreshTokenRepository;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.service.AuthService;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.service.InvalidatedAccessTokenService;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.service.JwtService;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.service.RefreshTokenService;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.service.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.server.resource.web.BearerTokenResolver;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthRefreshServiceTest {

	@Mock
	AuthenticationManager authenticationManager;
	@Mock
	UserService userService;
	@Mock
	UserMapper userMapper;
	@Mock
	InvalidatedAccessTokenService invalidatedAccessTokenService;
	@Mock
	RefreshTokenRepository refreshTokenRepository;

	JwtService jwtService;
	RefreshTokenService refreshTokenService;
	AuthService authService;

	@BeforeEach
	void setUp() {
		JwtConstant jwtConstant = new JwtConstant();
		jwtConstant.SIGNER_KEY = "4619e44528898b6e086c70e42e502f0958b1b622bd3e7f40b25c6a09c51d3487";

		JwtConfig jwtConfig = new JwtConfig(new AccessTokenValidator(), new RefreshTokenValidator(), jwtConstant);
		JwtDecoder accessDecoder = jwtConfig.accessTokenDecoder();
		JwtDecoder refreshDecoder = jwtConfig.refreshTokenDecoder();

		jwtService = new JwtService(accessDecoder, refreshDecoder, jwtConstant);
		refreshTokenService = new RefreshTokenService(refreshTokenRepository);
		authService = new AuthService(
				authenticationManager,
				userService,
				userMapper,
				jwtService,
				invalidatedAccessTokenService,
				refreshTokenService
		);
	}

	@Test
	void refresh_validRefreshTokenRotatesTokensAndRevokesOldJti() {
		String rawRefresh = jwtService.generateRefreshToken(42L, "alice");
		String oldJti = jwtService.extractJtiFromRefreshToken(rawRefresh);
		RefreshToken stored = RefreshToken.builder()
				.id(1L)
				.jti(oldJti)
				.expiryDate(Instant.now().plus(7, ChronoUnit.DAYS))
				.revoked(false)
				.build();

		when(refreshTokenRepository.findByJti(oldJti)).thenReturn(Optional.of(stored));
		when(refreshTokenRepository.save(any(RefreshToken.class))).thenAnswer(inv -> inv.getArgument(0));

		SignInResponseDto response = authService.refresh(rawRefresh);

		assertNotNull(response.getAccessToken());
		assertNotNull(response.getRefreshToken());
		assertNotEquals(rawRefresh, response.getRefreshToken());
		assertTrue(stored.getRevoked());

		Jwt decodedAccess = jwtService.extractJwtFromAccessToken(response.getAccessToken());
		assertEquals("42", decodedAccess.getSubject());
		assertEquals("alice", jwtService.extractUsernameFromJwt(decodedAccess));

		ArgumentCaptor<RefreshToken> savedCaptor = ArgumentCaptor.forClass(RefreshToken.class);
		verify(refreshTokenRepository, org.mockito.Mockito.times(2)).save(savedCaptor.capture());
		RefreshToken newSaved = savedCaptor.getAllValues().get(1);
		assertEquals(jwtService.extractJtiFromRefreshToken(response.getRefreshToken()), newSaved.getJti());
	}

	@Test
	void refresh_missingOrBlankTokenThrows401() {
		GlobalException ex1 = assertThrows(GlobalException.class, () -> authService.refresh(null));
		assertEquals(401, ex1.getCode());

		GlobalException ex2 = assertThrows(GlobalException.class, () -> authService.refresh("   "));
		assertEquals(401, ex2.getCode());
	}

	@Test
	void refresh_malformedTokenThrows401() {
		GlobalException ex = assertThrows(GlobalException.class, () -> authService.refresh("not.a.jwt"));
		assertEquals(401, ex.getCode());
	}

	@Test
	void refresh_accessTokenPassedAsRefreshTokenThrows401() {
		String accessToken = jwtService.generateAccessToken(42L, "alice");
		GlobalException ex = assertThrows(GlobalException.class, () -> authService.refresh(accessToken));
		assertEquals(401, ex.getCode());
	}

	@Test
	void refresh_revokedRefreshTokenThrows401() {
		String rawRefresh = jwtService.generateRefreshToken(42L, "alice");
		String jti = jwtService.extractJtiFromRefreshToken(rawRefresh);
		RefreshToken revoked = RefreshToken.builder()
				.id(2L)
				.jti(jti)
				.expiryDate(Instant.now().plus(5, ChronoUnit.DAYS))
				.revoked(true)
				.build();

		when(refreshTokenRepository.findByJti(jti)).thenReturn(Optional.of(revoked));

		GlobalException ex = assertThrows(GlobalException.class, () -> authService.refresh(rawRefresh));
		assertEquals(401, ex.getCode());
	}

	@Test
	void bearerTokenResolver_skipsPublicAuthEndpointsEvenWithBearerHeader() {
		SecurityConfig config = new SecurityConfig(null, null, null, null);
		BearerTokenResolver resolver = config.bearerTokenResolver();

		MockHttpServletRequest refreshReq = new MockHttpServletRequest("POST", "/api/auth/refresh");
		refreshReq.addHeader("Authorization", "Bearer expired.jwt.token");
		assertNull(resolver.resolve(refreshReq));

		MockHttpServletRequest signInReq = new MockHttpServletRequest("POST", "/api/auth/signin");
		signInReq.addHeader("Authorization", "Bearer expired.jwt.token");
		assertNull(resolver.resolve(signInReq));

		MockHttpServletRequest apiReq = new MockHttpServletRequest("GET", "/api/auth/user");
		apiReq.addHeader("Authorization", "Bearer valid.jwt.token");
		assertEquals("valid.jwt.token", resolver.resolve(apiReq));
	}

}
