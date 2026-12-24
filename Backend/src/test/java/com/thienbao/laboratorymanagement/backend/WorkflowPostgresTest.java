package com.thienbao.laboratorymanagement.backend;

import org.junit.jupiter.api.*;
import org.testcontainers.postgresql.PostgreSQLContainer;
import java.nio.file.*;
import java.sql.*;
import java.util.concurrent.*;
import static org.junit.jupiter.api.Assertions.*;

class WorkflowPostgresTest {
	private static final PostgreSQLContainer db = new PostgreSQLContainer("postgres:16-alpine");

	private static Connection connect() throws SQLException {
		return DriverManager.getConnection(db.getJdbcUrl(), db.getUsername(), db.getPassword());
	}

	@BeforeAll
	static void init() throws Exception {
		db.start();
		try (var c = connect(); var sql = c.createStatement()) {
			sql.execute("""
					create table organizations(id bigint primary key);
					create table users(id bigint primary key);
					create table laboratories(id bigint primary key, organization_id bigint references organizations(id));
					create table laboratory_managers(laboratory_id bigint, organization_user_id bigint);
					insert into organizations values (1);
					insert into laboratories values (1,1),(2,1);
					insert into users values (1);
					""");
			var dir = Path.of("src/main/resources/db");
			sql.execute(Files.readString(dir.resolve("schema.sql")));
			sql.execute("alter table equipment_borrows drop constraint equipment_borrows_status_check, add check(status in ('PENDING','APPROVED','HANDED_OVER','RETURNED','OVERDUE','CANCELLED','REJECTED'))");
			sql.execute(Files.readString(dir.resolve("workflow.sql")));
			sql.execute(Files.readString(dir.resolve("workflow.sql")));
		}
	}

	@AfterAll static void close() { db.stop(); }

	@Test void expireOnceAndKeepPhysicalHold() throws Exception {
		try (var c = connect(); var sql = c.createStatement()) {
			sql.execute("""
					insert into equipments(laboratory_id,name,tracking_type,status) values(1,'device','INDIVIDUAL','BORROWED');
					insert into laboratory_bookings(laboratory_id,creator_user_id,status,start_at,end_at)
					select 1,1,s,now()-interval '1 hour',now() from unnest(array['APPROVED','PENDING']) s;
					insert into equipment_borrows(equipment_id,creator_user_id,status,start_at,end_at)
					select 1,1,s,now()-interval '1 hour',now() from unnest(array['APPROVED','PENDING','HANDED_OVER']) s;
					select advance_lab_workflows();
					select advance_lab_workflows();
					""");
			for (String check : new String[]{
					"select count(*)=5 from notifications", "select count(*)=5 from audit_logs",
					"select count(*)=2 from laboratory_bookings where status='EXPIRED'",
					"select count(*)=2 from equipment_borrows where status='EXPIRED'",
					"select count(*)=1 from equipment_borrows where status='OVERDUE'"}) {
				var rs=sql.executeQuery(check);
				assertTrue(rs.next() && rs.getBoolean(1), check);
			}
		}
	}

	@Test void competingRoomReservations() throws Exception {
		String insert="insert into laboratory_bookings(laboratory_id, creator_user_id, status,start_at,end_at) values(2,1,'APPROVED',";
		try (var a=connect(); var b=connect(); var pool=Executors.newSingleThreadExecutor()) {
			a.setAutoCommit(false);
			a.createStatement().execute(insert+"'2030-01-01 08:00Z','2030-01-01 09:00Z')");
			var conflict=pool.submit(() -> assertThrows(SQLException.class, () ->
					b.createStatement().execute(insert+"'2030-01-01 08:30Z','2030-01-01 09:30Z')")));
			a.commit();
			assertEquals("23P01",conflict.get(10,TimeUnit.SECONDS).getSQLState());
			b.createStatement().execute(insert+"'2030-01-01 09:00Z','2030-01-01 10:00Z')");
		}
	}
}
