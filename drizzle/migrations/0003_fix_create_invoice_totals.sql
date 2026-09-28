-- Recreate create_invoice without the invalid placeholder insert pass.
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

  if exists (select 1 from jsonb_array_elements(_payments) p where p->>'mode' = 'cash') then
    if _session is null or not exists (select 1 from public.counter_sessions where id=_session and status='open') then
      raise exception 'Your billing counter is currently closed. Open a counter session before accepting cash transactions.';
    end if;
  end if;

  select coalesce((value->>'gst_enabled')::boolean, false) into gst_on from public.system_settings where key='invoice';
  gst_on := coalesce(gst_on, false);

  -- Pass 1: totals only, no writes.
  for it in select * from jsonb_array_elements(_items) loop
    v_service := nullif(it->>'service_id','')::uuid;
    qty := coalesce((it->>'quantity')::int, 1);
    price := coalesce((it->>'unit_price')::numeric, 0);
    line_disc := coalesce((it->>'discount')::numeric, 0);
    rate := case when gst_on then coalesce((select tax_rate from public.services where id = v_service), 0) else 0 end;
    line_net := (price * qty) - line_disc;
    if line_net < 0 then raise exception 'Discount cannot exceed the line amount'; end if;
    line_tax := round(line_net * rate / 100, 2);
    gross := gross + (price * qty);
    disc := disc + line_disc;
    taxable := taxable + line_net;
    taxtotal := taxtotal + line_tax;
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

  -- Pass 2: write the line items, diagnostic reports and samples.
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

    if v_service is not null and (select sample_required from public.services where id = v_service) then
      insert into public.samples (sample_code, booking_id, patient_id, branch_id, sample_type, status)
      values (public.next_sequence('sample:'||_branch::text, 'SMP-', 6), _booking, _patient, _branch,
              (select sample_type from public.services where id = v_service), 'pending');
    end if;
  end loop;

  for pay in select * from jsonb_array_elements(_payments) loop
    v_amount := coalesce((pay->>'amount')::numeric, 0);
    v_mode := pay->>'mode';
    if v_amount > 0 then
      if v_mode is null or v_mode not in ('cash','card','upi','online','bank','cheque','wallet') then
        raise exception 'Unsupported payment mode: %', coalesce(v_mode,'(none)');
      end if;
      v_status := 'confirmed';
      insert into public.payments (payment_number, invoice_id, patient_id, branch_id, counter_id, counter_session_id,
        employee_id, amount, payment_mode, transaction_reference, status)
      values (public.next_sequence('receipt:'||coalesce(_counter::text,_branch::text), 'RCP-', 6),
        v_inv, _patient, _branch, _counter, _session, v_emp, v_amount, v_mode, pay->>'reference', v_status);
      paid := paid + v_amount;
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

grant execute on function public.create_invoice(uuid,uuid,uuid,uuid,uuid,jsonb,jsonb,text) to authenticated;