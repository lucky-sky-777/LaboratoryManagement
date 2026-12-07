package com.thienbao.laboratorymanagement.backend.config;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.BeansException;
import org.springframework.beans.factory.config.BeanPostProcessor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.SQLException;
import java.sql.Statement;

@Slf4j
@Configuration
public class DatabaseSchemaConfig {

	@Bean
	public static BeanPostProcessor equipmentStatusQuantitySchemaInitializer() {
		return new BeanPostProcessor() {
			@Override
			public Object postProcessAfterInitialization(Object bean, String beanName) throws BeansException {
				if (bean instanceof DataSource dataSource) {
					ensureEquipmentQuantityStatusColumns(dataSource);
					ensureScheduledDatabaseCronJobs(dataSource);
				}
				return bean;
			}
		};
	}

	private static void ensureEquipmentQuantityStatusColumns(DataSource dataSource) {
		String sql = """
				do $$
				begin
				  if exists (
				    select 1 from information_schema.tables
				    where table_schema = 'public' and table_name = 'equipments'
				  ) then
				    if not exists (
				      select 1 from information_schema.columns
				      where table_schema = 'public' and table_name = 'equipments' and column_name = 'maintenance_quantity'
				    ) then
				      alter table public."equipments"
				        add column "maintenance_quantity" integer not null default 0 check ("maintenance_quantity" >= 0);
				      update public."equipments"
				        set "maintenance_quantity" = "quantity"
				        where "status" = 'MAINTENANCE' and "maintenance_quantity" = 0;
				    end if;

				    if not exists (
				      select 1 from information_schema.columns
				      where table_schema = 'public' and table_name = 'equipments' and column_name = 'broken_quantity'
				    ) then
				      alter table public."equipments"
				        add column "broken_quantity" integer not null default 0 check ("broken_quantity" >= 0);
				      update public."equipments"
				        set "broken_quantity" = "quantity"
				        where "status" = 'BROKEN' and "broken_quantity" = 0;
				    end if;

				    if not exists (
				      select 1 from pg_constraint where conname = 'check_equipments_status_quantities'
				    ) then
				      alter table public."equipments"
				        add constraint "check_equipments_status_quantities"
				        check ("maintenance_quantity" + "broken_quantity" <= "quantity");
				    end if;
				  end if;
				end $$;
				""";

		try (Connection connection = dataSource.getConnection();
			 Statement statement = connection.createStatement()) {
			statement.execute(sql);
		} catch (SQLException e) {
			throw new IllegalStateException("Failed to ensure equipment status quantity columns", e);
		}
	}

	private static void ensureScheduledDatabaseCronJobs(DataSource dataSource) {
		String sql = """
				do $cron_do$
				begin
				  if exists (
				    select 1
				    from pg_proc p
				    join pg_namespace n on n.oid = p.pronamespace
				    where n.nspname = 'cron' and p.proname = 'schedule'
				  ) then
				    perform cron.schedule(
				      'expire-unused-laboratory-bookings',
				      '0 * * * *',
				      $job$
				        with expired as (
				          update public."laboratory_bookings"
				          set "status" = 'EXPIRED'
				          where "status" = 'APPROVED' and "end_at" < now()
				          returning "id", "laboratory_id", "creator_user_id", "start_at", "end_at"
				        ),
				        ins_notif as (
				          insert into public."notifications"("user_id", "type", "content", "ref_type", "ref_id")
				          select
				            e."creator_user_id",
				            'BOOKING_EXPIRED',
				            'Đăng ký phòng "' || l."name" || '" đã hết hạn do không nhận phòng',
				            'LABORATORY_BOOKING',
				            e."id"
				          from expired e
				          join public."laboratories" l on l."id" = e."laboratory_id"
				        )
				        insert into public."audit_logs"("organization_id", "laboratory_id", "actor_user_id", "action", "entity_type", "entity_id", "old_value", "new_value")
				        select
				          l."organization_id",
				          e."laboratory_id",
				          null,
				          'BOOKING_EXPIRED',
				          'LABORATORY_BOOKING',
				          e."id",
				          jsonb_build_object('laboratory_id', e."laboratory_id", 'status', 'APPROVED', 'start_at', e."start_at"::text, 'end_at', e."end_at"::text),
				          jsonb_build_object('laboratory_id', e."laboratory_id", 'status', 'EXPIRED', 'start_at', e."start_at"::text, 'end_at', e."end_at"::text)
				        from expired e
				        join public."laboratories" l on l."id" = e."laboratory_id";
				      $job$
				    );

				    perform cron.schedule(
				      'mark-overdue-equipment-borrows',
				      '0 * * * *',
				      $job$
				        with overdue as (
				          update public."equipment_borrows"
				          set "status" = 'OVERDUE'
				          where "status" = 'HANDED_OVER' and "end_at" < now()
				          returning "id", "equipment_id", "quantity", "creator_user_id", "start_at", "end_at"
				        ),
				        ins_notif as (
				          insert into public."notifications"("user_id", "type", "content", "ref_type", "ref_id")
				          select
				            o."creator_user_id",
				            'BORROW_OVERDUE',
				            'Yêu cầu mượn thiết bị "' || eq."name" || '" đã quá hạn trả',
				            'EQUIPMENT_BORROW',
				            o."id"
				          from overdue o
				          join public."equipments" eq on eq."id" = o."equipment_id"
				        )
				        insert into public."audit_logs"("organization_id", "laboratory_id", "actor_user_id", "action", "entity_type", "entity_id", "old_value", "new_value")
				        select
				          l."organization_id",
				          eq."laboratory_id",
				          null,
				          'BORROW_OVERDUE',
				          'EQUIPMENT_BORROW',
				          o."id",
				          jsonb_build_object('equipment_id', o."equipment_id", 'quantity', o."quantity", 'status', 'HANDED_OVER', 'start_at', o."start_at"::text, 'end_at', o."end_at"::text),
				          jsonb_build_object('equipment_id', o."equipment_id", 'quantity', o."quantity", 'status', 'OVERDUE', 'start_at', o."start_at"::text, 'end_at', o."end_at"::text)
				        from overdue o
				        join public."equipments" eq on eq."id" = o."equipment_id"
				        join public."laboratories" l on l."id" = eq."laboratory_id";
				      $job$
				    );
				  end if;
				end $cron_do$;
				""";

		try (Connection connection = dataSource.getConnection();
			 Statement statement = connection.createStatement()) {
			statement.execute(sql);
		} catch (SQLException e) {
			log.warn("Could not register pg_cron scheduled jobs for bookings/borrows: {}", e.getMessage());
		}
	}

}
