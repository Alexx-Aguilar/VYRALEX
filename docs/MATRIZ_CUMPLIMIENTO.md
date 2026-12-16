# VYRALEX - Matriz de cumplimiento verificable

Última revisión: 2026-12-15

| Área | Estado | Evidencia o bloqueo |
|---|---|---|
| Frontend React/Vite separado | Implementado | `client/` y build Vite aprobado |
| Backend Express separado | Implementado | `server/` y API REST |
| PostgreSQL | Esquema local verificado; integración parcial | `npm run db:check` confirmó 22/22 tablas requeridas en la base local y `/api/health` informó conexión activa. No sustituye pruebas integrales de todos los CRUD ni valida cada relación. |
| JWT y bcrypt | Implementado en código; prueba local pendiente | La prueba automatizada crea una cuenta y verifica login con bcrypt real. En PostgreSQL local hay dos cuentas activas con hashes válidos; el ingreso con la contraseña elegida para la cuenta nueva aún no fue confirmado. |
| Sesiones revocables | Implementado en código | Migración `database/05_security_sessions.sql`; confirmar en cada entorno |
| Cierre de sesión seguro | Implementado | Revoca sesión y limpia token local |
| Roles y permisos | Implementado | Administrador, Marketing, Ventas y Gerencia |
| Rate limit general y de login | Implementado | Middleware de API y autenticación |
| Cabeceras de seguridad | Implementado y probado | Helmet más CSP/HSTS propias; CORS responde solo al origen del frontend configurado |
| Campañas por pasos | Implementado en código, pendiente de prueba manual | Objetivo, canal/formato, contenido, destino, aprobación y activación; migración 09 aplicada en `vyralex_dev` local; falta recorrido real en navegador |
| Content Atelier | Implementado en código, pendiente de recorrido manual | RF-12/13: CRUD de ideas, borradores y piezas programadas; calendario mensual con datos de PostgreSQL; migración 12 aplicada localmente. Falta prueba autenticada en navegador. |
| Historial de interacciones | Implementado en código, pendiente de recorrido manual | RF-18: llamadas, correos y reuniones vinculadas a cliente u oportunidad; API CRUD con aislamiento por empresa. Migración 13 aplicada localmente. |
| Gestión de usuarios y perfil | Implementado en código, pendiente de recorrido manual | Administrador crea cuentas, asigna roles y activa/desactiva usuarios de su empresa; perfil propio y cambio de contraseña con verificación de la actual; acciones auditadas. API con pruebas de permisos, aislamiento y hash. |
| Notificaciones internas | Implementado en código, pendiente de recorrido manual | Campana conectada a oportunidades con seguimiento vencido, con filtro por empresa y responsable; abre actividades del CRM. Sin oportunidades vencidas locales para verificar una alerta visible. |
| Prospectos, clientes y oportunidades | Implementado parcialmente | CRUD y permisos; edición de prospectos y clientes en CRM. Referencias entre empresas bloqueadas. Falta auditoría manual completa |
| Ventas | Implementado parcialmente | Registro, validación USD/CRC y requisito de oportunidad ganada; la interfaz no usa tasa BCCR ficticia y deshabilita ventas USD sin consulta válida; falta prueba manual integral |
| Customer Experience | Implementado parcialmente | RF-20/21: consultas, estado y opiniones persistidas, API con permisos y aislamiento por empresa; migración 11 aplicada localmente. Faltan recorrido manual autenticado y funciones adicionales del módulo |
| BCCR | Implementado parcialmente | Servicio real, timeout y pruebas; requiere credenciales oficiales |
| Ocho agentes IA | Implementado parcialmente | Ejecución, proveedores, historial y aprobación humana. Ahora pueden recibir, solo por elección explícita, métricas agregadas reales de su empresa según el agente; no se consultan nombres, correos, teléfonos ni textos libres. Las ocho consultas se verificaron contra PostgreSQL local. AG-05 se ejecutó desde la interfaz con contexto agregado, Ollama real y guardado como borrador. Falta repetir el recorrido completo con los otros siete agentes y sus roles. |
| Proveedores IA cloud | Pendiente de validación real | Requiere claves Gemini, Groq y OpenRouter |
| Ollama | Verificación parcial | AG-05 y AG-01 respondieron mediante el proveedor local con contextos de demostración; AG-01 tardó unos 82 s incluso con salida limitada. AG-08 se intentó desde el navegador con métricas agregadas, pero agotó los 90 s y quedó registrado como error. Los otros cinco agentes no se han verificado con Ollama real. |
| Three.js/R3F | Implementado | Core 3D y universo de agentes |
| Diseño transversal | Mejorado, pendiente de auditoría completa | Paleta obsidiana/violeta/azul/turquesa, superficies y espaciado unificados; falta revisar cada módulo autenticado a varios anchos |
| Core 3D y Showcase | Verificado visualmente | Canvas WebGL, escultura, anillos y pedestal visibles en landing y Showcase locales; hay fallback accesible |
| Ocho esculturas 3D | Implementadas en código, pendiente de verificación visual | AG-01..08 tienen geometrías propias y vistas del universo; falta comprobar su render en navegador con sesión autorizada |
| Automatizaciones n8n | Parcial | Tres workflows importados localmente; WF-02/WF-03 ejecutaron consulta y preparación en n8n, con resultados vacíos reales. Los JSON de WF-02/WF-03 ahora incluyen ramas para registrar `fallida` si el nodo de correo falla; las pruebas validan su estructura, no la entrega. WF-01 aún da 403 en la entrada. Faltan SMTP, destinatarios/datos de prueba, reimportar o actualizar los flujos, pruebas reales de éxito y fallo. No publicados. |
| Recuperación de contraseña | Parcial | Código backend/frontend y migración 08; el mínimo de nueva contraseña coincide con el de creación (12 caracteres). El token del modo de desarrollo solo se entrega por loopback y nunca en producción. Falta proveedor de correo real y prueba de entrega. |
| Consentimiento y Ley 8968 | Parcial | Registro de consentimientos y solicitudes; falta revisión legal de textos y proceso final |
| Eliminación/anonimización de cuenta | Pendiente | Requiere reglas de retención y confirmación de identidad |
| Skill oficial del profesor | No disponible | No se encontró dentro del repositorio ni en el entorno |

## Verificación actual

- 9 suites y 90 pruebas aprobadas en el entorno local; incluyen creación e inicio de sesión con bcrypt real, aislamiento por empresa, protección del token de desarrollo, contexto empresarial optativo para IA y alertas de seguimiento. La mayoría de pruebas de rutas usan mocks y no sustituyen recorridos completos con PostgreSQL y n8n.
- Las consultas agregadas de AG-01 a AG-08 respondieron contra PostgreSQL local. AG-05 pasó una prueba completa de navegador → API → Ollama → PostgreSQL con datos de demostración y quedó como borrador, sin aprobación ni envío externo.
- AG-08 no pasó una segunda prueba integral: Ollama agotó 90 s; PostgreSQL registró el fallo. La prueba del asistente no implica que los ocho agentes funcionen de extremo a extremo.
- La base local contiene cuatro roles definidos, pero solo cuentas activas de Administrador (1) y Ventas (1); Marketing y Gerencia aún no tienen cuentas para sus recorridos manuales.
- El inicio de sesión de la cuenta nueva en el navegador sigue sin confirmarse. La cuenta está activa y su hash tiene el formato esperado; no se ha comprobado la contraseña elegida por la persona usuaria.
- La API local protegida respondió para WF-02 y WF-03, pero devolvió cero oportunidades vencidas, cero actividad semanal y ningún destinatario de Gerencia. No se ha demostrado envío real de correos.
- Helmet y CORS comprobados en la API local: la base responde y un origen no permitido no recibe permiso CORS. `npm audit --omit=dev` reporta 0 vulnerabilidades; el árbol completo mantiene 20 alertas moderadas en dependencias de desarrollo.
- `npm run db:check` comprobó en modo de solo lectura las 22 tablas requeridas de PostgreSQL local; no se ejecutaron migraciones.
- Build Vite aprobado. Hay advertencias de tamaño de bundles, sin fallo de compilación.
- Se comprobó visualmente la landing y Showcase en navegador con WebGL; la verificación responsive autenticada queda pendiente.
- La landing ahora abre Showcase directamente; no aparenta registrar solicitudes sin backend. Automation Engine dejó de mostrar la gráfica fija de demostración como actividad real. El CRM no muestra oportunidades ni tipo de cambio ficticios.
- Migración 09 aplicada a `vyralex_dev`; columnas de campañas verificadas por lectura.
- Migración 10 aplicada a `vyralex_dev`; WF-02/WF-03 consultan la API desde n8n, pero no hay correos enviados ni ejecuciones completas comprobadas.
- Migración 11 aplicada a `vyralex_dev`; consultas y opiniones requieren recorrido manual autenticado en el navegador.
- Migración 12 aplicada a `vyralex_dev`; tabla `contenidos` comprobada por lectura. El calendario y el CRUD editorial requieren recorrido manual autenticado.
- Migración 13 aplicada a `vyralex_dev`; tabla `interacciones` comprobada por lectura. El historial comercial requiere recorrido manual autenticado.
- La creación, edición, aprobación y activación aún requieren una prueba manual completa en navegador con un usuario autorizado.

## Regla de entrega

Un requisito se marca como implementado solamente cuando existe código, prueba o comprobación manual documentada. Las integraciones que dependen de credenciales externas permanecen como parciales hasta ser probadas con el proveedor real.
