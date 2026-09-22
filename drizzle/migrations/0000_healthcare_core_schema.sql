-- ============ CORE ORG STRUCTURE ============
create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  legal_name text,
  logo_url text,
  address text, phone text, email text, website text,
  gst_number text, registration_number text,
  currency text not null default 'INR',
  timezone text not null default 'Asia/Kolkata',
  invoice_footer text, terms text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.branches (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete cascade,
  branch_code text not null unique,
  branch_name text not null,
  legal_name text,
  address text, city text, state text, pincode text, country text default 'India',
  phone text, alternate_phone text, email text,
  gst_number text, registration_number text,
  invoice_prefix text not null default 'INV',
  currency text not null default 'INR',
  timezone text not null default 'Asia/Kolkata',
  opening_time time, closing_time time,
  logo_url text,
  status text not null default 'active' check (status in ('active','inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.departments (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid references public.branches(id) on delete cascade,
  code text not null,
  name text not null,
  description text,
  status text not null default 'active',
  created_at timestamptz not null default now()
);

create table public.billing_counters (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches(id) on delete cascade,
  counter_code text not null,
  counter_name text not null,
  counter_type text not null default 'billing',
  invoice_prefix text,
  description text,
  status text not null default 'active' check (status in ('active','inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (branch_id, counter_code)
);

-- ============ ROLES & EMPLOYEES ============
create table public.roles (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text,
  is_system boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.permissions (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  module text not null,
  action text not null,
  description text
);

create table public.role_permissions (
  role_id uuid not null references public.roles(id) on delete cascade,
  permission_id uuid not null references public.permissions(id) on delete cascade,
  primary key (role_id, permission_id)
);

create table public.employees (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique,
  employee_code text not null unique,
  full_name text not null,
  phone text, email text,
  branch_id uuid references public.branches(id),
  department_id uuid references public.departments(id),
  designation text,
  joining_date date,
  discount_limit numeric(5,2) not null default 0,
  status text not null default 'active' check (status in ('active','suspended','inactive')),
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.employee_roles (
  employee_id uuid not null references public.employees(id) on delete cascade,
  role_id uuid not null references public.roles(id) on delete cascade,
  primary key (employee_id, role_id)
);

create table public.employee_branch_access (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees(id) on delete cascade,
  branch_id uuid not null references public.branches(id) on delete cascade,
  is_primary boolean not null default false,
  access_level text not null default 'standard',
  unique (employee_id, branch_id)
);

create table public.registered_devices (
  id uuid primary key default gen_random_uuid(),
  device_id text not null unique,
  branch_id uuid references public.branches(id),
  counter_id uuid references public.billing_counters(id),
  device_name text, device_type text, browser text,
  registered_by uuid references public.employees(id),
  registered_at timestamptz not null default now(),
  last_sync_at timestamptz,
  status text not null default 'active'
);

-- ============ HELPERS ============
create or replace function public.current_employee_id()
returns uuid language sql stable security definer set search_path = public as $$
  select id from public.employees where user_id = auth.uid() and status = 'active' limit 1
$$;

create or replace function public.has_perm(_code text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.employees e
    join public.employee_roles er on er.employee_id = e.id
    join public.role_permissions rp on rp.role_id = er.role_id
    join public.permissions p on p.id = rp.permission_id
    where e.user_id = auth.uid() and e.status = 'active'
      and (p.code = _code or p.code = '*')
  )
$$;

create or replace function public.has_branch(_branch uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select _branch is null or public.has_perm('*') or exists (
    select 1 from public.employees e
    join public.employee_branch_access a on a.employee_id = e.id
    where e.user_id = auth.uid() and e.status = 'active' and a.branch_id = _branch
  )
$$;

create or replace function public.is_employee()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.employees where user_id = auth.uid() and status='active')
$$;

-- ============ COUNTER SESSIONS ============
create table public.counter_sessions (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches(id),
  counter_id uuid not null references public.billing_counters(id),
  employee_id uuid not null references public.employees(id),
  opened_at timestamptz not null default now(),
  opening_cash numeric(14,2) not null default 0,
  opening_note text,
  closed_at timestamptz,
  closing_cash_entered numeric(14,2),
  system_expected_cash numeric(14,2),
  cash_difference numeric(14,2),
  cash_collection numeric(14,2) not null default 0,
  online_collection numeric(14,2) not null default 0,
  card_collection numeric(14,2) not null default 0,
  upi_collection numeric(14,2) not null default 0,
  bank_collection numeric(14,2) not null default 0,
  other_collection numeric(14,2) not null default 0,
  refund_amount numeric(14,2) not null default 0,
  expense_amount numeric(14,2) not null default 0,
  transfer_amount numeric(14,2) not null default 0,
  total_collection numeric(14,2) not null default 0,
  closing_note text,
  status text not null default 'open' check (status in ('open','closed','verified','discrepancy')),
  approved_by uuid references public.employees(id),
  approved_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.counter_sessions (branch_id, status);
create index on public.counter_sessions (counter_id, opened_at desc);

-- ============ PATIENTS ============
create table public.patients (
  id uuid primary key default gen_random_uuid(),
  patient_code text not null unique,
  full_name text not null,
  date_of_birth date,
  age int,
  gender text check (gender in ('male','female','other')),
  mobile text not null,
  alternate_mobile text,
  email text,
  address text, city text, state text, pincode text,
  blood_group text,
  emergency_contact_name text, emergency_contact text, emergency_relation text,
  referral_doctor_id uuid,
  patient_type text not null default 'regular' check (patient_type in ('regular','corporate','insurance','government','vip')),
  corporate_id uuid,
  notes text,
  branch_id uuid references public.branches(id),
  created_by uuid references public.employees(id),
  deleted_at timestamptz,
  record_version int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.patients (mobile);
create index on public.patients (full_name);

create table public.patient_documents (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  title text, file_path text not null, doc_type text,
  uploaded_by uuid references public.employees(id),
  created_at timestamptz not null default now()
);

-- ============ MASTERS ============
create table public.doctors (
  id uuid primary key default gen_random_uuid(),
  doctor_code text not null unique,
  full_name text not null,
  specialization text, phone text, email text,
  hospital text, address text,
  referral_type text default 'external',
  commission_percent numeric(5,2) default 0,
  status text not null default 'active',
  created_at timestamptz not null default now()
);

create table public.corporate_clients (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  company_name text not null,
  contact_person text, phone text, email text, gst_number text,
  billing_address text,
  credit_limit numeric(14,2) default 0,
  payment_terms text,
  discount_percent numeric(5,2) default 0,
  status text not null default 'active',
  created_at timestamptz not null default now()
);

create table public.service_categories (
  id uuid primary key default gen_random_uuid(),
  code text not null unique, name text not null, description text,
  status text not null default 'active'
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  service_code text not null unique,
  service_name text not null,
  category_id uuid references public.service_categories(id),
  department_id uuid references public.departments(id),
  mrp numeric(12,2) not null default 0,
  selling_price numeric(12,2) not null default 0,
  tax_rate numeric(5,2) not null default 0,
  sample_required boolean not null default false,
  sample_type text,
  turnaround_hours int default 24,
  report_required boolean not null default true,
  home_collection boolean not null default false,
  status text not null default 'active',
  created_at timestamptz not null default now()
);

create table public.branch_service_prices (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches(id) on delete cascade,
  service_id uuid not null references public.services(id) on delete cascade,
  mrp numeric(12,2) not null,
  selling_price numeric(12,2) not null,
  discount_limit numeric(5,2) default 0,
  status text not null default 'active',
  unique (branch_id, service_id)
);

create table public.packages (
  id uuid primary key default gen_random_uuid(),
  package_code text not null unique,
  package_name text not null,
  mrp numeric(12,2) not null default 0,
  package_price numeric(12,2) not null default 0,
  validity_days int,
  status text not null default 'active'
);

create table public.package_services (
  package_id uuid not null references public.packages(id) on delete cascade,
  service_id uuid not null references public.services(id) on delete cascade,
  primary key (package_id, service_id)
);

-- ============ BOOKINGS ============
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  booking_number text not null unique,
  local_uuid text unique,
  patient_id uuid not null references public.patients(id),
  branch_id uuid not null references public.branches(id),
  department_id uuid references public.departments(id),
  counter_id uuid references public.billing_counters(id),
  counter_session_id uuid references public.counter_sessions(id),
  booking_date date not null default current_date,
  appointment_date date,
  appointment_time time,
  booking_source text not null default 'walk_in',
  booking_type text not null default 'walk_in',
  doctor_id uuid references public.doctors(id),
  corporate_id uuid references public.corporate_clients(id),
  token_number text,
  checked_in_at timestamptz,
  status text not null default 'booked' check (status in ('booked','confirmed','checked_in','waiting','in_progress','completed','cancelled','no_show','rescheduled')),
  remarks text,
  total_amount numeric(14,2) not null default 0,
  created_by uuid references public.employees(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.bookings (branch_id, booking_date desc);
create index on public.bookings (patient_id);

create table public.booking_items (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  service_id uuid not null references public.services(id),
  quantity int not null default 1,
  unit_price numeric(12,2) not null default 0,
  discount numeric(12,2) not null default 0,
  tax numeric(12,2) not null default 0,
  net_amount numeric(12,2) not null default 0,
  status text not null default 'registered'
);

-- ============ BILLING ============
create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text not null unique,
  local_uuid text unique,
  booking_id uuid references public.bookings(id),
  patient_id uuid not null references public.patients(id),
  branch_id uuid not null references public.branches(id),
  counter_id uuid references public.billing_counters(id),
  counter_session_id uuid references public.counter_sessions(id),
  employee_id uuid references public.employees(id),
  invoice_date timestamptz not null default now(),
  gross_amount numeric(14,2) not null default 0,
  discount_amount numeric(14,2) not null default 0,
  taxable_amount numeric(14,2) not null default 0,
  cgst numeric(14,2) not null default 0,
  sgst numeric(14,2) not null default 0,
  igst numeric(14,2) not null default 0,
  total_tax numeric(14,2) not null default 0,
  net_amount numeric(14,2) not null default 0,
  paid_amount numeric(14,2) not null default 0,
  due_amount numeric(14,2) not null default 0,
  refunded_amount numeric(14,2) not null default 0,
  payment_status text not null default 'due' check (payment_status in ('paid','partial','due','refunded')),
  status text not null default 'active' check (status in ('active','cancelled','void','refunded')),
  print_count int not null default 0,
  remarks text,
  created_by uuid references public.employees(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.invoices (branch_id, invoice_date desc);
create index on public.invoices (patient_id);

create table public.invoice_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  service_id uuid references public.services(id),
  description text not null,
  quantity int not null default 1,
  mrp numeric(12,2) not null default 0,
  unit_price numeric(12,2) not null default 0,
  discount numeric(12,2) not null default 0,
  tax_rate numeric(5,2) not null default 0,
  tax_amount numeric(12,2) not null default 0,
  net_amount numeric(12,2) not null default 0
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  payment_number text not null unique,
  local_uuid text unique,
  invoice_id uuid references public.invoices(id),
  patient_id uuid not null references public.patients(id),
  branch_id uuid not null references public.branches(id),
  counter_id uuid references public.billing_counters(id),
  counter_session_id uuid references public.counter_sessions(id),
  employee_id uuid references public.employees(id),
  amount numeric(14,2) not null check (amount > 0),
  payment_mode text not null check (payment_mode in ('cash','upi','card_debit','card_credit','bank','cheque','wallet','insurance','corporate')),
  transaction_reference text,
  bank_reference text,
  received_at timestamptz not null default now(),
  status text not null default 'confirmed' check (status in ('confirmed','pending_verification','failed','cancelled')),
  remarks text,
  created_at timestamptz not null default now()
);
create index on public.payments (branch_id, received_at desc);
create index on public.payments (counter_session_id);

create table public.refunds (
  id uuid primary key default gen_random_uuid(),
  refund_number text not null unique,
  invoice_id uuid not null references public.invoices(id),
  payment_id uuid references public.payments(id),
  patient_id uuid references public.patients(id),
  branch_id uuid not null references public.branches(id),
  counter_id uuid references public.billing_counters(id),
  counter_session_id uuid references public.counter_sessions(id),
  refund_amount numeric(14,2) not null check (refund_amount > 0),
  refund_mode text not null default 'cash',
  reason text,
  requested_by uuid references public.employees(id),
  approved_by uuid references public.employees(id),
  processed_by uuid references public.employees(id),
  processed_at timestamptz,
  status text not null default 'pending' check (status in ('pending','approved','rejected','processed')),
  created_at timestamptz not null default now()
);

create table public.discount_approvals (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid references public.invoices(id),
  branch_id uuid references public.branches(id),
  requested_by uuid references public.employees(id),
  approved_by uuid references public.employees(id),
  requested_percent numeric(5,2),
  requested_amount numeric(14,2),
  reason text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  approval_time timestamptz,
  created_at timestamptz not null default now()
);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  expense_number text not null unique,
  branch_id uuid not null references public.branches(id),
  counter_id uuid references public.billing_counters(id),
  counter_session_id uuid references public.counter_sessions(id),
  category text not null,
  amount numeric(14,2) not null check (amount > 0),
  payment_mode text not null default 'cash',
  description text,
  expense_date date not null default current_date,
  employee_id uuid references public.employees(id),
  approved_by uuid references public.employees(id),
  created_at timestamptz not null default now()
);

create table public.cash_transfers (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches(id),
  counter_id uuid references public.billing_counters(id),
  counter_session_id uuid references public.counter_sessions(id),
  amount numeric(14,2) not null check (amount > 0),
  destination text not null default 'accounts',
  transferred_by uuid references public.employees(id),
  received_by uuid references public.employees(id),
  reference text,
  transferred_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- ============ DIAGNOSTICS ============
create table public.samples (
  id uuid primary key default gen_random_uuid(),
  sample_code text not null unique,
  booking_id uuid references public.bookings(id),
  booking_item_id uuid references public.booking_items(id),
  patient_id uuid references public.patients(id),
  branch_id uuid references public.branches(id),
  sample_type text,
  barcode text,
  collection_time timestamptz,
  collected_by uuid references public.employees(id),
  status text not null default 'pending' check (status in ('pending','collected','processing','completed','rejected')),
  remarks text,
  created_at timestamptz not null default now()
);

create table public.diagnostic_reports (
  id uuid primary key default gen_random_uuid(),
  report_number text not null unique,
  patient_id uuid not null references public.patients(id),
  booking_id uuid references public.bookings(id),
  service_id uuid references public.services(id),
  branch_id uuid not null references public.branches(id),
  file_path text,
  report_date timestamptz not null default now(),
  prepared_by uuid references public.employees(id),
  reviewed_by uuid references public.employees(id),
  approved_by uuid references public.employees(id),
  approved_at timestamptz,
  status text not null default 'registered' check (status in ('registered','sample_pending','sample_collected','processing','under_review','report_ready','report_approved','delivered')),
  version int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.diagnostic_reports (branch_id, status);

create table public.report_versions (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.diagnostic_reports(id) on delete cascade,
  version int not null,
  file_path text not null,
  uploaded_by uuid references public.employees(id),
  note text,
  created_at timestamptz not null default now()
);

create table public.report_delivery_logs (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.diagnostic_reports(id),
  patient_id uuid not null references public.patients(id),
  booking_id uuid references public.bookings(id),
  branch_id uuid not null references public.branches(id),
  counter_id uuid references public.billing_counters(id),
  delivered_by uuid references public.employees(id),
  delivery_method text not null check (delivery_method in ('physical','email','whatsapp','portal','courier','other')),
  received_by_type text not null check (received_by_type in ('patient','other')),
  receiver_name text,
  receiver_relation text,
  receiver_phone text,
  receiver_id_type text,
  receiver_id_number text,
  delivered_at timestamptz not null default now(),
  signature_path text,
  otp_verified boolean not null default false,
  remarks text,
  created_at timestamptz not null default now()
);
create index on public.report_delivery_logs (report_id);

-- ============ SYSTEM ============
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid references public.employees(id) on delete cascade,
  branch_id uuid references public.branches(id),
  title text not null,
  body text,
  type text not null default 'info',
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid references public.employees(id),
  user_id uuid,
  branch_id uuid references public.branches(id),
  counter_id uuid references public.billing_counters(id),
  action text not null,
  module text not null,
  record_type text,
  record_id uuid,
  old_values jsonb,
  new_values jsonb,
  ip_address text,
  device_id text,
  created_at timestamptz not null default now()
);
create index on public.audit_logs (created_at desc);

create table public.sync_logs (
  id uuid primary key default gen_random_uuid(),
  device_id text,
  employee_id uuid references public.employees(id),
  branch_id uuid references public.branches(id),
  entity text not null,
  local_uuid text,
  record_id uuid,
  status text not null default 'synced',
  error text,
  created_at timestamptz not null default now()
);

create table public.system_settings (
  key text primary key,
  value jsonb not null,
  scope text not null default 'global',
  branch_id uuid references public.branches(id),
  updated_at timestamptz not null default now()
);

-- ============ NUMBER SEQUENCES ============
create table public.number_sequences (
  id uuid primary key default gen_random_uuid(),
  scope_key text not null unique,
  prefix text not null,
  current_value bigint not null default 0,
  padding int not null default 6
);

create or replace function public.next_sequence(_scope text, _prefix text, _padding int default 6)
returns text language plpgsql security definer set search_path = public as $$
declare v bigint;
begin
  insert into public.number_sequences (scope_key, prefix, padding) values (_scope, _prefix, _padding)
  on conflict (scope_key) do nothing;
  update public.number_sequences set current_value = current_value + 1
  where scope_key = _scope returning current_value into v;
  return _prefix || lpad(v::text, _padding, '0');
end $$;

-- ============ GRANTS + RLS ============
do $$
declare t text;
begin
  foreach t in array array[
    'organizations','branches','departments','billing_counters','roles','permissions','role_permissions',
    'employees','employee_roles','employee_branch_access','registered_devices','counter_sessions','patients',
    'patient_documents','doctors','corporate_clients','service_categories','services','branch_service_prices',
    'packages','package_services','bookings','booking_items','invoices','invoice_items','payments','refunds',
    'discount_approvals','expenses','cash_transfers','samples','diagnostic_reports','report_versions',
    'report_delivery_logs','notifications','audit_logs','sync_logs','system_settings','number_sequences'
  ] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- Read policies: any active employee can read masters/config
do $$
declare t text;
begin
  foreach t in array array[
    'organizations','branches','departments','billing_counters','roles','permissions','role_permissions',
    'employees','employee_roles','employee_branch_access','registered_devices','doctors','corporate_clients',
    'service_categories','services','branch_service_prices','packages','package_services','system_settings','number_sequences'
  ] loop
    execute format('create policy "emp_read_%1$s" on public.%1$I for select to authenticated using (public.is_employee())', t);
  end loop;
end $$;

-- Branch-scoped read for operational tables
do $$
declare t text;
begin
  foreach t in array array[
    'counter_sessions','patients','bookings','invoices','payments','refunds','discount_approvals',
    'expenses','cash_transfers','samples','diagnostic_reports','report_delivery_logs','sync_logs'
  ] loop
    execute format('create policy "branch_read_%1$s" on public.%1$I for select to authenticated using (public.is_employee() and public.has_branch(branch_id))', t);
  end loop;
end $$;

create policy "emp_read_patient_documents" on public.patient_documents for select to authenticated using (public.is_employee());
create policy "emp_read_booking_items" on public.booking_items for select to authenticated using (public.is_employee());
create policy "emp_read_invoice_items" on public.invoice_items for select to authenticated using (public.is_employee());
create policy "emp_read_report_versions" on public.report_versions for select to authenticated using (public.is_employee());
create policy "own_notifications" on public.notifications for select to authenticated using (employee_id = public.current_employee_id());
create policy "update_own_notifications" on public.notifications for update to authenticated using (employee_id = public.current_employee_id());
create policy "audit_read" on public.audit_logs for select to authenticated using (public.has_perm('audit.view'));
create policy "audit_insert" on public.audit_logs for insert to authenticated with check (public.is_employee());

-- Write policies driven by permissions
create policy "settings_manage" on public.organizations for all to authenticated using (public.has_perm('settings.manage')) with check (public.has_perm('settings.manage'));
create policy "branches_manage" on public.branches for all to authenticated using (public.has_perm('settings.manage')) with check (public.has_perm('settings.manage'));
create policy "departments_manage" on public.departments for all to authenticated using (public.has_perm('settings.manage')) with check (public.has_perm('settings.manage'));
create policy "counters_manage" on public.billing_counters for all to authenticated using (public.has_perm('settings.manage')) with check (public.has_perm('settings.manage'));
create policy "roles_manage" on public.roles for all to authenticated using (public.has_perm('settings.manage')) with check (public.has_perm('settings.manage'));
create policy "perms_manage" on public.permissions for all to authenticated using (public.has_perm('settings.manage')) with check (public.has_perm('settings.manage'));
create policy "roleperm_manage" on public.role_permissions for all to authenticated using (public.has_perm('settings.manage')) with check (public.has_perm('settings.manage'));
create policy "employees_manage" on public.employees for all to authenticated using (public.has_perm('employee.manage')) with check (public.has_perm('employee.manage'));
create policy "emproles_manage" on public.employee_roles for all to authenticated using (public.has_perm('employee.manage')) with check (public.has_perm('employee.manage'));
create policy "empbranch_manage" on public.employee_branch_access for all to authenticated using (public.has_perm('employee.manage')) with check (public.has_perm('employee.manage'));
create policy "devices_manage" on public.registered_devices for all to authenticated using (public.is_employee()) with check (public.is_employee());
create policy "settings_kv_manage" on public.system_settings for all to authenticated using (public.has_perm('settings.manage')) with check (public.has_perm('settings.manage'));
create policy "seq_use" on public.number_sequences for all to authenticated using (public.is_employee()) with check (public.is_employee());

create policy "masters_manage_doctors" on public.doctors for all to authenticated using (public.has_perm('settings.manage')) with check (public.has_perm('settings.manage'));
create policy "masters_manage_corporates" on public.corporate_clients for all to authenticated using (public.has_perm('settings.manage')) with check (public.has_perm('settings.manage'));
create policy "masters_manage_cat" on public.service_categories for all to authenticated using (public.has_perm('settings.manage')) with check (public.has_perm('settings.manage'));
create policy "masters_manage_services" on public.services for all to authenticated using (public.has_perm('settings.manage')) with check (public.has_perm('settings.manage'));
create policy "masters_manage_bsp" on public.branch_service_prices for all to authenticated using (public.has_perm('settings.manage')) with check (public.has_perm('settings.manage'));
create policy "masters_manage_pkg" on public.packages for all to authenticated using (public.has_perm('settings.manage')) with check (public.has_perm('settings.manage'));
create policy "masters_manage_pkgsvc" on public.package_services for all to authenticated using (public.has_perm('settings.manage')) with check (public.has_perm('settings.manage'));

create policy "patients_create" on public.patients for insert to authenticated with check (public.has_perm('patient.create') and public.has_branch(branch_id));
create policy "patients_edit" on public.patients for update to authenticated using (public.has_perm('patient.edit') and public.has_branch(branch_id));
create policy "patientdocs_write" on public.patient_documents for all to authenticated using (public.has_perm('patient.edit')) with check (public.has_perm('patient.edit'));

create policy "bookings_create" on public.bookings for insert to authenticated with check (public.has_perm('booking.create') and public.has_branch(branch_id));
create policy "bookings_edit" on public.bookings for update to authenticated using (public.has_perm('booking.edit') and public.has_branch(branch_id));
create policy "bookingitems_write" on public.booking_items for all to authenticated using (public.has_perm('booking.create')) with check (public.has_perm('booking.create'));

create policy "invoices_create" on public.invoices for insert to authenticated with check (public.has_perm('billing.create') and public.has_branch(branch_id));
create policy "invoices_edit" on public.invoices for update to authenticated using (public.has_perm('billing.edit') and public.has_branch(branch_id));
create policy "invoiceitems_write" on public.invoice_items for all to authenticated using (public.has_perm('billing.create')) with check (public.has_perm('billing.create'));

create policy "payments_create" on public.payments for insert to authenticated with check (public.has_perm('payment.collect') and public.has_branch(branch_id));
create policy "refunds_write" on public.refunds for insert to authenticated with check (public.has_perm('payment.refund') and public.has_branch(branch_id));
create policy "refunds_update" on public.refunds for update to authenticated using (public.has_perm('payment.refund') and public.has_branch(branch_id));
create policy "discount_write" on public.discount_approvals for all to authenticated using (public.is_employee()) with check (public.is_employee());
create policy "expenses_write" on public.expenses for all to authenticated using (public.has_perm('expense.manage') and public.has_branch(branch_id)) with check (public.has_perm('expense.manage') and public.has_branch(branch_id));
create policy "transfers_write" on public.cash_transfers for all to authenticated using (public.has_perm('cash.transfer') and public.has_branch(branch_id)) with check (public.has_perm('cash.transfer') and public.has_branch(branch_id));

create policy "sessions_open" on public.counter_sessions for insert to authenticated with check (public.has_perm('counter.open') and public.has_branch(branch_id));
create policy "sessions_update" on public.counter_sessions for update to authenticated using ((public.has_perm('counter.close') or public.has_perm('counter.verify')) and public.has_branch(branch_id));

create policy "samples_write" on public.samples for all to authenticated using (public.has_perm('sample.manage')) with check (public.has_perm('sample.manage'));
create policy "reports_write" on public.diagnostic_reports for all to authenticated using (public.has_perm('report.upload') and public.has_branch(branch_id)) with check (public.has_perm('report.upload') and public.has_branch(branch_id));
create policy "reportversions_write" on public.report_versions for all to authenticated using (public.has_perm('report.upload')) with check (public.has_perm('report.upload'));
create policy "delivery_write" on public.report_delivery_logs for insert to authenticated with check (public.has_perm('report.deliver') and public.has_branch(branch_id));
create policy "sync_write" on public.sync_logs for all to authenticated using (public.is_employee()) with check (public.is_employee());
create policy "notif_insert" on public.notifications for insert to authenticated with check (public.is_employee());

-- ============ SEED: permissions & roles ============
insert into public.permissions (code, module, action) values
('*','all','all'),
('patient.view','patient','view'),('patient.create','patient','create'),('patient.edit','patient','edit'),
('booking.view','booking','view'),('booking.create','booking','create'),('booking.edit','booking','edit'),('booking.cancel','booking','cancel'),
('billing.create','billing','create'),('billing.edit','billing','edit'),('billing.cancel','billing','cancel'),
('payment.collect','payment','collect'),('payment.refund','payment','refund'),
('invoice.print','invoice','print'),
('report.upload','report','upload'),('report.deliver','report','deliver'),
('sample.manage','sample','manage'),
('counter.open','counter','open'),('counter.close','counter','close'),('counter.verify','counter','verify'),
('expense.manage','expense','manage'),('cash.transfer','cash','transfer'),
('analytics.view','analytics','view'),('audit.view','audit','view'),
('settings.manage','settings','manage'),('employee.manage','employee','manage');

insert into public.roles (code, name, is_system) values
('super_admin','Super Admin',true),('admin','Admin',true),('branch_admin','Branch Admin',true),
('branch_manager','Branch Manager',true),('accountant','Accountant',true),('receptionist','Receptionist',true),
('billing_executive','Billing Executive',true),('lab_technician','Lab Technician',true),
('pathologist','Pathologist',true),('report_delivery','Report Delivery Executive',true),('cashier','Cashier',true);

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id from public.roles r, public.permissions p where r.code in ('super_admin','admin') and p.code = '*';

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id from public.roles r, public.permissions p
where r.code = 'receptionist' and p.code in ('patient.view','patient.create','patient.edit','booking.view','booking.create','booking.edit','invoice.print');

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id from public.roles r, public.permissions p
where r.code in ('billing_executive','cashier') and p.code in ('patient.view','patient.create','booking.view','booking.create','billing.create','payment.collect','invoice.print','counter.open','counter.close','expense.manage');

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id from public.roles r, public.permissions p
where r.code = 'accountant' and p.code in ('analytics.view','counter.verify','payment.refund','expense.manage','cash.transfer','patient.view','booking.view','invoice.print');

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id from public.roles r, public.permissions p
where r.code in ('lab_technician','pathologist') and p.code in ('patient.view','booking.view','sample.manage','report.upload');

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id from public.roles r, public.permissions p
where r.code = 'report_delivery' and p.code in ('patient.view','booking.view','report.deliver');

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id from public.roles r, public.permissions p
where r.code in ('branch_admin','branch_manager') and p.code in ('patient.view','patient.create','patient.edit','booking.view','booking.create','booking.edit','booking.cancel','billing.create','billing.edit','payment.collect','payment.refund','invoice.print','report.upload','report.deliver','sample.manage','counter.open','counter.close','counter.verify','expense.manage','cash.transfer','analytics.view','audit.view','employee.manage');

-- ============ SEED: demo org data ============
insert into public.organizations (id, name, legal_name, address, phone, email, gst_number, currency)
values ('11111111-1111-1111-1111-111111111111','MediCore Diagnostics','MediCore Healthcare Pvt Ltd','7 Park Street, Kolkata','+91 33 4000 1200','care@medicore.in','19AABCM1234F1Z5','INR');

insert into public.branches (id, organization_id, branch_code, branch_name, address, city, state, pincode, phone, email, invoice_prefix, opening_time, closing_time) values
('22222222-2222-2222-2222-222222222221','11111111-1111-1111-1111-111111111111','KOL','Kolkata Main Branch','7 Park Street','Kolkata','West Bengal','700016','+91 33 4000 1200','kolkata@medicore.in','KOL','07:00','21:00'),
('22222222-2222-2222-2222-222222222222','11111111-1111-1111-1111-111111111111','HWH','Howrah Branch','22 GT Road','Howrah','West Bengal','711101','+91 33 4000 1300','howrah@medicore.in','HWH','07:30','20:00');

insert into public.departments (id, branch_id, code, name) values
('33333333-3333-3333-3333-333333333331','22222222-2222-2222-2222-222222222221','REC','Reception'),
('33333333-3333-3333-3333-333333333332','22222222-2222-2222-2222-222222222221','BIL','Billing'),
('33333333-3333-3333-3333-333333333333','22222222-2222-2222-2222-222222222221','PAT','Pathology'),
('33333333-3333-3333-3333-333333333334','22222222-2222-2222-2222-222222222222','REC','Reception'),
('33333333-3333-3333-3333-333333333335','22222222-2222-2222-2222-222222222222','RAD','Radiology');

insert into public.billing_counters (branch_id, counter_code, counter_name, counter_type, invoice_prefix) values
('22222222-2222-2222-2222-222222222221','C01','Counter 1 - Reception','reception','KOL-C01'),
('22222222-2222-2222-2222-222222222221','C02','Counter 2 - Billing','billing','KOL-C02'),
('22222222-2222-2222-2222-222222222221','C03','Counter 3 - Collection Desk','collection','KOL-C03'),
('22222222-2222-2222-2222-222222222222','C01','Counter 1 - Reception','reception','HWH-C01'),
('22222222-2222-2222-2222-222222222222','C02','Counter 2 - Billing','billing','HWH-C02');

insert into public.service_categories (id, code, name) values
('44444444-4444-4444-4444-444444444441','PATH','Pathology'),
('44444444-4444-4444-4444-444444444442','RAD','Radiology'),
('44444444-4444-4444-4444-444444444443','CARD','Cardiology');

insert into public.services (service_code, service_name, category_id, mrp, selling_price, tax_rate, sample_required, sample_type, turnaround_hours) values
('CBC','Complete Blood Count','44444444-4444-4444-4444-444444444441',500,450,0,true,'Blood',6),
('LIPID','Lipid Profile','44444444-4444-4444-4444-444444444441',900,800,0,true,'Blood',12),
('SUGAR','Blood Sugar (Fasting)','44444444-4444-4444-4444-444444444441',200,150,0,true,'Blood',4),
('LFT','Liver Function Test','44444444-4444-4444-4444-444444444441',1200,1000,0,true,'Blood',12),
('KFT','Kidney Function Test','44444444-4444-4444-4444-444444444441',1200,1000,0,true,'Blood',12),
('XRAY','X-Ray Chest PA','44444444-4444-4444-4444-444444444442',700,600,0,false,null,2),
('USG','Ultrasound Whole Abdomen','44444444-4444-4444-4444-444444444442',2200,1900,0,false,null,4),
('CT','CT Scan Brain','44444444-4444-4444-4444-444444444442',5500,4800,0,false,null,6),
('ECG','ECG','44444444-4444-4444-4444-444444444443',400,350,0,false,null,1);

insert into public.doctors (doctor_code, full_name, specialization, phone, hospital) values
('DOC001','Dr. S. Banerjee','General Physician','+91 98300 11111','City Clinic'),
('DOC002','Dr. R. Sen','Cardiologist','+91 98300 22222','Heart Care');

insert into public.system_settings (key, value) values
('invoice', '{"gst_enabled": false, "print_format": "A5", "duplicate_label": "DUPLICATE COPY"}'::jsonb),
('patient', '{"allow_duplicate_mobile": true}'::jsonb),
('offline', '{"enabled": true}'::jsonb);
