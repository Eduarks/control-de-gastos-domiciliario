-- Cada cuenta solo puede ver y modificar sus propios datos (RLS).
create table public.configuracion (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  config jsonb not null,
  actualizado timestamptz not null default now()
);

create table public.pagos (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (id ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  anio integer not null,
  mes text not null,
  mes_index smallint not null check (mes_index between 0 and 11),
  comentarios text not null default '',
  fecha_registro timestamptz,
  detalles jsonb,
  primary key (user_id, id)
);

alter table public.configuracion enable row level security;
alter table public.pagos enable row level security;

create policy "solo el dueño" on public.configuracion for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "solo el dueño" on public.pagos for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on public.configuracion, public.pagos from anon;
grant select, insert, update, delete on public.configuracion, public.pagos to authenticated;

-- Restaurar un respaldo: todo o nada, en una sola transacción.
create function public.restaurar_respaldo(p_config jsonb, p_pagos jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Sesión requerida';
  end if;
  insert into public.configuracion (user_id, config) values (auth.uid(), p_config)
    on conflict (user_id) do update set config = excluded.config, actualizado = now();
  delete from public.pagos where user_id = auth.uid();
  insert into public.pagos (user_id, id, anio, mes, mes_index, comentarios, fecha_registro, detalles)
    select auth.uid(), x.id, x.anio, x.mes, x.mes_index, coalesce(x.comentarios, ''), x.fecha_registro, x.detalles
    from jsonb_to_recordset(p_pagos) as x(
      id text, anio integer, mes text, mes_index smallint, comentarios text, fecha_registro timestamptz, detalles jsonb
    );
end;
$$;

revoke execute on function public.restaurar_respaldo(jsonb, jsonb) from public, anon;
grant execute on function public.restaurar_respaldo(jsonb, jsonb) to authenticated;
