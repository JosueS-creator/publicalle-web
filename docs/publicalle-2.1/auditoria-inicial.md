# Publicalle 2.1 — auditoría inicial
Fecha: 2026-12-13
Rama: `feature/publicalle-2.1`
Base: `main` en `b1d26d6100e9453b7b9a491283e24c32077c00a3`

## Alcance y seguridad del trabajo
- Esta rama se encuentra idéntica a `main` (0 commits adelante, 0 atrás).
- No se modificó producción, datos, esquema, Storage, Auth, ni deployments.
- Este documento registra el punto de partida; no es autorización para aplicar cambios de base de datos.

## Arquitectura actual confirmada
- Frontend: React 19, Vite 8, TypeScript 5.9, Tailwind 4, React Router 8, Supabase JS 2.117.2.
- La aplicación ya contiene portal administrativo, portal cliente, operación de campañas, agenda, evidencias y módulo comercial de cotizaciones.
- El módulo de cotizaciones incluye conceptos, cantidades, unidades, descuentos, impuesto, totales, revisiones/versiones, emisión, enlace público con token, revocación, snapshot del documento e historial de eventos.
- La tabla `cotizacion_costos` existe para costos internos. Actualmente contiene 0 filas.
- La web pública tiene rutas de servicios para publicidad en Honduras, publicidad móvil, pantallas LED, perifoneo y activaciones BTL.
- El formulario público guarda solicitudes en Supabase cuando el backend está configurado y conserva WhatsApp como canal alternativo.
- `convertir_solicitud` crea la empresa (si hace falta), la campaña, sus servicios y marca la solicitud como convertida.

## Supabase — estado verificado
Proyecto `publicalle`, ref `jjcixudstssfagvobrmy`, PostgreSQL 17.12.
- 20 tablas en `public`; las 20 tienen RLS activado.
- 16 migraciones registradas en la base.
- Conteos actuales: empresas 13; perfiles 9; solicitudes 4; campañas 56; cotizaciones 71; conceptos 84; costos internos 0; ejecuciones 16; evidencias 68.
- El modelo de operación usa el enum `linea_servicio` con valores `move`, `events`, `place`. No se deben introducir Experience/Play como nuevos valores de ese enum sin un diseño de compatibilidad y migración.
- Las políticas inspeccionadas separan staff, clientes, operadores y solicitudes públicas. Las filas de campañas y evidencias visibles al cliente están limitadas por empresa y validación.

## Hallazgos que requieren trabajo
### Prioridad alta — seguridad y consistencia
1. La función Edge `admin-usuarios` incluye la acción `eliminar_empresa`, que borra campañas, usuarios y empresa en varias operaciones secuenciales; la limpieza de Storage ignora el error devuelto. No utilizar esa acción. Diseñar archivado/desactivación reversible y, si la eliminación sigue siendo necesaria, una estrategia transaccional con comprobación de Storage y recuperación.
2. Supabase Security Advisor señala 7 funciones `SECURITY DEFINER` ejecutables por `anon`. La revisión de definiciones indica que la disponibilidad pública de agenda y la cotización pública por token pueden ser intencionales; dos hallazgos corresponden a funciones trigger (`cotizaciones_historial`, `solicitud_aparta_cupo`) que no son RPC normales. Hay que documentar y probar los contratos de cada endpoint antes de cambiar permisos.
3. La protección de contraseñas filtradas está desactivada. Evaluar activación en Auth y validar el flujo de registro/cambio de contraseña.
4. La tabla `contadores_cotizacion` tiene RLS habilitado y no tiene políticas. Confirmar que su acceso exclusivo por funciones/triggers privilegiados es intencional; no abrirla al cliente.
5. Performance Advisor reporta claves foráneas sin índices de cobertura, llamadas Auth repetidas en 9 políticas RLS y políticas permisivas duplicadas. También marca 9 índices sin uso. No borrar índices ni reescribir políticas sin revisar cargas y pruebas; priorizar índices de FK de tablas comerciales/agenda y medir.

### Prioridad media — plataforma comercial
6. El proceso aún debe consolidarse como flujo trazable: Solicitud → Cliente → Proyecto/Campaña → Cotización → Aprobación → Agenda → Ejecución → Reporte.
7. El portal cliente necesita una revisión de navegación y permisos para ofrecer cotizaciones, aprobación, historial y reportes en un solo lugar. La auditoría de código confirma que la cotización se monta dentro del detalle de campaña del lado admin; falta terminar la comprobación E2E del lado cliente.
8. Las líneas comerciales deben separarse del catálogo operativo. Publicalle Experience y Publicalle Play deben ser categorías comerciales que pueden agrupar varios servicios/formatos, no valores nuevos del enum operativo actual.
9. Experience y Play deberán figurar en la web pública, el portal, el catálogo de servicios, las cotizaciones, campañas, agenda y reportes.
10. Play se diseña como biblioteca reutilizable y personalizable de juegos breves, con activaciones diarias; marca/nombre del anunciante permanentemente visible, especialmente en LED P5. Catálogo inicial acordado: Encuéntralo, Atrapa la Oferta y Memoria Flash; QR móvil, pantalla y animador sincronizados.

## Discrepancia de migraciones
- Supabase reporta 16 versiones aplicadas.
- El inventario previo del repositorio reportó 12 archivos de migración; por tanto hay cuatro migraciones que deben reconciliarse.
- Se recuperó el contenido de las migraciones base `20260928000001_plataforma_base.sql` y `20260929000003_admin_portal.sql`.
- Los nombres registrados en Supabase incluyen `recorrido_hora_servidor`, `agenda_hoy_hn_search_path`, `cotizaciones_fk_cascade_y_mensaje` y `cotizacion_costos_internos`; todavía no se ha recuperado la definición exacta de esos cuatro archivos desde Git.
- No crear SQL aproximado ni aplicar migraciones para “igualar” historiales. Recuperar contenido desde commits/PRs, respaldo de repositorio o definiciones exactas de base de datos; después reconstruir la historia en Git y verificarla en un entorno aislado.

## Verificaciones aún pendientes
- Ejecutar `npm run build` y typecheck en entorno de código.
- E2E autenticado de admin y cliente, incluyendo cotización, aprobación, enlace público, agenda y reporte.
- Revisar configuración de variables Vercel sin revelar secretos y comprobar que Preview apunta al proyecto correcto.
- Inspeccionar el contenido completo de políticas, funciones SECURITY DEFINER, bucket `evidencias` y permisos Data API antes de proponer cambios.
- Confirmar los archivos exactos de migración que faltan y reconciliar el historial.
- No se ha creado PR ni se ha desplegado esta rama.

## Secuencia de ejecución propuesta para Etapa 1
1. Reconciliar migraciones y generar un baseline verificable.
2. Documentar roles, permisos y flujo de estados del CRM.
3. Corregir los riesgos de eliminación y validar los endpoints privilegiados en pruebas.
4. Definir entidades/catálogos comerciales desacoplados de la operación.
5. Entregar un backlog técnico priorizado con pruebas de aceptación para el flujo Solicitud → Reporte.


## Trabajo ejecutado en Publicalle 2.1
- Se retiró del detalle de empresa el control de eliminación física.
- La Edge Function `admin-usuarios` ahora rechaza `accion=eliminar_empresa` con HTTP 409 y un mensaje explícito. La ruta destructiva fue retirada del código activo. Esto evita que el flujo anterior borre campañas/usuarios y deje archivos huérfanos por errores no comprobados.
- No se modificó la base de datos ni se desplegó la Edge Function en producción. Los cambios están únicamente en esta rama.
- Vercel creó el deployment Preview `dpl_5stSYZCqD2Lx9EcJpAZEAzzMbuDn`; al momento del registro estaba en estado QUEUED. Debe verificarse que termine READY antes de considerar validada la compilación.

## Hallazgo adicional: cotizaciones dentro del portal cliente
- Las políticas RLS actuales de `cotizaciones` y `cotizacion_conceptos` solo permiten acceso a `staff`; el cliente no puede consultar directamente sus cotizaciones.
- El portal cliente actual muestra campañas, solicitudes, jornadas validadas y evidencias, pero no incluye un área de cotizaciones.
- Esto confirma que la integración de cotizaciones en el portal requiere una capa RPC específica que compruebe `auth.uid()`, rol cliente, empresa propietaria de la campaña y estado/enlace de la cotización. No se debe abrir SELECT directo sobre tablas comerciales ni exponer `notas_internas`, costos internos o tokens.
- La aprobación debe registrarse como respuesta formal e inmutable vinculada a una versión de cotización, con usuario y fecha; después debe actualizar el estado de campaña de forma controlada. No se aplicó todavía esa migración.

## Inventario exacto de migraciones Git
El árbol recursivo de `main` confirma 12 archivos SQL bajo `supabase/migrations`. Supabase registra 16 versiones aplicadas. Por tanto, existen cuatro versiones remotas que no tienen un archivo local equivalente en el árbol actual. Los nombres/versiones remotos anotados arriba no deben convertirse automáticamente en archivos nuevos: primero se debe recuperar el SQL original o demostrar equivalencia exacta con el esquema remoto.


## Integración de cotizaciones en el portal (implementada en rama, pendiente de migración)
- Se agregó la migración `20261213000017_respuesta_cotizacion_cliente.sql`.
- Tabla de respuestas con una sola respuesta formal por versión de cotización; guarda versión, decisión, comentario, usuario autenticado y fecha.
- RPC de lectura `mis_cotizaciones_cliente()`: valida perfil activo con rol cliente y limita los resultados a campañas de su empresa. Solo expone cotizaciones compartidas/vencidas o ya respondidas; devuelve snapshot comercial, nunca costos internos, notas internas ni hashes de enlace.
- RPC `responder_cotizacion_cliente(...)`: vuelve a validar propiedad, estado compartido, vigencia, versión más reciente y estado del proyecto; registra aprobación/rechazo de forma atómica. La aprobación mueve la campaña a `aprobada`.
- Una nueva versión emitida vuelve a abrir la etapa de aprobación si la campaña estaba aprobada.
- El portal de cliente ahora incorpora la sección «Mis cotizaciones», detalle de conceptos y total, vigencia y controles para aprobar/rechazar con comentario opcional.
- Se añadieron tipos RPC al cliente Supabase.
- **No se aplicó la migración en Supabase**: la interfaz y la migración están en la rama de trabajo. No se modificó la base de datos productiva.

- Se incorporó además el estado comercial explícito `cotizacion_rechazada`. Una aprobación lleva la campaña a `aprobada`; un rechazo la lleva a `cotizacion_rechazada`. Al emitir una revisión, el sistema reabre la etapa de respuesta. La decisión y comentario quedan visibles en el historial interno de la cotización.
- Migraciones adicionales: `20261213000018_estado_cotizacion_rechazada.sql` y `20261213000019_respuesta_cotizacion_estado.sql`. Se deben aplicar en orden, después de la migración 17.


## Catálogo comercial Experience y Play (implementado en rama)
- La sección principal de servicios ahora presenta Publicalle Experience y Publicalle Play como líneas comerciales integradas, no como plataformas separadas.
- Experience: activaciones BTL integrales, lanzamientos, experiencias interactivas y físico-digitales, con diseño a la medida.
- Play: catálogo reutilizable con Encuéntralo, Atrapa la Oferta y Memoria Flash; rondas de menos de 2–3 minutos; activaciones diarias/torneos; interacción por QR, móvil, LED y animador.
- Se establece explícitamente que el nombre del anunciante y su marca permanecen visibles durante toda la experiencia, especialmente en la pantalla LED P5.
- Las opciones Experience y Play también se agregaron al paso de selección de servicios del brief público y del portal del cliente. Sus identificadores se guardan en `solicitudes.servicios`; no se agregan al enum operativo `linea_servicio` ni a `solicitudes.lineas`, que permanecen reservados para MOVE/EVENTS/PLACE.
- Pendiente: probar el brief completo de extremo a extremo y verificar los registros guardados y su visualización en el detalle administrativo.
