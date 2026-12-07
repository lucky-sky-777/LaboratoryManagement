-- Schema additions synchronized with docs/system_requirements_specification.md

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'unique_laboratory_managers_lab_org_user'
  ) then
    alter table public."laboratory_managers"
      add constraint "unique_laboratory_managers_lab_org_user" unique ("laboratory_id", "organization_user_id");
  end if;
end $$;

create table if not exists public."equipment_categories" (
  "id" bigint not null generated always as identity primary key,
  "laboratory_id" bigint not null references public."laboratories"("id") on delete cascade,
  "name" text not null,
  "created_at" timestamptz not null default now(),
  unique("laboratory_id", "name")
);

create table if not exists public."equipments" (
  "id" bigint not null generated always as identity primary key,
  "laboratory_id" bigint not null references public."laboratories"("id") on delete cascade,
  "category_id" bigint null references public."equipment_categories"("id") on delete set null,
  "name" text not null,
  "description" text null,
  "tracking_type" text not null check ("tracking_type" in ('INDIVIDUAL', 'QUANTITY')) default 'INDIVIDUAL',
  "quantity" integer not null default 1 check ("quantity" >= 0),
  "maintenance_quantity" integer not null default 0 check ("maintenance_quantity" >= 0),
  "broken_quantity" integer not null default 0 check ("broken_quantity" >= 0),
  "status" text not null check ("status" in ('AVAILABLE', 'BORROWED', 'MAINTENANCE', 'BROKEN')) default 'AVAILABLE',
  "qr_code" text not null unique default gen_random_uuid()::text,
  "created_at" timestamptz not null default now(),
  check ("tracking_type" = 'QUANTITY' or "quantity" = 1),
  check ("maintenance_quantity" + "broken_quantity" <= "quantity")
);
create index if not exists "index_equipments_laboratory_id" on public."equipments"("laboratory_id");

do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'equipments' and column_name = 'maintenance_quantity'
  ) then
    alter table public."equipments"
      add column "maintenance_quantity" integer not null default 0 check ("maintenance_quantity" >= 0);
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'equipments' and column_name = 'broken_quantity'
  ) then
    alter table public."equipments"
      add column "broken_quantity" integer not null default 0 check ("broken_quantity" >= 0);
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'check_equipments_status_quantities'
  ) then
    alter table public."equipments"
      add constraint "check_equipments_status_quantities"
      check ("maintenance_quantity" + "broken_quantity" <= "quantity");
  end if;
end $$;

create table if not exists public."equipment_borrows" (
  "id" bigint not null generated always as identity primary key,
  "equipment_id" bigint not null references public."equipments"("id") on delete cascade,
  "quantity" integer not null default 1 check ("quantity" > 0),
  "creator_user_id" bigint not null references public."users"("id") on delete cascade,
  "start_at" timestamptz not null,
  "end_at" timestamptz not null,
  "status" text not null check ("status" in ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED', 'HANDED_OVER', 'RETURNED', 'OVERDUE')) default 'PENDING',
  "actor_user_id" bigint null references public."users"("id") on delete set null,
  "acted_at" timestamptz null,
  "reject_reason" text null,
  "handed_over_at" timestamptz null,
  "returned_at" timestamptz null,
  "created_at" timestamptz not null default now(),
  check ("end_at" > "start_at")
);
create index if not exists "index_equipment_borrows_equipment_id_start_at_end_at"
  on public."equipment_borrows"("equipment_id", "start_at", "end_at");
create index if not exists "index_equipment_borrows_creator_user_id"
  on public."equipment_borrows"("creator_user_id");

create table if not exists public."laboratory_bookings" (
  "id" bigint not null generated always as identity primary key,
  "laboratory_id" bigint not null references public."laboratories"("id") on delete cascade,
  "creator_user_id" bigint not null references public."users"("id") on delete cascade,
  "start_at" timestamptz not null,
  "end_at" timestamptz not null,
  "status" text not null check ("status" in ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED', 'IN_USE', 'COMPLETED', 'EXPIRED')) default 'PENDING',
  "actor_user_id" bigint null references public."users"("id") on delete set null,
  "acted_at" timestamptz null,
  "reject_reason" text null,
  "started_at" timestamptz null,
  "finished_at" timestamptz null,
  "created_at" timestamptz not null default now(),
  check ("end_at" > "start_at")
);
create index if not exists "index_laboratory_bookings_laboratory_id_start_at_end_at"
  on public."laboratory_bookings"("laboratory_id", "start_at", "end_at");
create unique index if not exists "unique_index_laboratory_bookings_laboratory_id_start_at_end_at"
  on public."laboratory_bookings"("laboratory_id", "start_at", "end_at")
  where "status" in ('APPROVED', 'IN_USE');
create index if not exists "index_laboratory_bookings_creator_user_id"
  on public."laboratory_bookings"("creator_user_id");

create table if not exists public."notifications" (
  "id" bigint not null generated always as identity primary key,
  "user_id" bigint not null references public."users"("id") on delete cascade,
  "type" text not null,
  "content" text not null,
  "ref_type" text null,
  "ref_id" bigint null,
  "is_read" boolean not null default false,
  "created_at" timestamptz not null default now()
);
create index if not exists "index_notifications_user_id_is_read"
  on public."notifications"("user_id", "is_read");

create table if not exists public."audit_logs" (
  "id" bigint not null generated always as identity primary key,
  "organization_id" bigint not null references public."organizations"("id") on delete cascade,
  "laboratory_id" bigint null references public."laboratories"("id") on delete set null,
  "actor_user_id" bigint null references public."users"("id") on delete set null,
  "action" text not null,
  "entity_type" text not null,
  "entity_id" bigint not null,
  "old_value" jsonb null,
  "new_value" jsonb null,
  "created_at" timestamptz not null default now()
);
create index if not exists "index_audit_logs_organization_id_created_at"
  on public."audit_logs"("organization_id", "created_at");
create index if not exists "index_audit_logs_entity"
  on public."audit_logs"("entity_type", "entity_id");

do $$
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
end $$;
