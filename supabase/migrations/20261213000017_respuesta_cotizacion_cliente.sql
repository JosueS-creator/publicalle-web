-- Respuesta formal del cliente a una cotización compartida.
-- La tabla no se expone directamente: toda lectura/escritura pasa por RPC SECURITY DEFINER.
create table public.cotizacion_respuestas (
  id uuid primary key default gen_random_uuid(),
  cotizacion_id uuid not null references public.cotizaciones(id) on delete restrict,
  version integer not null check (version >= 1),
  respuesta text not null check (respuesta in ('aprobada','rechazada')),
  comentario text,
  respondido_por uuid not null references auth.users(id) on delete restrict,
  respondido_en timestamptz not null default now(),
  constraint cotizacion_respuesta_unica unique (cotizacion_id)
);
alter table public.cotizacion_respuestas enable row level security;
revoke all on public.cotizacion_respuestas from anon, authenticated;

create or replace function public.mis_cotizaciones_cliente()
returns jsonb
language plpgsql stable security definer
set search_path = public, pg_temp
as $$
declare v_empresa uuid; v_result jsonb;
begin
  if auth.uid() is null then raise exception 'Autenticación requerida' using errcode = '42501'; end if;
  select empresa_id into v_empresa
    from public.perfiles
   where id = auth.uid() and rol = 'cliente' and activo = true;
  if v_empresa is null then raise exception 'Perfil de cliente no válido' using errcode = '42501'; end if;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', q.id,
      'campania_id', q.campania_id,
      'campania', c.nombre,
      'estado_campania', c.estado,
      'numero', q.numero,
      'version', q.version,
      'estado', q.estado,
      'fecha_emision', q.fecha_emision,
      'fecha_vencimiento', q.fecha_vencimiento,
      'moneda', q.moneda,
      'snapshot', q.snapshot,
      'respuesta', case when r.id is null then null else
        jsonb_build_object('respuesta',r.respuesta,'comentario',r.comentario,'respondido_en',r.respondido_en) end,
      'puede_responder', (
        q.estado = 'compartida'
        and q.enlace_revocado_en is null
        and (q.fecha_vencimiento is null or q.fecha_vencimiento >= public.hoy_hn())
        and q.version = (select max(q2.version) from public.cotizaciones q2 where q2.campania_id=q.campania_id)
        and r.id is null
        and c.estado in ('cotizacion_enviada','aprobada')
      )
    ) order by q.creado_en desc
  ), '[]'::jsonb)
  into v_result
  from public.cotizaciones q
  join public.campanias c on c.id=q.campania_id and c.empresa_id=v_empresa
  left join public.cotizacion_respuestas r on r.cotizacion_id=q.id
  where (q.estado in ('compartida','vencida') or r.id is not null)
    and q.snapshot is not null;
  return v_result;
end $$;

create or replace function public.responder_cotizacion_cliente(
  p_cotizacion uuid,
  p_respuesta text,
  p_comentario text default null
)
returns jsonb
language plpgsql security definer
set search_path = public, pg_temp
as $$
declare v_empresa uuid; q public.cotizaciones; c public.campanias; v_id uuid;
begin
  if auth.uid() is null then raise exception 'Autenticación requerida' using errcode = '42501'; end if;
  if p_respuesta is null or p_respuesta not in ('aprobada','rechazada') then raise exception 'Respuesta no válida'; end if;
  if length(coalesce(p_comentario,'')) > 1500 then raise exception 'El comentario supera 1500 caracteres'; end if;

  select empresa_id into v_empresa from public.perfiles
   where id=auth.uid() and rol='cliente' and activo=true;
  if v_empresa is null then raise exception 'Perfil de cliente no válido' using errcode = '42501'; end if;

  select cot.* into q
    from public.cotizaciones cot
    join public.campanias c0 on c0.id=cot.campania_id
   where cot.id=p_cotizacion and c0.empresa_id=v_empresa
   for update of cot;
  if not found then raise exception 'Cotización no encontrada' using errcode = 'P0002'; end if;
  select * into c from public.campanias where id=q.campania_id for update;

  if q.estado <> 'compartida' or q.enlace_revocado_en is not null then
    raise exception 'Esta cotización ya no está disponible para respuesta';
  end if;
  if q.fecha_vencimiento is not null and q.fecha_vencimiento < public.hoy_hn() then
    raise exception 'La vigencia de esta cotización terminó';
  end if;
  if q.version <> (select max(q2.version) from public.cotizaciones q2 where q2.campania_id=q.campania_id) then
    raise exception 'Existe una versión más reciente de esta cotización';
  end if;
  if c.estado not in ('cotizacion_enviada','aprobada') then
    raise exception 'El proyecto ya no está esperando respuesta';
  end if;

  insert into public.cotizacion_respuestas(cotizacion_id,version,respuesta,comentario,respondido_por)
  values(q.id,q.version,p_respuesta,nullif(btrim(p_comentario),''),auth.uid())
  returning id into v_id;

  if p_respuesta='aprobada' then
    update public.campanias set estado='aprobada' where id=c.id and estado in ('cotizacion_enviada','aprobada');
    if not found then raise exception 'No se pudo aprobar: el estado del proyecto cambió'; end if;
  end if;

  insert into public.cotizacion_eventos(cotizacion_id,evento,detalle,usuario)
  values(q.id,'respuesta_cliente',jsonb_build_object('respuesta',p_respuesta,'version',q.version,'comentario',nullif(btrim(p_comentario),'')),auth.uid());

  return jsonb_build_object('id',v_id,'respuesta',p_respuesta,'respondido_en',now());
end $$;

revoke execute on function public.mis_cotizaciones_cliente() from public, anon;
revoke execute on function public.responder_cotizacion_cliente(uuid,text,text) from public, anon;
grant execute on function public.mis_cotizaciones_cliente() to authenticated;
grant execute on function public.responder_cotizacion_cliente(uuid,text,text) to authenticated;


-- Al emitir una nueva versión, vuelve a abrir la etapa de aprobación, incluso si
-- la versión anterior ya había sido aprobada. No altera campañas canceladas.
create or replace function public.reabrir_aprobacion_cotizacion()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if old.estado='borrador' and new.estado='emitida' then
    update public.campanias
       set estado='cotizacion_enviada'
     where id=new.campania_id and estado in ('borrador','aprobada');
  end if;
  return null;
end $$;
create trigger cotizacion_emitida_reabre_aprobacion
after update of estado on public.cotizaciones
for each row execute function public.reabrir_aprobacion_cotizacion();
