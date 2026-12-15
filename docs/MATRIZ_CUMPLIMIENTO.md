# VYRALEX - Matriz de cumplimiento verificable

Última revisión: 2026-12-14

| Área | Estado | Evidencia o bloqueo |
|---|---|---|
| Frontend React/Vite separado | Implementado | `client/` y build Vite aprobado |
| Backend Express separado | Implementado | `server/` y API REST |
| PostgreSQL | Implementado parcialmente | Esquemas SQL y conexión local configurada |
| JWT y bcrypt | Implementado en código | Login y pruebas; rol, empresa y estado de sesión se consultan en PostgreSQL en cada solicitud |
| Sesiones revocables | Implementado en código | Migración `database/05_security_sessions.sql`; confirmar en cada entorno |
| Cierre de sesión seguro | Implementado | Revoca sesión y limpia token local |
| Roles y permisos | Implementado | Administrador, Marketing, Ventas y Gerencia |
| Rate limit general y de login | Implementado | Middleware de API y autenticación |
| Cabeceras de seguridad | Implementado | Middleware propio; Helmet aún no está instalado |
| Campañas por pasos | Implementado en código, pendiente de prueba manual | Objetivo, canal/formato, contenido, destino, aprobación y activación; migración 09 aplicada en `vyralex_dev` local; falta recorrido real en navegador |
| Content Atelier | Implementado en código, pendiente de recorrido manual | RF-12/13: CRUD de ideas, borradores y piezas programadas; calendario mensual con datos de PostgreSQL; migración 12 aplicada localmente. Falta prueba autenticada en navegador. |
| Historial de interacciones | Implementado en código, pendiente de recorrido manual | RF-18: llamadas, correos y reuniones vinculadas a cliente u oportunidad; API CRUD con aislamiento por empresa. Migración 13 aplicada localmente. |
| Gestión de usuarios y perfil | Implementado en código, pendiente de recorrido manual | Administrador crea cuentas, asigna roles y activa/desactiva usuarios de su empresa; perfil propio y cambio de contraseña con verificación de la actual; acciones auditadas. API con pruebas de permisos, aislamiento y hash. |
| Prospectos, clientes y oportunidades | Implementado parcialmente | CRUD y permisos; edición de prospectos y clientes en CRM. Referencias entre empresas bloqueadas. Falta auditoría manual completa |
| Ventas | Implementado parcialmente | Registro, validación USD/CRC y requisito de oportunidad ganada; la interfaz no usa tasa BCCR ficticia y deshabilita ventas USD sin consulta válida; falta prueba manual integral |
| Customer Experience | Implementado parcialmente | RF-20/21: consultas, estado y opiniones persistidas, API con permisos y aislamiento por empresa; migración 11 aplicada localmente. Faltan recorrido manual autenticado y funciones adicionales del módulo |
| BCCR | Implementado parcialmente | Servicio real, timeout y pruebas; requiere credenciales oficiales |
| Ocho agentes IA | Implementado parcialmente | Ejecución, proveedores, historial y aprobación humana |
| Proveedores IA cloud | Pendiente de validación real | Requiere claves Gemini, Groq y OpenRouter |
| Ollama | Verificado localmente | Modelo `llama3.2` probado |
| Three.js/R3F | Implementado | Core 3D y universo de agentes |
| Diseño transversal | Mejorado, pendiente de auditoría completa | Paleta obsidiana/violeta/azul/turquesa, superficies y espaciado unificados; falta revisar cada módulo autenticado a varios anchos |
| Core 3D y Showcase | Verificado visualmente | Canvas WebGL, escultura, anillos y pedestal visibles en landing y Showcase locales; hay fallback accesible |
| Ocho esculturas 3D | Implementadas en código, pendiente de verificación visual | AG-01..08 tienen geometrías propias y vistas del universo; falta comprobar su render en navegador con sesión autorizada |
| Automatizaciones n8n | Parcial | Migración 10 aplicada localmente; endpoints protegidos para captación, pendientes y resumen; bitácora WF-01..03 con resultados declarados por n8n. WF-01 actualiza un contacto único duplicado y rechaza coincidencias ambiguas. WF-02 deduplica notificación diaria; WF-03 ofrece indicadores y actividad semanales, destinatarios y estado semanal. Faltan JSON importables, credenciales, envío real y verificación en n8n. |
| Recuperación de contraseña | Parcial | Código backend/frontend y migración 08; sin canal configurado no se crea token. Webhook con límite de 10 s; falta proveedor de correo real y prueba de entrega. |
| Consentimiento y Ley 8968 | Parcial | Registro de consentimientos y solicitudes; falta revisión legal de textos y proceso final |
| Eliminación/anonimización de cuenta | Pendiente | Requiere reglas de retención y confirmación de identidad |
| Skill oficial del profesor | No disponible | No se encontró dentro del repositorio ni en el entorno |

## Verificación actual

- 7 suites y 70 pruebas aprobadas en el entorno local; las pruebas de rutas usan mocks y no sustituyen recorridos completos con PostgreSQL y n8n.
- Build Vite aprobado. Hay advertencias de tamaño de bundles, sin fallo de compilación.
- Se comprobó visualmente la landing y Showcase en navegador con WebGL; la verificación responsive autenticada queda pendiente.
- La landing ahora abre Showcase directamente; no aparenta registrar solicitudes sin backend. Automation Engine dejó de mostrar la gráfica fija de demostración como actividad real. El CRM no muestra oportunidades ni tipo de cambio ficticios.
- Migración 09 aplicada a `vyralex_dev`; columnas de campañas verificadas por lectura.
- Migración 10 aplicada a `vyralex_dev`; falta configurar `N8N_COMPANY_ID` local y validar los tres workflows en n8n.
- Migración 11 aplicada a `vyralex_dev`; consultas y opiniones requieren recorrido manual autenticado en el navegador.
- Migración 12 aplicada a `vyralex_dev`; tabla `contenidos` comprobada por lectura. El calendario y el CRUD editorial requieren recorrido manual autenticado.
- Migración 13 aplicada a `vyralex_dev`; tabla `interacciones` comprobada por lectura. El historial comercial requiere recorrido manual autenticado.
- La creación, edición, aprobación y activación aún requieren una prueba manual completa en navegador con un usuario autorizado.

## Regla de entrega

Un requisito se marca como implementado solamente cuando existe código, prueba o comprobación manual documentada. Las integraciones que dependen de credenciales externas permanecen como parciales hasta ser probadas con el proveedor real.
