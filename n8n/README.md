# Importación rápida de n8n para VYRALEX

Los archivos [WF-01](./wf01.json), [WF-02](./wf02.json) y [WF-03](./wf03.json) son flujos **inactivos** para importar. No incluyen secretos ni credenciales. El servidor VYRALEX debe estar ejecutándose en `http://localhost:3000` (si n8n está en Docker, `localhost` no apunta al servidor Windows: cambia las URL por el host accesible).

## Importar

1. Abre n8n en `http://localhost:5678` e inicia sesión.
2. Ve a **Workflows → Add workflow**. En el menú de tres puntos (arriba a la derecha), selecciona **Import from File** y elige `wf01.json` de esta carpeta. Repite con `wf02.json` y `wf03.json`.
3. En **cada nodo HTTP Request** selecciona **Authentication → Generic Credential Type → Header Auth** y crea/elige una misma credencial privada: nombre `x-vyralex-webhook-secret`, valor **el mismo** que `N8N_WEBHOOK_SECRET` del archivo privado `.env`. El valor nunca va en el JSON exportado.
4. En WF-01, el nodo **Formulario protegido** requiere **otra** credencial de Header Auth para proteger la URL pública de entrada. No reutilices el secreto de acceso al backend como clave del formulario. El formulario externo debe enviar una `claveExterna` estable, `campanaId` de una campaña activa, `nombre` y `email` o `telefono`.
5. En WF-02 y WF-03, configura **SMTP** en los nodos **Enviar recordatorio** y **Enviar resumen a Gerencia**; reemplaza el remitente `CAMBIAR_EN_N8N@ejemplo.invalid` por una dirección verificada. Verifica que existan responsables con correo y usuarios de Gerencia activos, respectivamente.
6. Comprueba en n8n cada flujo con **Execute workflow**, revisa los datos de salida y la tabla `automatizacion_ejecuciones`. Prueba WF-01 con una campaña activa y dos envíos con la misma `claveExterna` (el segundo debe ser duplicado). Para WF-02 crea una oportunidad vencida con responsable válido; para WF-03 requiere actividad de la semana y Gerencia con correo. **No actives/publicques** hasta confirmar el envío real, ausencia de errores y recepción de correos. Los triggers programados requieren publicar el workflow y usar la zona horaria `America/Costa_Rica`.

## Alcance y límites actuales

Si ya importaste una copia anterior de WF-02 o WF-03, los cambios en el JSON del repositorio **no actualizan automáticamente** los workflows guardados en n8n. Reimpórtalos o añade manualmente en cada nodo de correo **Settings → On Error → Continue (using error output)** y conecta la salida de error al nodo **Registrar fallo**. Configura también en ese nodo HTTP la credencial privada de Header Auth. En WF-03, comprueba que **Preparar resumen** produzca saltos de línea reales.

- WF-01 registra prospectos de forma idempotente mediante VYRALEX. **El disparador de formulario externo y el aviso al responsable aún no están integrados**; importar el archivo no crea por sí solo un formulario o una notificación.
- WF-02 consulta oportunidades vencidas diariamente, envía un correo al responsable y registra `completada` **solo después** del nodo SMTP. WF-03 consulta actividad de la semana, omite semanas sin actividad/sin destinatarios/ya enviadas, envía a Gerencia y registra `completada` tras SMTP.
- No se han conectado ni probado aún las credenciales de correo en n8n; no se puede afirmar entrega real. Los JSON de WF-02 y WF-03 registran `fallida` en PostgreSQL si falla el nodo de correo y `completada` solo si ese nodo devuelve éxito. **Todavía falta** verificar ambas ramas de extremo a extremo, los reintentos y una alerta a administración. Un éxito del nodo SMTP no garantiza que el correo llegue a la bandeja del destinatario.
- La programación de WF-03 está fijada para **domingo 18:00** porque el resumen del backend mide la semana actual desde el lunes. Confirma el horario con el profesor antes de publicar.
- Los workflows son configuraciones por empresa (`N8N_COMPANY_ID`) y apuntan a un backend local. No expongas el webhook sin HTTPS y control de acceso, ni incluyas información personal en ejecuciones compartidas o capturas.

Guía oficial: [importar workflows](https://docs.n8n.io/build/manage-workflows/export-and-import/), [credencial Header Auth](https://docs.n8n.io/integrations/builtin/credentials/httprequest/), [Webhook](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.webhook/), [Schedule Trigger](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.scheduletrigger/).
