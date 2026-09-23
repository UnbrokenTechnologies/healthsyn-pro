-- Server-side business logic: totals are always recalculated in the database.

create or replace function public.log_audit(_action text, _module text, _record_type text, _record_id uuid, _new jsonb default null, _branch uuid default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into public.audit_logs (employee_id, user_id, branch_id, action, module, record_type, record_id, new_values)
  values (public.current_employee_id(), auth.uid(), _branch, _action, _module, _record_type, _record_id, _new);
end $$;

create or replace function public.open_counter_session(_counter uuid, _opening_cash numeric, _note text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_emp uuid; v_branch uuid; v_id uuid;
begin
  v_emp := public.current_employee_id();
  if v_emp is null then raise exception 'No active employee account'; end if;
  if not public.has_perm('counter.open') then raise exception 'Not permitted to open a counter'; end if;
  select branch_id into v_branch from public.billing_counters where id = _counter;
  if not public.has_branch(v_branch) then raise exception 'No access to this branch'; end if;
  if exists (select 1 from public.counter_sessions where counter_id = _counter and status = 'open') then
    raise exception 'This counter already has an open session';
  end if;

  insert into public.counter_sessions (branch_id, counter_id, employee_id, opening_cash, opening_note)
  values (v_branch, _counter, v_emp, coalesce(_opening_cash,0), _note)
  returning id into v_id;

  perform public.log_audit('counter.open','counter','counter_session', v_id, jsonb_build_object('opening_cash', _opening_cash), v_branch);
  return v_id;
end $$;

create or replace function public.counter_session_totals(_session uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'cash', coalesce((select sum(amount) from public.payments where counter_session_id=_session and payment_mode='cash' and status='confirmed'),0),
    'upi', coalesce((select sum(amount) from public.payments where counter_session_id=_session and payment_mode='upi' and status='confirmed'),0),
    'card', coalesce((select sum(amount) from public.payments where counter_session_id=_session and payment_mode in ('card_debit','card_credit') and status='confirmed'),0),
    'bank', coalesce((select sum(amount) from public.payments where counter_session_id=_session and payment_mode in ('bank','cheque') and status='confirmed'),0),
    'other', coalesce((select sum(amount) from public.payments where counter_session_id=_session and payment_mode in ('wallet','insurance','corporate') and status='confirmed'),0),
    'total', coalesce((select sum(amount) from public.payments where counter_session_id=_session and status='confirmed'),0),
    'refund_cash', coalesce((select sum(refund_amount) from public.refunds where counter_session_id=_session and status='processed' and refund_mode='cash'),0),
    'refund', coalesce((select sum(refund_amount) from public.refunds where counter_session_id=_session and status='processed'),0),
    'expense_cash', coalesce((select sum(amount) from public.expenses where counter_session_id=_session and payment_mode='cash'),0),
    'expense', coalesce((select sum(amount) from public.expenses where counter_session_id=_session),0),
    'transfer', coalesce((select sum(amount) from public.cash_transfers where counter_session_id=_session),0),
    'bills', coalesce((select count(*) from public.invoices where counter_session_id=_session and status='active'),0),
    'patients', coalesce((select count(distinct patient_id) from public.invoices where counter_session_id=_session),0)
  )
$$;

create or replace function public.close_counter_session(_session uuid, _physical_cash numeric, _note text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare t jsonb; s record; expected numeric; diff numeric;
begin
  if not public.has_perm('counter.close') then raise exception 'Not permitted to close a counter'; end if;
  select * into s from public.counter_sessions where id = _session;
  if s is null then raise exception 'Session not found'; end if;
  if s.status <> 'open' then raise exception 'Session is already closed'; end if;
  if s.employee_id <> public.current_employee_id() and not public.has_perm('counter.verify') then
    raise exception 'Only the session owner or a supervisor can close this counter';
  end if;

  t := public.counter_session_totals(_session);
  expected := s.opening_cash + (t->>'cash')::numeric - (t->>'refund_cash')::numeric
              - (t->>'expense_cash')::numeric - (t->>'transfer')::numeric;
  diff := coalesce(_physical_cash,0) - expected;

  if diff <> 0 and coalesce(btrim(_note),'') = '' then
    raise exception 'Closing remarks are required when the cash difference is not zero';
  end if;

  update public.counter_sessions set
    closed_at = now(),
    closing_cash_entered = coalesce(_physical_cash,0),
    system_expected_cash = expected,
    cash_difference = diff,
    cash_collection = (t->>'cash')::numeric,
    upi_collection = (t->>'upi')::numeric,
    card_collection = (t->>'card')::numeric,
    bank_collection = (t->>'bank')::numeric,
    other_collection = (t->>'other')::numeric,
    online_collection = (t->>'upi')::numeric + (t->>'card')::numeric,
    total_collection = (t->>'total')::numeric,
    refund_amount = (t->>'refund')::numeric,
    expense_amount = (t->>'expense')::numeric,
    transfer_amount = (t->>'transfer')::numeric,
    closing_note = _note,
    status = case when diff = 0 then 'closed' else 'discrepancy' end
  where id = _session;

  perform public.log_audit('counter.close','counter','counter_session',_session,
    jsonb_build_object('expected', expected, 'physical', _physical_cash, 'difference', diff), s.branch_id);

  return jsonb_build_object('expected', expected, 'physical', coalesce(_physical_cash,0), 'difference', diff);
end $$;

-- Create an invoice with items and optional payments, atomically.
create or replace function public.create_invoice(
  _branch uuid, _counter uuid, _session uuid, _patient uuid, _booking uuid,
  _items jsonb, _payments jsonb default '[]'::jsonb, _remarks text default null
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_emp uuid; v_inv uuid; v_number text; v_prefix text; it jsonb; pay jsonb;
  gross numeric := 0; disc numeric := 0; taxable numeric := 0; taxtotal numeric := 0; net numeric := 0;
  paid numeric := 0; gst_on boolean; qty int; price numeric; line_disc numeric; rate numeric; line_tax numeric; line_net numeric;
  v_service uuid; v_desc text; v_mrp numeric; v_mode text; v_amount numeric; v_status text;
begin
  v_emp := public.current_employee_id();
  if v_emp is null then raise exception 'No active employee account'; end if;
  if not public.has_perm('billing.create') then raise exception 'Not permitted to create bills'; end if;
  if not public.has_branch(_branch) then raise exception 'No access to this branch'; end if;
  if jsonb_array_length(_items) = 0 then raise exception 'Add at least one service'; end if;

  -- A cash payment requires an open counter session at this counter.
  if exists (select 1 from jsonb_array_elements(_payments) p where p->>'mode' = 'cash') then
    if _session is null or not exists (select 1 from public.counter_sessions where id=_session and status='open') then
      raise exception 'Your billing counter is currently closed. Open a counter session before accepting cash transactions.';
    end if;
  end if;

  select coalesce((value->>'gst_enabled')::boolean, false) into gst_on from public.system_settings where key='invoice';

  for it in select * from jsonb_array_elements(_items) loop
    v_service := nullif(it->>'service_id','')::uuid;
    qty := coalesce((it->>'quantity')::int, 1);
    price := coalesce((it->>'unit_price')::numeric, 0);
    v_mrp := coalesce((it->>'mrp')::numeric, price);
    line_disc := coalesce((it->>'discount')::numeric, 0);
    rate := case when gst_on then coalesce((select tax_rate from public.services where id = v_service), 0) else 0 end;
    v_desc := coalesce(it->>'description', (select service_name from public.services where id = v_service), 'Service');
    line_net := (price * qty) - line_disc;
    if line_net < 0 then raise exception 'Discount cannot exceed the line amount'; end if;
    line_tax := round(line_net * rate / 100, 2);

    gross := gross + (price * qty);
    disc := disc + line_disc;
    taxable := taxable + line_net;
    taxtotal := taxtotal + line_tax;

    insert into public.invoice_items (invoice_id, service_id, description, quantity, mrp, unit_price, discount, tax_rate, tax_amount, net_amount)
    values (null, v_service, v_desc, qty, v_mrp, price, line_disc, rate, line_tax, line_net + line_tax)
    returning id into v_inv; -- placeholder, replaced below
    delete from public.invoice_items where id = v_inv;
  end loop;

  net := taxable + taxtotal;

  select coalesce(c.invoice_prefix, b.invoice_prefix) into v_prefix
  from public.branches b left join public.billing_counters c on c.id = _counter where b.id = _branch;
  v_number := public.next_sequence('invoice:' || coalesce(_counter::text, _branch::text),
                                   coalesce(v_prefix,'INV') || '/' || to_char(now(),'YYYY') || '/', 6);

  insert into public.invoices (invoice_number, booking_id, patient_id, branch_id, counter_id, counter_session_id,
    employee_id, gross_amount, discount_amount, taxable_amount, cgst, sgst, total_tax, net_amount, due_amount,
    payment_status, remarks, created_by)
  values (v_number, _booking, _patient, _branch, _counter, _session, v_emp,
    gross, disc, taxable, round(taxtotal/2,2), round(taxtotal/2,2), taxtotal, net, net, 'due', _remarks, v_emp)
  returning id into v_inv;

  for it in select * from jsonb_array_elements(_items) loop
    v_service := nullif(it->>'service_id','')::uuid;
    qty := coalesce((it->>'quantity')::int, 1);
    price := coalesce((it->>'unit_price')::numeric, 0);
    v_mrp := coalesce((it->>'mrp')::numeric, price);
    line_disc := coalesce((it->>'discount')::numeric, 0);
    rate := case when gst_on then coalesce((select tax_rate from public.services where id = v_service), 0) else 0 end;
    v_desc := coalesce(it->>'description', (select service_name from public.services where id = v_service), 'Service');
    line_net := (price * qty) - line_disc;
    line_tax := round(line_net * rate / 100, 2);
    insert into public.invoice_items (invoice_id, service_id, description, quantity, mrp, unit_price, discount, tax_rate, tax_amount, net_amount)
    values (v_inv, v_service, v_desc, qty, v_mrp, price, line_disc, rate, line_tax, line_net + line_tax);

    if v_service is not null and (select report_required from public.services where id = v_service) then
      insert into public.diagnostic_reports (report_number, patient_id, booking_id, service_id, branch_id, status)
      values (public.next_sequence('report:'||_branch::text, 'RPT-', 6), _patient, _booking, v_service, _branch,
              case when (select sample_required from public.services where id=v_service) then 'sample_pending' else 'processing' end);
    end if;
  end loop;

  for pay in select * from jsonb_array_elements(_payments) loop
    v_amount := coalesce((pay->>'amount')::numeric, 0);
    v_mode := pay->>'mode';
    if v_amount > 0 then
      v_status := case when v_mode = 'cash' then 'confirmed' else coalesce(pay->>'status','confirmed') end;
      insert into public.payments (payment_number, invoice_id, patient_id, branch_id, counter_id, counter_session_id,
        employee_id, amount, payment_mode, transaction_reference, status)
      values (public.next_sequence('receipt:'||coalesce(_counter::text,_branch::text), 'RCP-', 6),
        v_inv, _patient, _branch, _counter, _session, v_emp, v_amount, v_mode, pay->>'reference', v_status);
      if v_status = 'confirmed' then paid := paid + v_amount; end if;
    end if;
  end loop;

  if paid > net then raise exception 'Payment cannot exceed the invoice amount'; end if;

  update public.invoices set paid_amount = paid, due_amount = net - paid,
    payment_status = case when paid >= net then 'paid' when paid > 0 then 'partial' else 'due' end
  where id = v_inv;

  if _booking is not null then
    update public.bookings set status = 'in_progress', total_amount = net where id = _booking;
  end if;

  perform public.log_audit('invoice.create','billing','invoice', v_inv, jsonb_build_object('net', net, 'paid', paid), _branch);
  return jsonb_build_object('invoice_id', v_inv, 'invoice_number', v_number, 'net', net, 'paid', paid, 'due', net - paid);
end $$;

create or replace function public.collect_payment(_invoice uuid, _amount numeric, _mode text, _session uuid default null, _reference text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare inv record; v_emp uuid; v_pay uuid; v_number text; v_status text;
begin
  v_emp := public.current_employee_id();
  if not public.has_perm('payment.collect') then raise exception 'Not permitted to collect payments'; end if;
  select * into inv from public.invoices where id = _invoice;
  if inv is null then raise exception 'Invoice not found'; end if;
  if inv.status <> 'active' then raise exception 'This invoice is not active'; end if;
  if _amount <= 0 then raise exception 'Amount must be greater than zero'; end if;
  if _amount > inv.due_amount then raise exception 'Amount exceeds the outstanding due of %', inv.due_amount; end if;
  if _mode = 'cash' and (_session is null or not exists (select 1 from public.counter_sessions where id=_session and status='open')) then
    raise exception 'Your billing counter is currently closed. Open a counter session before accepting cash transactions.';
  end if;

  v_status := case when _mode = 'cash' then 'confirmed' else 'confirmed' end;
  v_number := public.next_sequence('receipt:'||coalesce(inv.counter_id::text, inv.branch_id::text), 'RCP-', 6);
  insert into public.payments (payment_number, invoice_id, patient_id, branch_id, counter_id, counter_session_id,
    employee_id, amount, payment_mode, transaction_reference, status)
  values (v_number, _invoice, inv.patient_id, inv.branch_id, coalesce((select counter_id from public.counter_sessions where id=_session), inv.counter_id),
    _session, v_emp, _amount, _mode, _reference, v_status)
  returning id into v_pay;

  update public.invoices set paid_amount = paid_amount + _amount, due_amount = due_amount - _amount,
    payment_status = case when due_amount - _amount <= 0 then 'paid' else 'partial' end, updated_at = now()
  where id = _invoice;

  perform public.log_audit('payment.collect','payment','payment', v_pay, jsonb_build_object('amount',_amount,'mode',_mode), inv.branch_id);
  return jsonb_build_object('payment_id', v_pay, 'payment_number', v_number);
end $$;

create or replace function public.process_refund(_invoice uuid, _amount numeric, _mode text, _reason text, _session uuid default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare inv record; v_emp uuid; v_id uuid;
begin
  v_emp := public.current_employee_id();
  if not public.has_perm('payment.refund') then raise exception 'Not permitted to process refunds'; end if;
  select * into inv from public.invoices where id = _invoice;
  if inv is null then raise exception 'Invoice not found'; end if;
  if _amount <= 0 or _amount > inv.paid_amount - inv.refunded_amount then
    raise exception 'Refund cannot exceed the collected amount';
  end if;

  insert into public.refunds (refund_number, invoice_id, patient_id, branch_id, counter_id, counter_session_id,
    refund_amount, refund_mode, reason, requested_by, approved_by, processed_by, processed_at, status)
  values (public.next_sequence('refund:'||inv.branch_id::text,'REF-',6), _invoice, inv.patient_id, inv.branch_id,
    inv.counter_id, _session, _amount, _mode, _reason, v_emp, v_emp, v_emp, now(), 'processed')
  returning id into v_id;

  update public.invoices set refunded_amount = refunded_amount + _amount,
    payment_status = case when refunded_amount + _amount >= paid_amount then 'refunded' else payment_status end,
    updated_at = now()
  where id = _invoice;

  perform public.log_audit('payment.refund','payment','refund', v_id, jsonb_build_object('amount',_amount,'reason',_reason), inv.branch_id);
  return v_id;
end $$;

create or replace function public.deliver_report(
  _report uuid, _method text, _received_by_type text, _receiver_name text default null,
  _receiver_relation text default null, _receiver_phone text default null,
  _receiver_id_type text default null, _receiver_id_number text default null,
  _remarks text default null, _counter uuid default null
) returns uuid language plpgsql security definer set search_path = public as $$
declare r record; v_emp uuid; v_id uuid;
begin
  v_emp := public.current_employee_id();
  if not public.has_perm('report.deliver') then raise exception 'Not permitted to deliver reports'; end if;
  select * into r from public.diagnostic_reports where id = _report;
  if r is null then raise exception 'Report not found'; end if;
  if r.status not in ('report_ready','report_approved','delivered') then
    raise exception 'This report is not ready for delivery yet';
  end if;
  if _received_by_type = 'other' and coalesce(btrim(_receiver_name),'') = '' then
    raise exception 'Receiver name is required when someone else collects the report';
  end if;
  if _received_by_type = 'other' and coalesce(btrim(_receiver_phone),'') = '' then
    raise exception 'Receiver mobile number is required';
  end if;

  insert into public.report_delivery_logs (report_id, patient_id, booking_id, branch_id, counter_id, delivered_by,
    delivery_method, received_by_type, receiver_name, receiver_relation, receiver_phone, receiver_id_type,
    receiver_id_number, remarks)
  values (_report, r.patient_id, r.booking_id, r.branch_id, _counter, v_emp, _method, _received_by_type,
    _receiver_name, _receiver_relation, _receiver_phone, _receiver_id_type, _receiver_id_number, _remarks)
  returning id into v_id;

  update public.diagnostic_reports set status = 'delivered', updated_at = now() where id = _report;
  perform public.log_audit('report.deliver','report','report_delivery_log', v_id,
    jsonb_build_object('report', r.report_number, 'received_by', _received_by_type, 'receiver', _receiver_name), r.branch_id);
  return v_id;
end $$;

create or replace function public.register_patient(_data jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_emp uuid; v_id uuid; v_code text; v_branch uuid;
begin
  v_emp := public.current_employee_id();
  if not public.has_perm('patient.create') then raise exception 'Not permitted to register patients'; end if;
  v_branch := nullif(_data->>'branch_id','')::uuid;
  if not public.has_branch(v_branch) then raise exception 'No access to this branch'; end if;
  v_code := public.next_sequence('patient','PAT-'||to_char(now(),'YYMM'), 5);

  insert into public.patients (patient_code, full_name, gender, age, date_of_birth, mobile, alternate_mobile, email,
    address, city, state, pincode, blood_group, emergency_contact_name, emergency_contact, emergency_relation,
    patient_type, referral_doctor_id, notes, branch_id, created_by)
  values (v_code, _data->>'full_name', nullif(_data->>'gender',''), nullif(_data->>'age','')::int,
    nullif(_data->>'date_of_birth','')::date, _data->>'mobile', nullif(_data->>'alternate_mobile',''),
    nullif(_data->>'email',''), nullif(_data->>'address',''), nullif(_data->>'city',''), nullif(_data->>'state',''),
    nullif(_data->>'pincode',''), nullif(_data->>'blood_group',''), nullif(_data->>'emergency_contact_name',''),
    nullif(_data->>'emergency_contact',''), nullif(_data->>'emergency_relation',''),
    coalesce(nullif(_data->>'patient_type',''),'regular'), nullif(_data->>'referral_doctor_id','')::uuid,
    nullif(_data->>'notes',''), v_branch, v_emp)
  returning id into v_id;

  perform public.log_audit('patient.create','patient','patient', v_id, jsonb_build_object('code', v_code), v_branch);
  return jsonb_build_object('id', v_id, 'patient_code', v_code);
end $$;

create or replace function public.create_booking(_data jsonb, _items jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_emp uuid; v_id uuid; v_number text; v_branch uuid; it jsonb; total numeric := 0; price numeric; qty int; v_service uuid;
begin
  v_emp := public.current_employee_id();
  if not public.has_perm('booking.create') then raise exception 'Not permitted to create bookings'; end if;
  v_branch := nullif(_data->>'branch_id','')::uuid;
  if not public.has_branch(v_branch) then raise exception 'No access to this branch'; end if;

  v_number := public.next_sequence('booking:'||v_branch::text,
    'BKG-'||coalesce((select branch_code from public.branches where id=v_branch),'GEN')||'-'||to_char(now(),'YYMMDD')||'-', 4);

  insert into public.bookings (booking_number, patient_id, branch_id, department_id, counter_id, counter_session_id,
    appointment_date, appointment_time, booking_source, booking_type, doctor_id, remarks, status, created_by, token_number)
  values (v_number, (_data->>'patient_id')::uuid, v_branch, nullif(_data->>'department_id','')::uuid,
    nullif(_data->>'counter_id','')::uuid, nullif(_data->>'counter_session_id','')::uuid,
    nullif(_data->>'appointment_date','')::date, nullif(_data->>'appointment_time','')::time,
    coalesce(nullif(_data->>'booking_source',''),'counter'), coalesce(nullif(_data->>'booking_type',''),'walk_in'),
    nullif(_data->>'doctor_id','')::uuid, nullif(_data->>'remarks',''), 'booked', v_emp,
    'T-'||public.next_sequence('token:'||v_branch::text||':'||to_char(now(),'YYYYMMDD'), '', 3))
  returning id into v_id;

  for it in select * from jsonb_array_elements(_items) loop
    v_service := (it->>'service_id')::uuid;
    qty := coalesce((it->>'quantity')::int,1);
    price := coalesce((it->>'unit_price')::numeric, (select selling_price from public.services where id=v_service));
    total := total + price * qty;
    insert into public.booking_items (booking_id, service_id, quantity, unit_price, net_amount)
    values (v_id, v_service, qty, price, price*qty);
  end loop;

  update public.bookings set total_amount = total where id = v_id;
  perform public.log_audit('booking.create','booking','booking', v_id, jsonb_build_object('number', v_number), v_branch);
  return jsonb_build_object('id', v_id, 'booking_number', v_number);
end $$;

grant execute on function public.open_counter_session(uuid, numeric, text) to authenticated;
grant execute on function public.close_counter_session(uuid, numeric, text) to authenticated;
grant execute on function public.counter_session_totals(uuid) to authenticated;
grant execute on function public.create_invoice(uuid, uuid, uuid, uuid, uuid, jsonb, jsonb, text) to authenticated;
grant execute on function public.collect_payment(uuid, numeric, text, uuid, text) to authenticated;
grant execute on function public.process_refund(uuid, numeric, text, text, uuid) to authenticated;
grant execute on function public.deliver_report(uuid, text, text, text, text, text, text, text, text, uuid) to authenticated;
grant execute on function public.register_patient(jsonb) to authenticated;
grant execute on function public.create_booking(jsonb, jsonb) to authenticated;
grant execute on function public.log_audit(text, text, text, uuid, jsonb, uuid) to authenticated;
