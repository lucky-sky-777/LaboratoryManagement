package com.thienbao.laboratorymanagement.backend;

import com.thienbao.laboratorymanagement.backend.common.exception.entity.GlobalException;
import com.thienbao.laboratorymanagement.backend.domain.equipment.service.EquipmentService;
import com.thienbao.laboratorymanagement.backend.domain.equipment.dto.UpdateEquipmentRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.entity.EquipmentBorrow;
import com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.dto.CreateEquipmentBorrowRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.service.EquipmentBorrowService;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.entity.Laboratory;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.service.LaboratoryService;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_booking.dto.CreateLaboratoryBookingRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_booking.service.LaboratoryBookingService;
import com.thienbao.laboratorymanagement.backend.domain.org_user.service.OrganizationUserService;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

import java.time.Instant;
import java.util.concurrent.*;
import java.util.function.Supplier;
import static org.junit.jupiter.api.Assertions.*;

class BackendApplicationTests extends IsolatedDatabaseTest {
	@Autowired JdbcTemplate sql;
	@Autowired EquipmentBorrowService loans;
	@Autowired LaboratoryBookingService rooms;
	@Autowired LaboratoryService labs;
	@Autowired EquipmentService equipment;
	@Autowired OrganizationUserService members;

	@BeforeEach void seed() {
		sql.execute("""
				truncate organizations, users restart identity cascade;
				alter table equipment_borrows alter column created_at set default now();
				alter table laboratory_bookings alter column created_at set default now();
				alter table notifications alter column created_at set default now();
				alter table audit_logs alter column created_at set default now();
				insert into users(id,username,email_verified,joined_at,provider) overriding system value
				  values (1,'manager',true,now(),'INTERNAL'),(2,'member',true,now(),'INTERNAL');
				insert into organizations(id,name,code,privacy,creator_user_id,created_at) overriding system value
				  values(1,'organization','ORG','PUBLIC',1,now());
				insert into organization_users(organization_id,user_id,role,joined_at)
				  values(1,1,'OWNER',now()),(1,2,'MEMBER',now());
				insert into laboratories(id,name,status,organization_id,creator_user_id,created_at) overriding system value
				  values(1,'room','ACTIVE',1,1,now());
				insert into equipments(id,name,quantity,maintenance_quantity,broken_quantity,tracking_type,status,laboratory_id,qr_code,created_at)
				  overriding system value values(1,'device',6,0,0,'QUANTITY','AVAILABLE',1,'qr',now());
				""");
	}

	private final Instant start = Instant.now().plusSeconds(3600);
	private final Instant end = start.plusSeconds(3600);

	private Long request(int quantity) {
		return loans.createBorrow(1L, 1L, CreateEquipmentBorrowRequestDto.builder()
				.startAt(start).endAt(end).quantity(quantity).build(), 2L).getId();
	}

	private Long booking() {
		return rooms.createBooking(1L, 1L, CreateLaboratoryBookingRequestDto.builder()
				.startAt(start).endAt(end).build(), 2L).getId();
	}

	@Test void priorityAndEarlyHandover() {
		Long pending = request(1), first = request(2), second = request(3);
		loans.approveBorrow(1L, second, 1L);
		loans.approveBorrow(1L, first, 1L);
		assertThrows(GlobalException.class, () -> loans.handOverBorrow(1L, first, 1L));
		assertThrows(GlobalException.class, () -> equipment.deleteEquipment(1L,1L,1L,1L));
		equipment.updateEquipment(1L, 1L, 1L, UpdateEquipmentRequestDto.builder().quantity(2).build(), 1L);
		assertEquals(EquipmentBorrow.Status.APPROVED, loans.getBorrowById(1L, first, 2L).getStatus());
		assertEquals(EquipmentBorrow.Status.CANCELLED, loans.getBorrowById(1L, pending, 2L).getStatus());
		assertNotNull(loans.getBorrowById(1L, second, 2L).getCancelReason());
		assertEquals(2, sql.queryForObject("select count(*) from notifications where type='BORROW_CANCELLED'", Integer.class));
	}

	@Test void inactiveRoomCancelsBoth() {
		Long id = booking();
		rooms.approveBooking(1L,id,1L);
		assertThrows(GlobalException.class, () -> rooms.checkInBooking(1L,id,1L));
		assertThrows(GlobalException.class, () -> labs.deleteLaboratory(1L,1L,1L));
		request(2);
		labs.updateLaboratoryStatus(1L,1L,Laboratory.Status.INACTIVE,1L);
		assertNotNull(rooms.getBookingById(1L,id,2L).getCancelReason());
		assertEquals(1, sql.queryForObject("select count(*) from equipment_borrows where status='CANCELLED'", Integer.class));
	}

	@Test void leavingCancelsUncollected() {
		booking();
		request(1);
		members.leaveOrganization(1L,2L);
		assertEquals(2,sql.queryForObject("select count(*) from audit_logs where action like '%CANCELLED'", Integer.class));
	}

	@Test void concurrentRequests() throws Exception {
		compete(() -> request(4));
		compete(this::booking);
	}

	void compete(Supplier<Long> operation) throws Exception {
		try (var pool = Executors.newFixedThreadPool(2)) {
			var barrier = new CyclicBarrier(2);
			Callable<Integer> run = () -> {
				barrier.await(5, TimeUnit.SECONDS);
				try { operation.get(); return 0; }
				catch (GlobalException ex) { return ex.getCode(); }
			};
			var a = pool.submit(run);
			var b = pool.submit(run);
			assertEquals(409, a.get(15, TimeUnit.SECONDS) + b.get(15, TimeUnit.SECONDS));
		}
	}

	@Test void capacityUsesPeakNotSum() {
		request(3);
		loans.createBorrow(1L,1L,CreateEquipmentBorrowRequestDto.builder()
				.startAt(end).endAt(end.plusSeconds(3600)).quantity(3).build(),2L);
		assertEquals(3, loans.availability(1L,1L,start,end.plusSeconds(3600),2L).available_in_window());
		loans.createBorrow(1L,1L,CreateEquipmentBorrowRequestDto.builder()
				.startAt(start).endAt(end.plusSeconds(3600)).quantity(3).build(),2L);
		assertThrows(GlobalException.class, () -> request(1));
	}

	@Test void rejectAndExpiryGuards() {
		Long id = request(2);
		Long room = booking();
		assertThrows(GlobalException.class, () -> loans.rejectBorrow(1L,id,null,1L));
		assertThrows(GlobalException.class, () -> rooms.rejectBooking(1L,room,null,1L));
		assertThrows(GlobalException.class, () -> loans.approveBorrow(1L,id,2L));
		sql.update("update equipment_borrows set start_at=now()-interval '1 hour',end_at=now()");
		sql.update("update laboratory_bookings set start_at=now()-interval '1 hour',end_at=now()");
		assertThrows(GlobalException.class, () -> loans.cancelBorrow(1L,id,1L));
		assertThrows(GlobalException.class, () -> rooms.cancelBooking(1L,room,1L));
		assertTrue(rooms.getBookingById(1L,room,1L).getAllowedActions().isEmpty());
		assertEquals(EquipmentBorrow.Status.EXPIRED, loans.getBorrowById(1L,id,1L).getStatus());
	}

	@Test void heldUnitsSurviveAndDamagedReturnReleasesOnlyGoodUnits() {
		Long id = loans.createBorrow(1L,1L,CreateEquipmentBorrowRequestDto.builder()
				.startAt(Instant.now().minusSeconds(60)).endAt(start).quantity(4).build(),2L).getId();
		Long future = request(6);
		loans.approveBorrow(1L,id,1L);
		loans.handOverBorrow(1L,id,1L);
		assertThrows(GlobalException.class, () -> members.leaveOrganization(1L,2L));
		assertThrows(GlobalException.class, () -> labs.deleteLaboratory(1L,1L,1L));
		assertThrows(GlobalException.class, () -> loans.handOverBorrow(1L,id,1L));
		loans.returnBorrow(1L,id,com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.dto.ReturnEquipmentBorrowRequestDto.builder()
				.brokenQuantity(1).maintenanceQuantity(1).build(),1L);
		assertEquals(4,loans.availability(1L,1L,start,end,2L).available_now());
		assertEquals(EquipmentBorrow.Status.CANCELLED,loans.getBorrowById(1L,future,1L).getStatus());
		assertThrows(GlobalException.class, () -> loans.returnBorrow(1L,id,null,1L));
	}

	@Test void competingDecisionsOnlyCommitOnce() throws Exception {
		Long id = request(3);
		compete(() -> loans.approveBorrow(1L,id,1L).getId());
		assertEquals(1,sql.queryForObject("select count(*) from audit_logs where action='BORROW_APPROVED'",Integer.class));
	}

	@Test void strictQuantityJson(@Autowired tools.jackson.databind.ObjectMapper mapper) {
		for (String invalid : new String[]{"-1","0.5","1.9","2147483648","true"}) {
			assertThrows(tools.jackson.core.JacksonException.class, () -> mapper.readValue(
					"{\"quantity\":" + invalid + "}", CreateEquipmentBorrowRequestDto.class));
		}
		assertEquals(3, mapper.readValue("{\"quantity\":3}",CreateEquipmentBorrowRequestDto.class).getQuantity());
	}

	@Test void roomHandoverAndExit() {
		Long room = rooms.createBooking(1L,1L,CreateLaboratoryBookingRequestDto.builder()
				.startAt(Instant.now().minusSeconds(5)).endAt(start).build(),2L).getId();
		Long next = booking();
		rooms.approveBooking(1L,room,1L);
		rooms.approveBooking(1L,next,1L);
		rooms.checkInBooking(1L,room,1L);
		assertThrows(GlobalException.class, () -> members.removeMember(1L,2L,1L));
		assertThrows(GlobalException.class, () -> rooms.cancelBooking(1L,room,1L));
		labs.updateLaboratoryStatus(1L,1L,Laboratory.Status.INACTIVE,1L);
		assertNotNull(rooms.getBookingById(1L,next,1L).getCancelReason());
		assertTrue(rooms.getBookingById(1L,room,1L).getAllowedActions().contains("CHECK_OUT"));
		rooms.checkOutBooking(1L,room,1L);
		assertTrue(rooms.getBookingById(1L,room,1L).getAllowedActions().isEmpty());
	}

	@Test void overdueBlocksEvenFutureLoans() {
		Long id = loans.createBorrow(1L,1L,CreateEquipmentBorrowRequestDto.builder()
				.startAt(Instant.now().minusSeconds(60)).endAt(start).quantity(4).build(),2L).getId();
		loans.approveBorrow(1L,id,1L);
		loans.handOverBorrow(1L,id,1L);
		var future = loans.availability(1L,1L,start,end,2L);
		assertEquals(2, future.available_now());
		assertEquals(6, future.available_in_window());
		sql.update("update equipment_borrows set end_at=now() where id=?",id);
		assertEquals(2, loans.availability(1L,1L,start,end,2L).available_in_window());
		assertEquals(EquipmentBorrow.Status.OVERDUE, loans.getBorrowById(1L,id,1L).getStatus());
		assertThrows(GlobalException.class, () -> request(3));
		loans.returnBorrow(1L,id,null,1L);
		assertEquals(6, loans.availability(1L,1L,start,end,2L).available_in_window());
	}
}
