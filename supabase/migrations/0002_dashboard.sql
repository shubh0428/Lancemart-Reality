-- ============================================================================
-- dashboard_metrics(): all KPI + chart data for the current tenant, one call.
-- SECURITY DEFINER but strictly scoped to public.current_tenant_id().
-- ============================================================================
create or replace function public.dashboard_metrics()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  t uuid := public.current_tenant_id();
  v_new_24h int;
  v_speed numeric;
  v_viewings_week int;
  v_active int;
  v_revenue_mtd bigint;
  v_overdue int;
  v_total int;
  v_by_day jsonb;
  v_by_source jsonb;
  v_pipeline jsonb;
  v_recent jsonb;
begin
  if t is null then
    return jsonb_build_object('error', 'no_tenant');
  end if;

  select count(*) into v_new_24h
  from leads where tenant_id = t and created_at > now() - interval '24 hours';

  -- avg seconds from lead creation to first outbound message (last 30 days)
  select avg(extract(epoch from (fm.first_msg - l.created_at)))
    into v_speed
  from leads l
  join lateral (
    select min(e.created_at) as first_msg
    from events e
    where e.lead_id = l.id and e.event_type = 'message_sent'
  ) fm on true
  where l.tenant_id = t
    and l.created_at > now() - interval '30 days'
    and fm.first_msg is not null;

  select count(*) into v_viewings_week
  from leads
  where tenant_id = t and stage = 'viewing_booked'
    and updated_at >= date_trunc('week', now());

  select count(*) into v_active
  from leads where tenant_id = t and stage in ('viewing_done', 'booking');

  select coalesce(sum(budget_max), 0) into v_revenue_mtd
  from leads
  where tenant_id = t and stage = 'closed_won'
    and updated_at >= date_trunc('month', now());

  select count(*) into v_overdue
  from leads
  where tenant_id = t and next_action_at is not null
    and next_action_at < now()
    and stage not in ('closed_won', 'closed_lost');

  select count(*) into v_total from leads where tenant_id = t;

  -- leads per day for the last 14 days (gap-filled)
  select jsonb_agg(jsonb_build_object('day', d.day, 'count', coalesce(c.n, 0)) order by d.day)
    into v_by_day
  from (
    select generate_series(
      date_trunc('day', now()) - interval '13 days',
      date_trunc('day', now()),
      interval '1 day'
    )::date as day
  ) d
  left join (
    select date_trunc('day', created_at)::date as day, count(*) n
    from leads where tenant_id = t and created_at > now() - interval '14 days'
    group by 1
  ) c on c.day = d.day;

  select jsonb_agg(jsonb_build_object('source', source, 'count', n) order by n desc)
    into v_by_source
  from (
    select source, count(*) n from leads where tenant_id = t group by source
  ) s;

  select jsonb_agg(jsonb_build_object('stage', stage, 'count', n))
    into v_pipeline
  from (
    select stage, count(*) n from leads where tenant_id = t group by stage
  ) p;

  select jsonb_agg(row_to_json(r)) into v_recent
  from (
    select l.id, l.first_name, l.last_name, l.source, l.stage, l.score,
           l.created_at, a.name as agent_name
    from leads l
    left join agents a on a.id = l.assigned_agent_id
    where l.tenant_id = t
    order by l.created_at desc
    limit 6
  ) r;

  return jsonb_build_object(
    'new_leads_24h', v_new_24h,
    'speed_to_lead_seconds', v_speed,
    'viewings_week', v_viewings_week,
    'active_deals', v_active,
    'revenue_mtd', v_revenue_mtd,
    'overdue_followups', v_overdue,
    'total_leads', v_total,
    'by_day', coalesce(v_by_day, '[]'::jsonb),
    'by_source', coalesce(v_by_source, '[]'::jsonb),
    'pipeline', coalesce(v_pipeline, '[]'::jsonb),
    'recent', coalesce(v_recent, '[]'::jsonb)
  );
end;
$$;
