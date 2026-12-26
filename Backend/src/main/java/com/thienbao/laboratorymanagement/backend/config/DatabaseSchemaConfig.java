package com.thienbao.laboratorymanagement.backend.config;

import org.springframework.beans.BeansException;
import org.springframework.beans.factory.config.BeanPostProcessor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.SQLException;
import java.sql.Statement;

@org.springframework.scheduling.annotation.EnableScheduling
@Configuration
public class DatabaseSchemaConfig {
	@Bean
	public java.time.Clock workflowClock() {
		return java.time.Clock.systemUTC();
	}

	@Bean
	public static BeanPostProcessor equipmentStatusQuantitySchemaInitializer() {
		return new BeanPostProcessor() {
			@Override
			public Object postProcessAfterInitialization(Object bean, String beanName) throws BeansException {
				if (bean instanceof DataSource dataSource) {
					ensureEquipmentQuantityStatusColumns(dataSource);
					ensureUserSettingsTable(dataSource);
				}
				return bean;
			}
		};
	}

	private static void ensureUserSettingsTable(DataSource dataSource) {
		String sql = """
				do $$
				begin
				  if exists (
				    select 1 from information_schema.tables
				    where table_schema = 'public' and table_name = 'users'
				  ) then
				    create table if not exists public."user_settings" (
				      "user_id" bigint not null primary key references public."users"("id") on delete cascade,
				      "theme_mode" text not null default 'system' check ("theme_mode" in ('light', 'dark', 'system')),
				      "settings" jsonb not null default '{}'::jsonb,
				      "pinned_org_ids" jsonb not null default '[]'::jsonb,
				      "version" integer not null default 1 check ("version" >= 1),
				      "updated_at" timestamptz not null default now()
				    );
				  end if;
				end $$;
				""";

		try (Connection connection = dataSource.getConnection();
			 Statement statement = connection.createStatement()) {
			statement.execute(sql);
		} catch (SQLException e) {
			throw new IllegalStateException("Failed to ensure user_settings table", e);
		}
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
}
