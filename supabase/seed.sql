-- ============================================================================
-- Demo seed for Lancemart Reality.
-- Tenant owner / admin agent = demo@lancemartreality.com
-- Safe to re-run: it wipes and rebuilds the demo tenant only.
-- ============================================================================
do $$
declare
  v_uid uuid := '0102b3bd-0f4e-422a-b774-3a71878021a2';
  v_tenant uuid;
  v_a1 uuid; v_a2 uuid; v_a3 uuid;
  v_p1 uuid; v_p2 uuid;
  agent_ids uuid[];
  proj_ids uuid[];

  first_names text[] := array['Aarav','Vivaan','Aditya','Arjun','Rohan','Kabir','Ananya','Diya','Priya','Aadhya','Riya','Isha','Pooja','Neha','Amit','Vikram','Sanjay','Deepak','Karan','Nikhil','Suresh','Manish','Rajesh','Sneha','Meera','Farhan','Zoya','Ayaan','Tara','Dev'];
  last_names text[] := array['Sharma','Verma','Patel','Reddy','Nair','Iyer','Mehta','Shah','Gupta','Singh','Kumar','Rao','Joshi','Desai','Kapoor','Malhotra','Agarwal','Bhat','Pillai','Khan'];
  cities text[] := array['Pune','Mumbai','Bengaluru','Hyderabad','Chennai','Delhi','Gurugram','Ahmedabad'];
  states text[] := array['Maharashtra','Maharashtra','Karnataka','Telangana','Tamil Nadu','Delhi','Haryana','Gujarat'];
  sources text[] := array['99acres','magicbricks','housing','meta','google','website','walkin','referral'];
  stages_w text[] := array['new','new','new','new','contacted','contacted','contacted','qualified','qualified','viewing_booked','viewing_booked','viewing_done','booking','closed_won','closed_lost'];
  timelines text[] := array['immediate','3_months','6_months','1_year','investment'];
  langs text[] := array['en','hi','mr','ta','te','gu'];
  units text[] := array['2BHK','3BHK','4BHK','Penthouse'];

  i int;
  v_lead uuid;
  v_city_idx int;
  v_src text;
  v_stage text;
  v_score int;
  v_created timestamptz;
  v_agent uuid;
  v_proj uuid;
  v_budget bigint;
  v_walk boolean;
  v_broch boolean;
  v_msg_delay int;
  v_fn text; v_ln text;
begin
  delete from tenants where owner_id = v_uid;

  insert into tenants(name, slug, owner_id, primary_color, timezone, plan)
  values ('Skyline Developers', 'skyline-developers', v_uid, '#D4A843', 'Asia/Kolkata', 'trial')
  returning id into v_tenant;

  insert into agents(tenant_id, user_id, name, email, phone, role, languages, specializations, max_leads_per_day)
  values (v_tenant, v_uid, 'Priya Sharma', 'demo@lancemartreality.com', '+919820012345', 'admin', '{en,hi,mr}', '{}', 25)
  returning id into v_a1;

  insert into agents(tenant_id, name, email, phone, role, languages, specializations, max_leads_per_day)
  values (v_tenant, 'Rahul Mehta', 'rahul@skyline.in', '+919820022345', 'team_lead', '{en,hi}', '{}', 20)
  returning id into v_a2;

  insert into agents(tenant_id, name, email, phone, role, languages, specializations, max_leads_per_day)
  values (v_tenant, 'Anjali Nair', 'anjali@skyline.in', '+919820032345', 'agent', '{en,ta,te}', '{}', 20)
  returning id into v_a3;

  insert into projects(tenant_id, name, location, city, state, rera_number, possession_date, total_units, sold_units, price_min, price_max, unit_types, status)
  values (v_tenant, 'Skyline Towers', 'Wakad', 'Pune', 'Maharashtra', 'P52100012345', '2027-06-30', 240, 86, 7500000, 14500000, '{2BHK,3BHK,4BHK}', 'active')
  returning id into v_p1;

  insert into projects(tenant_id, name, location, city, state, rera_number, possession_date, total_units, sold_units, price_min, price_max, unit_types, status)
  values (v_tenant, 'Marina Heights', 'Bandra West', 'Mumbai', 'Maharashtra', 'P51900067890', '2026-12-31', 120, 54, 32000000, 68000000, '{3BHK,4BHK,Penthouse}', 'active')
  returning id into v_p2;

  update agents set specializations = array[v_p1::text] where id = v_a2;
  update agents set specializations = array[v_p2::text] where id = v_a3;

  agent_ids := array[v_a1, v_a2, v_a3];
  proj_ids := array[v_p1, v_p2];

  for i in 1..50 loop
    v_city_idx := 1 + floor(random() * array_length(cities, 1))::int;
    v_src := sources[1 + floor(random() * array_length(sources, 1))::int];
    v_stage := stages_w[1 + floor(random() * array_length(stages_w, 1))::int];
    v_fn := first_names[1 + floor(random() * array_length(first_names, 1))::int];
    v_ln := last_names[1 + floor(random() * array_length(last_names, 1))::int];

    -- a few very fresh leads for the 24h KPI, rest spread over 30 days
    if i <= 5 then
      v_created := now() - (random() * interval '20 hours');
    else
      v_created := now() - (random() * interval '30 days');
    end if;

    -- score correlated with stage
    v_score := case v_stage
      when 'new' then 20 + floor(random()*25)::int
      when 'contacted' then 35 + floor(random()*25)::int
      when 'qualified' then 55 + floor(random()*25)::int
      when 'viewing_booked' then 65 + floor(random()*25)::int
      when 'viewing_done' then 70 + floor(random()*25)::int
      when 'booking' then 80 + floor(random()*18)::int
      when 'closed_won' then 85 + floor(random()*15)::int
      else 15 + floor(random()*30)::int
    end;
    v_score := least(100, v_score);

    -- unassigned for most 'new', else a random agent
    if v_stage = 'new' and random() < 0.6 then v_agent := null;
    else v_agent := agent_ids[1 + floor(random() * 3)::int];
    end if;

    v_proj := proj_ids[1 + floor(random() * 2)::int];
    v_budget := (6000000 + floor(random()*60)::bigint * 1000000);
    v_walk := random() < 0.45;
    v_broch := random() < 0.5;

    insert into leads(
      tenant_id, project_id, first_name, last_name, phone, email, city, state, language,
      source, source_id, score, stage, budget_min, budget_max, timeline, unit_preference, purpose,
      assigned_agent_id, assigned_at,
      walkthrough_opened, walkthrough_time_seconds, walkthrough_rooms_viewed, brochure_opened,
      consent_whatsapp, consent_call, consent_captured_at, consent_source,
      next_action, next_action_at, tags, created_at, updated_at
    ) values (
      v_tenant, v_proj, v_fn, v_ln,
      '+9198' || lpad(floor(random()*100000000)::text, 8, '0'),
      lower(v_fn || '.' || v_ln || floor(random()*99)::text || '@gmail.com'),
      cities[v_city_idx], states[v_city_idx],
      langs[1 + floor(random() * array_length(langs,1))::int],
      v_src, 'ext-' || i::text, v_score, v_stage,
      v_budget - 1500000, v_budget,
      timelines[1 + floor(random() * array_length(timelines,1))::int],
      units[1 + floor(random() * array_length(units,1))::int],
      case when random() < 0.5 then 'end_use' else 'investment' end,
      v_agent, case when v_agent is null then null else v_created + interval '10 minutes' end,
      v_walk, case when v_walk then 30 + floor(random()*300)::int else 0 end,
      case when v_walk then '["Living room","Master bedroom","Kitchen"]'::jsonb else '[]'::jsonb end,
      v_broch,
      random() < 0.8, random() < 0.7,
      v_created, 'website_form',
      case when v_stage in ('contacted','qualified','viewing_booked') then 'Call back' else null end,
      case
        when v_stage in ('contacted','qualified') and random() < 0.5 then now() - (random() * interval '3 days')  -- overdue
        when v_stage in ('viewing_booked') then now() + (random() * interval '4 days')
        else null
      end,
      case when random() < 0.3 then '{hot}'::text[] when random() < 0.5 then '{nri}'::text[] else '{}'::text[] end,
      v_created, v_created
    ) returning id into v_lead;

    -- lead_created event
    insert into events(tenant_id, lead_id, event_type, event_data, created_at)
    values (v_tenant, v_lead, 'lead_created', jsonb_build_object('source', v_src), v_created);

    -- lead_scored event
    insert into events(tenant_id, lead_id, event_type, event_data, created_at)
    values (v_tenant, v_lead, 'lead_scored', jsonb_build_object('score', v_score), v_created + interval '2 seconds');

    -- first outbound message (for speed-to-lead) when the lead progressed past new
    if v_stage <> 'new' then
      v_msg_delay := 1 + floor(random()*180)::int; -- minutes
      insert into events(tenant_id, lead_id, agent_id, event_type, event_data, created_at)
      values (v_tenant, v_lead, v_agent, 'message_sent',
              jsonb_build_object('channel','whatsapp'), v_created + (v_msg_delay || ' minutes')::interval);

      insert into conversations(tenant_id, lead_id, agent_id, channel, direction, content, ai_generated, created_at)
      values (v_tenant, v_lead, v_agent, 'whatsapp', 'outbound',
              'Hi ' || v_fn || ', thanks for your interest in ' ||
              (select name from projects where id = v_proj) ||
              '. Would you like to schedule a site visit this week?', true,
              v_created + (v_msg_delay || ' minutes')::interval);
    end if;

    -- inbound reply for some
    if v_stage in ('qualified','viewing_booked','viewing_done','booking','closed_won') and random() < 0.8 then
      insert into conversations(tenant_id, lead_id, channel, direction, content, sentiment, created_at)
      values (v_tenant, v_lead, 'whatsapp', 'inbound',
              'Yes, I am interested. What are the 3BHK options and pricing?', 'interested',
              v_created + interval '2 hours');
      insert into events(tenant_id, lead_id, event_type, event_data, created_at)
      values (v_tenant, v_lead, 'stage_changed', jsonb_build_object('stage', v_stage), v_created + interval '1 day');
    end if;

    -- walkthrough event
    if v_walk then
      insert into events(tenant_id, lead_id, event_type, event_data, created_at)
      values (v_tenant, v_lead, 'walkthrough_opened', '{}'::jsonb, v_created + interval '30 minutes');
    end if;

    -- booking confirmed event for closed_won
    if v_stage = 'closed_won' then
      insert into events(tenant_id, lead_id, agent_id, event_type, event_data, created_at)
      values (v_tenant, v_lead, v_agent, 'booking_confirmed',
              jsonb_build_object('amount', v_budget), v_created + interval '5 days');
    end if;
  end loop;
end $$;

-- make "viewings booked this week" and MTD revenue land in the current period
update public.leads
  set updated_at = now() - (random() * interval '3 days')
  where tenant_id = (select id from public.tenants where slug = 'skyline-developers')
    and stage in ('viewing_booked', 'closed_won');

-- summary
select
  (select count(*) from leads where tenant_id = (select id from tenants where slug='skyline-developers')) as leads,
  (select count(*) from agents where tenant_id = (select id from tenants where slug='skyline-developers')) as agents,
  (select count(*) from projects where tenant_id = (select id from tenants where slug='skyline-developers')) as projects,
  (select count(*) from events where tenant_id = (select id from tenants where slug='skyline-developers')) as events,
  (select count(*) from conversations where tenant_id = (select id from tenants where slug='skyline-developers')) as conversations;
