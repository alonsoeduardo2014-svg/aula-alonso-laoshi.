-- =====================================================================
--  AULA ALONSO LAOSHI — base de datos
--  Cómo usarlo: en Supabase abre "SQL Editor" → "New query",
--  pega TODO este texto y aprieta "Run". Solo se hace una vez.
-- =====================================================================

-- ---------- tablas ----------
create table if not exists public.alumnos (
  id            uuid primary key default gen_random_uuid(),
  escuela       text not null,                 -- 'Universidad 1', 'Instituto Alonso Laoshi'...
  grupo         text not null default '',      -- '701', 'Niños HSK1 3.0'...
  nombre        text not null,                 -- completo (universidad) o 'Sofía R.'
  nombre_corto  text not null,                 -- el que sale en la tabla de lugares
  cuenta        text unique,                   -- número de cuenta (solo universidad)
  nivel         text not null,                 -- 'HSK1 3.0', 'HSK2 3.0', 'El Chino de Hoy 1'...
  activo        boolean not null default true, -- false = acceso cerrado
  user_id       uuid unique references auth.users(id) on delete set null,
  ultimo_ingreso timestamptz,
  creado        timestamptz not null default now()
);

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table if not exists public.resultados (
  id            bigint generated always as identity primary key,
  alumno_id     uuid not null references public.alumnos(id) on delete cascade,
  app           text not null,                 -- 'hsk1-3.0'
  actividad     text not null,                 -- 'L5 · memorama'
  estrellas     int,
  max_estrellas int,
  segundos      numeric,
  errores       int not null default 0,
  completo      boolean not null default false,
  creado        timestamptz not null default now()
);
create index if not exists resultados_alumno on public.resultados(alumno_id);
create index if not exists resultados_act on public.resultados(app, actividad);

create table if not exists public.tareas (
  id            bigint generated always as identity primary key,
  escuela       text not null,
  grupo         text not null default '',
  nivel         text not null,
  titulo        text not null,
  app           text not null,
  actividades   text[] not null default '{}',  -- vacío = todas las de esa app/lección
  prefijo       text not null default '',      -- ej. 'L5 ·' = todas las de la lección 5
  fecha_limite  timestamptz not null,
  creado        timestamptz not null default now()
);

create table if not exists public.avance (
  alumno_id   uuid not null references public.alumnos(id) on delete cascade,
  app         text not null,
  datos       jsonb not null default '{}',
  actualizado timestamptz not null default now(),
  primary key (alumno_id, app)
);

-- ---------- ayudantes ----------
create or replace function public.es_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admins where user_id = auth.uid());
$$;

create or replace function public.mi_alumno_id() returns uuid
language sql stable security definer set search_path = public as $$
  select id from alumnos where user_id = auth.uid() and activo;
$$;

-- correo interno de cada alumno (no es un correo real, nadie recibe nada)
create or replace function public.correo_alumno(p uuid) returns text
language sql immutable as $$ select p::text || '@alumnos.aula-alonsolaoshi.mx' $$;

-- ---------- entrada de alumnos ----------
-- escuelas y si entran con número de cuenta
create or replace function public.escuelas() returns table(escuela text, usa_cuenta boolean)
language sql stable security definer set search_path = public as $$
  select escuela, bool_or(cuenta is not null) from alumnos where activo group by escuela order by escuela;
$$;

-- lista de nombres (solo escuelas SIN número de cuenta: niños y particulares)
create or replace function public.lista_nombres(p_escuela text)
returns table(id uuid, nombre text, grupo text, tiene_contrasena boolean)
language sql stable security definer set search_path = public as $$
  select id, nombre_corto, grupo, user_id is not null
  from alumnos where escuela = p_escuela and activo and cuenta is null
  order by grupo, nombre_corto;
$$;

-- buscar por número de cuenta (universidad)
create or replace function public.buscar_cuenta(p_cuenta text)
returns table(id uuid, tiene_contrasena boolean)
language sql stable security definer set search_path = public as $$
  select id, user_id is not null from alumnos where cuenta = trim(p_cuenta) and activo;
$$;

-- la primera vez: une la cuenta recién creada con su alumno
create or replace function public.reclamar(p_alumno uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_correo text;
begin
  select email into v_correo from auth.users where id = auth.uid();
  if v_correo is null or v_correo <> correo_alumno(p_alumno) then return false; end if;
  update alumnos set user_id = auth.uid(), ultimo_ingreso = now()
   where id = p_alumno and user_id is null and activo;
  return found;
end $$;

-- datos del alumno que entró (o nada si su acceso está cerrado)
create or replace function public.yo()
returns table(id uuid, escuela text, grupo text, nombre text, nombre_corto text, nivel text)
language plpgsql security definer set search_path = public as $$
begin
  update alumnos set ultimo_ingreso = now() where user_id = auth.uid() and activo;
  return query select a.id, a.escuela, a.grupo, a.nombre, a.nombre_corto, a.nivel
    from alumnos a where a.user_id = auth.uid() and a.activo;
end $$;

-- ---------- resultados y tabla de lugares ----------
create or replace function public.guardar_resultado(
  p_app text, p_actividad text, p_estrellas int, p_max int, p_segundos numeric, p_errores int, p_completo boolean)
returns void language plpgsql security definer set search_path = public as $$
declare v uuid := mi_alumno_id();
begin
  if v is null then raise exception 'sin acceso'; end if;
  insert into resultados(alumno_id, app, actividad, estrellas, max_estrellas, segundos, errores, completo)
  values (v, left(p_app, 60), left(p_actividad, 120), p_estrellas, p_max, p_segundos, coalesce(p_errores, 0),
          coalesce(p_completo, false));
end $$;

-- los 10 más rápidos SIN errores de mi grupo (misma escuela, grupo y nivel)
create or replace function public.top10(p_app text, p_actividad text)
returns table(lugar int, nombre text, segundos numeric, soy_yo boolean)
language sql stable security definer set search_path = public as $$
  with yo as (select * from alumnos where user_id = auth.uid() and activo),
  mejores as (
    select a.id, a.nombre_corto, min(r.segundos) as seg
      from resultados r join alumnos a on a.id = r.alumno_id, yo
     where r.app = p_app and r.actividad = p_actividad and r.completo and r.errores = 0
       and r.segundos is not null and a.activo
       and a.escuela = yo.escuela and a.grupo = yo.grupo and a.nivel = yo.nivel
     group by a.id, a.nombre_corto)
  select (row_number() over (order by m.seg))::int, m.nombre_corto, m.seg,
         m.id = (select id from yo)
    from mejores m order by m.seg limit 10;
$$;

-- ---------- avance (para seguir donde se quedó en cualquier aparato) ----------
create or replace function public.guardar_avance(p_app text, p_datos jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare v uuid := mi_alumno_id();
begin
  if v is null then raise exception 'sin acceso'; end if;
  insert into avance(alumno_id, app, datos, actualizado) values (v, p_app, p_datos, now())
  on conflict (alumno_id, app) do update set datos = excluded.datos, actualizado = now();
end $$;

create or replace function public.leer_avance(p_app text) returns jsonb
language sql stable security definer set search_path = public as $$
  select datos from avance where alumno_id = mi_alumno_id() and app = p_app;
$$;

-- tareas de mi grupo
create or replace function public.mis_tareas()
returns table(id bigint, titulo text, app text, actividades text[], prefijo text, fecha_limite timestamptz,
              hechas int, total int)
language sql stable security definer set search_path = public as $$
  with yo as (select * from alumnos where user_id = auth.uid() and activo)
  select t.id, t.titulo, t.app, t.actividades, t.prefijo, t.fecha_limite,
         (select count(distinct r.actividad)::int from resultados r
           where r.alumno_id = yo.id and r.app = t.app and r.completo and r.creado <= t.fecha_limite
             and (cardinality(t.actividades) = 0 or r.actividad = any(t.actividades))
             and (t.prefijo = '' or r.actividad like t.prefijo || '%')),
         cardinality(t.actividades)
    from tareas t, yo
   where t.escuela = yo.escuela and t.grupo = yo.grupo and t.nivel = yo.nivel
     and t.fecha_limite > now() - interval '7 days'
   order by t.fecha_limite;
$$;

-- ---------- maestro ----------
-- la primera persona que lo use queda como maestro (solo funciona si todavía no hay ninguno)
create or replace function public.hacerme_maestro() returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return false; end if;
  if exists (select 1 from admins) then return es_admin(); end if;
  if exists (select 1 from alumnos where user_id = auth.uid()) then return false; end if;
  insert into admins(user_id) values (auth.uid());
  return true;
end $$;

-- borrar la contraseña de un alumno (para que invente una nueva)
create or replace function public.borrar_contrasena(p_alumno uuid) returns void
language plpgsql security definer set search_path = public, auth as $$
declare v_user uuid;
begin
  if not es_admin() then raise exception 'solo el maestro'; end if;
  select user_id into v_user from public.alumnos where id = p_alumno;
  update public.alumnos set user_id = null where id = p_alumno;
  if v_user is not null then delete from auth.users where id = v_user; end if;
end $$;

-- borrar alumnos para siempre (con su cuenta)
create or replace function public.borrar_alumnos(p_ids uuid[]) returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if not es_admin() then raise exception 'solo el maestro'; end if;
  delete from auth.users where id in (select user_id from public.alumnos where id = any(p_ids) and user_id is not null);
  delete from public.alumnos where id = any(p_ids);
end $$;

-- ---------- reglas de acceso (nadie ve lo que no le toca) ----------
alter table public.alumnos    enable row level security;
alter table public.admins     enable row level security;
alter table public.resultados enable row level security;
alter table public.tareas     enable row level security;
alter table public.avance     enable row level security;

drop policy if exists alumnos_ver on public.alumnos;
create policy alumnos_ver on public.alumnos for select using (user_id = auth.uid() or es_admin());
drop policy if exists alumnos_maestro on public.alumnos;
create policy alumnos_maestro on public.alumnos for all using (es_admin()) with check (es_admin());

drop policy if exists admins_ver on public.admins;
create policy admins_ver on public.admins for select using (user_id = auth.uid());

drop policy if exists resultados_ver on public.resultados;
create policy resultados_ver on public.resultados for select using (alumno_id = mi_alumno_id() or es_admin());
drop policy if exists resultados_maestro on public.resultados;
create policy resultados_maestro on public.resultados for delete using (es_admin());

drop policy if exists tareas_ver on public.tareas;
create policy tareas_ver on public.tareas for select using (es_admin());
drop policy if exists tareas_maestro on public.tareas;
create policy tareas_maestro on public.tareas for all using (es_admin()) with check (es_admin());

drop policy if exists avance_ver on public.avance;
create policy avance_ver on public.avance for select using (alumno_id = mi_alumno_id() or es_admin());

-- quién puede llamar qué
revoke all on function public.borrar_contrasena(uuid) from public, anon;
revoke all on function public.borrar_alumnos(uuid[]) from public, anon;
grant execute on function public.borrar_contrasena(uuid) to authenticated;
grant execute on function public.borrar_alumnos(uuid[]) to authenticated;

-- ---------- permisos para que la página pueda usar las tablas (las reglas de arriba siguen protegiendo) ----------
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.alumnos, public.tareas, public.resultados, public.avance to authenticated;
grant select on public.admins to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on function public.escuelas(), public.lista_nombres(text), public.buscar_cuenta(text),
  public.es_admin() to anon, authenticated;
grant execute on function public.reclamar(uuid), public.yo(), public.guardar_resultado(text, text, int, int, numeric, int, boolean),
  public.top10(text, text), public.guardar_avance(text, jsonb), public.leer_avance(text), public.mis_tareas(),
  public.hacerme_maestro(), public.mi_alumno_id(), public.correo_alumno(uuid) to authenticated;
