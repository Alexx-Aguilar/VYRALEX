# VYRALEX - Matriz de cumplimiento verificable

Última revisión: 2026-12-11

| Área | Estado | Evidencia o bloqueo |
|---|---|---|
| Frontend React/Vite separado | Implementado | `client/` y build Vite aprobado |
| Backend Express separado | Implementado | `server/` y API REST |
| PostgreSQL | Implementado parcialmente | Esquemas SQL y conexión local configurada |
| JWT y bcrypt | Implementado | Login, middleware y pruebas de autenticación |
| Sesiones revocables | Implementado en código | Requiere ejecutar `database/05_security_sessions.sql` |
| Cierre de sesión seguro | Implementado | Revoca sesión y limpia token local |
| Roles y permisos | Implementado | Administrador, Marketing, Ventas y Gerencia |
| Rate limit general y de login | Implementado | Middleware de API y autenticación |
| Cabeceras de seguridad | Implementado | Middleware propio; Helmet aún no está instalado |
| Campañas por pasos | Implementado en código, pendiente de validación local | Objetivo, canal/formato, contenido, destino, aprobación y activación; ejecutar `database/09_campaign_workflow.sql` y probar con PostgreSQL |
| Prospectos, clientes y oportunidades | Implementado parcialmente | CRUD y permisos existentes; falta auditoría funcional completa |
| Ventas | Implementado parcialmente | Registro y validación USD/CRC |
| BCCR | Implementado parcialmente | Servicio real, timeout y pruebas; requiere credenciales oficiales |
| Ocho agentes IA | Implementado parcialmente | Ejecución, proveedores, historial y aprobación humana |
| Proveedores IA cloud | Pendiente de validación real | Requiere claves Gemini, Groq y OpenRouter |
| Ollama | Verificado localmente | Modelo `llama3.2` probado |
| Three.js/R3F | Implementado | Core 3D y universo de agentes |
| Automatizaciones n8n | Pendiente | No hay workflows JSON verificables en el repositorio |
| Recuperación de contraseña | Pendiente | Falta proveedor de correo/notificaciones |
| Consentimiento y Ley 8968 | Pendiente | Falta requisito detallado y modelo de datos aprobado |
| Eliminación/anonimización de cuenta | Pendiente | Requiere reglas de retención y confirmación de identidad |
| Skill oficial del profesor | No disponible | No se encontró dentro del repositorio ni en el entorno |

## Verificación actual

La última ejecución informada por el usuario fue:

- 5 suites aprobadas.
- 23 pruebas aprobadas antes de la prueba adicional de logout.
- Build Vite aprobado.

Después del commit `142a903`, debe ejecutarse nuevamente `npm test` para confirmar el total actualizado.

## Regla de entrega

Un requisito se marca como implementado solamente cuando existe código, prueba o comprobación manual documentada. Las integraciones que dependen de credenciales externas permanecen como parciales hasta ser probadas con el proveedor real.
