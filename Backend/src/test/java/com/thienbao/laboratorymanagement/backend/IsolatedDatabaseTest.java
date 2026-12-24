package com.thienbao.laboratorymanagement.backend;

import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.postgresql.PostgreSQLContainer;

@SpringBootTest(properties = {"spring.jpa.hibernate.ddl-auto=create-drop","spring.jpa.show-sql=false",
		"workflow.expiry.enabled=false",
		"MAIL_USERNAME=test","MAIL_PASSWORD=test","google.client-id=test","google.client-secret=test",
		"google.redirect-uri=test","google.auth-url=test","google.token-url=test","google.user-info-url=test",
		"mezon.client-id=test","mezon.client-secret=test","mezon.redirect-uri=test","mezon.auth-url=test",
		"mezon.token-url=test","mezon.user-info-url=test"})
abstract class IsolatedDatabaseTest {

	@DynamicPropertySource
	static void database(DynamicPropertyRegistry registry) {
		var db = new PostgreSQLContainer("postgres:16-alpine");
		db.start();
		registry.add("spring.datasource.url", db::getJdbcUrl);
		registry.add("spring.datasource.username", db::getUsername);
		registry.add("spring.datasource.password", db::getPassword);
	}
}
