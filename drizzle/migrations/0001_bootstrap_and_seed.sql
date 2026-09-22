-- First authenticated user claims the Super Admin employee account.
create or replace function public.claim_account(_full_name text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_emp uuid; v_claimed int; v_code text; v_role uuid; v_branch uuid;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;

  select id into v_emp from public.employees where user_id = auth.uid();
  if v_emp is not null then return v_emp; end if;

  select count(*) into v_claimed from public.employees where user_id is not null;
  if v_claimed > 0 then return null; end if;

  select id into v_branch from public.branches order by branch_code limit 1;
  v_code := public.next_sequence('employee','EMP',3);

  insert into public.employees (user_id, employee_code, full_name, email, branch_id, designation, discount_limit, status)
  values (auth.uid(), v_code,
          coalesce(_full_name, split_part((select email from auth.users where id = auth.uid()), '@', 1)),
          (select email from auth.users where id = auth.uid()),
          v_branch, 'System Administrator', 100, 'active')
  returning id into v_emp;

  select id into v_role from public.roles where code = 'super_admin';
  insert into public.employee_roles (employee_id, role_id) values (v_emp, v_role);

  insert into public.employee_branch_access (employee_id, branch_id, is_primary, access_level)
  select v_emp, b.id, b.id = v_branch, 'full' from public.branches b;

  return v_emp;
end $$;

grant execute on function public.claim_account(text) to authenticated;

-- Demo patients
insert into public.patients (patient_code, full_name, gender, age, mobile, city, state, branch_id, patient_type) values
('PAT-260900001','Amit Das','male',34,'9830011111','Kolkata','West Bengal','22222222-2222-2222-2222-222222222221','regular'),
('PAT-260900002','Sunita Roy','female',45,'9830022222','Kolkata','West Bengal','22222222-2222-2222-2222-222222222221','regular'),
('PAT-260900003','Rahul Sharma','male',28,'9830033333','Howrah','West Bengal','22222222-2222-2222-2222-222222222222','corporate');

select public.next_sequence('patient','PAT-2609',5);
