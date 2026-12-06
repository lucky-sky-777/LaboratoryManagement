package com.thienbao.laboratorymanagement.backend.config;

import com.thienbao.laboratorymanagement.backend.common.exception.custom.CustomAccessDeniedHandler;
import com.thienbao.laboratorymanagement.backend.common.exception.custom.CustomAuthenticationEntryPoint;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.server.resource.web.BearerTokenResolver;
import org.springframework.security.oauth2.server.resource.web.DefaultBearerTokenResolver;
import org.springframework.security.web.SecurityFilterChain;

import java.util.Set;

@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@RequiredArgsConstructor
@EnableWebSecurity
@EnableMethodSecurity
@Configuration
public class SecurityConfig {

	private static final Set<String> SKIP_BEARER_RESOLUTION_PATHS = Set.of(
			"/api/auth/signin",
			"/api/auth/signup",
			"/api/auth/refresh",
			"/api/auth/google/signin",
			"/api/auth/google/exchange",
			"/api/auth/google/callback",
			"/api/auth/mezon/signin",
			"/api/auth/mezon/exchange",
			"/api/auth/mezon/callback"
	);

	CustomAuthenticationEntryPoint customAuthenticationEntryPoint;
	CustomAccessDeniedHandler customAccessDeniedHandler;

	CorsConfig corsConfig;
	JwtConfig jwtConfig;

	@Bean
	public BearerTokenResolver bearerTokenResolver() {
		DefaultBearerTokenResolver delegate = new DefaultBearerTokenResolver();
		return request -> {
			String uri = request.getRequestURI();
			if (uri != null && SKIP_BEARER_RESOLUTION_PATHS.contains(uri)) {
				return null;
			}
			return delegate.resolve(request);
		};
	}

	@Bean
	public SecurityFilterChain filterChain(HttpSecurity httpSecurity) {
		httpSecurity
				.csrf(AbstractHttpConfigurer::disable)
//				.cors(cors -> cors
//						.configurationSource(
//								corsConfig.corsConfigurationSource()
//						)
//				)
				.sessionManagement(session -> session
						.sessionCreationPolicy(SessionCreationPolicy.STATELESS)
				)
				.exceptionHandling(exception -> exception
						.authenticationEntryPoint(customAuthenticationEntryPoint)
						.accessDeniedHandler(customAccessDeniedHandler)
				)
				.oauth2ResourceServer(oauth2 -> oauth2
						.authenticationEntryPoint(customAuthenticationEntryPoint)
						.bearerTokenResolver(bearerTokenResolver())
						//.jwt(Customizer.withDefaults())
						.jwt(jwt -> jwt
								.decoder(
										jwtConfig.accessTokenDecoder()
								)
						)
				)
				.authorizeHttpRequests(authorize -> authorize

						/// AuthController

						.requestMatchers(HttpMethod.POST, "/api/auth/signin").permitAll()
						.requestMatchers(HttpMethod.POST, "/api/auth/signup").permitAll()
						.requestMatchers(HttpMethod.POST, "/api/auth/signout").authenticated()
						.requestMatchers(HttpMethod.POST, "/api/auth/refresh").permitAll()

						.requestMatchers(HttpMethod.GET, "/api/auth/user").authenticated()
						.requestMatchers(HttpMethod.GET, "/api/auth/state").authenticated()

						/// OAuthController

						.requestMatchers(HttpMethod.POST, "/api/auth/google/signin").permitAll()
						.requestMatchers(HttpMethod.POST, "/api/auth/mezon/signin").permitAll()

						.requestMatchers(HttpMethod.POST, "/api/auth/google/exchange").permitAll()
						.requestMatchers(HttpMethod.POST, "/api/auth/mezon/exchange").permitAll()

						.requestMatchers(HttpMethod.GET, "/api/auth/google/callback").permitAll()
						.requestMatchers(HttpMethod.GET, "/api/auth/mezon/callback").permitAll()

						/// Public

						.requestMatchers("/api/public/**").permitAll()

						// test
						.requestMatchers("/**").permitAll()
						//.requestMatchers("/api/documents/**").permitAll()

						// actuator
						.requestMatchers("/actuator/**").permitAll()

						.anyRequest().authenticated()
				);

		return httpSecurity.build();
	}

}