-- Estado explícito para campañas cuya cotización fue rechazada por el cliente.
alter type public.estado_campania add value if not exists 'cotizacion_rechazada';
