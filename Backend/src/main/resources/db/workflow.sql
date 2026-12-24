-- Run as a single transaction. A failed preflight leaves existing records unchanged.
begin;
select pg_advisory_xact_lock(64295127);
create extension if not exists btree_gist;
lock table public.laboratory_bookings, public.equipment_borrows, public.equipments in share row exclusive mode;

do $preflight$
declare problems text;
begin
  select string_agg(issue, ', ') into problems from (
    select 'room bookings ' || a.id || '/' || b.id issue
    from public.laboratory_bookings a join public.laboratory_bookings b
      on a.laboratory_id=b.laboratory_id and a.id<b.id
    where a.status in ('APPROVED','IN_USE') and b.status in ('APPROVED','IN_USE')
      and ((a.start_at < b.end_at and b.start_at < a.end_at)
        or (a.status='IN_USE' and b.status='IN_USE'))
    union all
    select 'equipment ' || e.id from public.equipments e
    left join public.equipment_borrows b on b.equipment_id=e.id and b.status in ('HANDED_OVER','OVERDUE')
    group by e.id having coalesce(sum(b.quantity),0) > e.quantity-e.maintenance_quantity-e.broken_quantity
      or (e.status='BORROWED' and count(b.id)=0)
      or (e.status='AVAILABLE' and e.quantity>0 and coalesce(sum(b.quantity),0)>=e.quantity-e.maintenance_quantity-e.broken_quantity)
    union all
    select distinct 'overbooked equipment ' || scheduled.equipment_id from (
      select equipment_id, sum(sum(delta)) over (partition by equipment_id order by event_time) occupied
      from (
        select b.equipment_id, point.* from public.equipment_borrows b
        cross join lateral (values
          (greatest(b.start_at,now()), b.quantity),
          (b.end_at, -b.quantity)
        ) point(event_time,delta)
        where b.status in ('PENDING','APPROVED','HANDED_OVER') and b.end_at > now()
      ) events group by equipment_id, event_time
    ) scheduled join public.equipments e on e.id=scheduled.equipment_id
    where scheduled.occupied > e.quantity-e.maintenance_quantity-e.broken_quantity
    union all
    select 'booking dates ' || id from public.laboratory_bookings
      where status='IN_USE' and (started_at is null or finished_at is not null)
    union all
    select 'borrow dates ' || id from public.equipment_borrows
      where status in ('HANDED_OVER','OVERDUE') and (handed_over_at is null or returned_at is not null)
  ) problems_found;
  if problems is not null then raise exception 'Review workflow conflicts: %', problems; end if;
end $preflight$;

alter table public.equipment_borrows add column if not exists cancel_reason text;
alter table public.laboratory_bookings add column if not exists cancel_reason text;
do $constraints$
declare old_check record;
begin
  for old_check in select conname from pg_constraint
    where conrelid='public.equipment_borrows'::regclass and contype='c'
      and pg_get_constraintdef(oid) like '%HANDED_OVER%' and pg_get_constraintdef(oid) like '%PENDING%'
      and pg_get_constraintdef(oid) not like '%EXPIRED%'
  loop
    execute format('alter table public.equipment_borrows drop constraint %I',old_check.conname);
  end loop;
  if not exists (select from pg_constraint where conrelid='public.equipment_borrows'::regclass
        and contype='c' and pg_get_constraintdef(oid) like '%EXPIRED%') then
    alter table public.equipment_borrows add constraint equipment_borrows_workflow_status
      check(status in ('PENDING','APPROVED','REJECTED','CANCELLED','HANDED_OVER','OVERDUE','RETURNED','EXPIRED'));
  end if;
  if not exists (select from pg_constraint where conrelid='public.laboratory_bookings'::regclass
      and conname='room_no_overlap') then
    alter table public.laboratory_bookings add constraint room_no_overlap exclude using gist
      (laboratory_id with =, tstzrange(start_at,end_at,'[)') with &&) where (status in ('APPROVED','IN_USE'));
  end if;
end $constraints$;
create unique index if not exists one_in_use_per_lab on public.laboratory_bookings(laboratory_id) where status='IN_USE';

create or replace function public.advance_lab_workflows() returns void language plpgsql as $function$
declare cutoff timestamptz := statement_timestamp();
begin
  with due as (
    select id, status from public.laboratory_bookings
    where status in ('PENDING','APPROVED') and end_at<=cutoff for update skip locked
  ), changed as (
    update public.laboratory_bookings b set status='EXPIRED' from due d where b.id=d.id
    returning b.*, d.status previous
  ), notices as (
    insert into public.notifications(user_id,type,content,ref_type,ref_id)
    select creator_user_id,'BOOKING_EXPIRED','Đăng ký phòng #' || id || ' đã hết hạn','LABORATORY_BOOKING',id from changed
  )
  insert into public.audit_logs(organization_id,laboratory_id,action,entity_type,entity_id,old_value,new_value)
  select l.organization_id,l.id,'BOOKING_EXPIRED','LABORATORY_BOOKING',b.id,
    jsonb_build_object('status',previous,'laboratory_id',l.id,'start_at',b.start_at,'end_at',b.end_at),
    jsonb_build_object('status',b.status,'laboratory_id',l.id,'start_at',b.start_at,'end_at',b.end_at)
  from changed b join public.laboratories l on l.id=b.laboratory_id;

  with due as (
    select id, status from public.equipment_borrows
    where status in ('PENDING','APPROVED','HANDED_OVER') and end_at<=cutoff for update skip locked
  ), changed as (
    update public.equipment_borrows b set status=case when d.status='HANDED_OVER' then 'OVERDUE' else 'EXPIRED' end
    from due d where b.id=d.id returning b.*, d.status previous
  ), notices as (
    insert into public.notifications(user_id,type,content,ref_type,ref_id)
    select creator_user_id,'BORROW_' || status,'Phiếu mượn #' || id ||
      case when status='EXPIRED' then ' đã hết hạn' else ' đã quá hạn trả' end,'EQUIPMENT_BORROW',id from changed
  )
  insert into public.audit_logs(organization_id,laboratory_id,action,entity_type,entity_id,old_value,new_value)
  select l.organization_id,l.id,'BORROW_' || b.status,'EQUIPMENT_BORROW',b.id,
    jsonb_build_object('status',previous,'equipment_id',e.id,'quantity',b.quantity,'start_at',b.start_at,'end_at',b.end_at),
    jsonb_build_object('status',b.status,'equipment_id',e.id,'quantity',b.quantity,'start_at',b.start_at,'end_at',b.end_at)
  from changed b join public.equipments e on e.id=b.equipment_id join public.laboratories l on l.id=e.laboratory_id;
end $function$;

do $jobs$
begin
  if exists (select from pg_extension where extname='pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname in ('expire-unused-laboratory-bookings','mark-overdue-equipment-borrows') and username=current_user;
    perform cron.schedule('advance-lab-workflows','* * * * *','select public.advance_lab_workflows()');
  end if;
exception when insufficient_privilege then
  raise warning 'Cron unavailable. Spring will run expiry processing.';
end $jobs$;
commit;
