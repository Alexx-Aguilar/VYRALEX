# VYRALEX — Business Growth & Intelligence

Plataforma web empresarial para centralizar el recorrido comercial: campaña → prospecto → seguimiento → oportunidad → venta → atención al cliente → análisis.

## Estado actual del proyecto

La plataforma continúa en desarrollo. Actualmente dispone de:

- estructura monorepo con frontend React/Vite y API Node.js/Express;
- esquema SQL inicial y datos de demostración para PostgreSQL;
- autenticación JWT con bcrypt, roles y protección de rutas;
- endpoints para campañas, prospectos, clientes y oportunidades;
- pantalla base, inicio de sesión y panel protegido;
- endpoint de salud para comprobar la conexión con PostgreSQL;
- notificaciones internas de seguimientos vencidos, filtradas por empresa y responsable;
- pruebas automatizadas de autenticación, permisos, sesiones, automatización, BCCR e IA;
- Core 3D visible en la landing y el modo Showcase, con alternativa cuando WebGL no está disponible.

No se declara completado el anteproyecto: los tres workflows n8n están importados localmente y WF-02/WF-03 consultan la API, pero WF-01 aún no superó la prueba de entrada y falta configurar/verificar el envío de correos. BCCR y proveedores de IA externos requieren credenciales y pruebas reales; Customer Experience, Content Atelier y gobernanza requieren trabajo adicional. Consulta [la matriz de cumplimiento](./docs/MATRIZ_CUMPLIMIENTO.md) para el estado verificable.

## Arquitectura del repositorio

```text
VYRALEX/
├── client/                  # Frontend React/Vite y experiencia visual 3D
│   └── src/
│       ├── components/      # Intelligence Universe, Dock y motores visuales
│       ├── main.jsx         # Rutas y composición principal
│       └── styles.css       # Sistema visual responsive
├── server/                  # Backend Node.js/Express
│   ├── src/
│   │   ├── config/          # PostgreSQL y variables de entorno
│   │   ├── middlewares/     # Auth, roles, rate limit y seguridad
│   │   ├── routes/          # Endpoints REST por módulo
│   │   └── services/        # IA y BCCR
│   └── tests/               # Jest y Supertest
├── database/                # Esquema, seed y migraciones SQL ordenadas
├── docs/                    # Anteproyecto e informes académicos
└── README.md
```

El frontend y el backend se ejecutan como workspaces independientes y se comunican exclusivamente mediante la API HTTP. Las credenciales permanecen en `.env`, fuera del control de versiones.

## Tecnologías

- React, Vite, JavaScript y React Router
- Three.js, React Three Fiber, GSAP, Motion y Recharts
- Node.js y Express
- PostgreSQL
- JWT, bcrypt, Zod, Helmet y CORS restringido;
- Jest y Supertest
- Git y GitHub

## Requisitos

- Node.js LTS y npm
- PostgreSQL instalado y ejecutándose
- Git

## Instalación

Desde la carpeta raíz del repositorio:

```powershell
npm install
Copy-Item .env.example .env
```

Edita `.env` únicamente en tu equipo y completa `DATABASE_URL` y `JWT_SECRET`. No publiques ese archivo.

## Base de datos local

Crea una base de datos local llamada `vyralex_dev` y ejecuta, en este orden, desde `psql` o una herramienta compatible:

```sql
-- database/01_schema.sql
-- database/02_seed.sql
-- database/03_ai_executions.sql
-- database/04_sales.sql
-- database/05_security_sessions.sql
-- database/06_privacy.sql
-- database/07_auditoria_sistema.sql
-- database/08_password_reset.sql
-- database/09_campaign_workflow.sql
-- database/10_automation_runs.sql
-- database/11_customer_experience.sql
-- database/12_content_atelier.sql
-- database/13_sales_interactions.sql
```

Los datos del seed son únicamente de demostración. Cambia cualquier credencial antes de usar el sistema con información real.

### Content Atelier

La migración `database/12_content_atelier.sql` agrega contenidos editoriales vinculables a una campaña. En la base local `vyralex_dev`, ejecútala con `node --env-file=.env database/apply-local-migration.mjs 12_content_atelier.sql`. En **Creative Studio → Contenidos (Atelier)**, Marketing puede crear, editar y eliminar ideas, borradores y piezas programadas. **Calendario editorial** muestra las piezas por fecha y mes; Administrador y Gerencia tienen acceso de lectura. Programar una pieza no publica contenido fuera de VYRALEX.

### Historial comercial

La migración `database/13_sales_interactions.sql` crea `interacciones` para llamadas, correos y reuniones vinculadas a un cliente o una oportunidad de la misma empresa. En `vyralex_dev`, ejecútala con `node --env-file=.env database/apply-local-migration.mjs 13_sales_interactions.sql`. En **CRM → Actividades**, Ventas y Administrador pueden registrar, editar y eliminar interacciones; Gerencia puede consultarlas. Registrar un correo aquí no lo envía al destinatario.

### Usuarios y perfil

En **Configuración → Usuarios**, Administrador puede consultar las cuentas de su empresa, crear usuarios con uno de los cuatro roles, cambiar roles y activar o desactivar cuentas ajenas. No existe registro público. La API protege estas operaciones con JWT y validación del rol vigente en PostgreSQL; desactivar una cuenta revoca sus sesiones. En **Configuración → Perfil**, cada persona puede editar su nombre y correo, y cambiar su contraseña indicando la actual. El cambio de contraseña cierra las demás sesiones. Las acciones quedan registradas en `auditoria_sistema` (migración 07). Comparte las contraseñas iniciales únicamente por un canal privado; no las incluyas en el repositorio.

Si una cuenta nueva no puede iniciar sesión, verifica primero que esté activa en **Configuración → Usuarios** y escribe su correo sin espacios. La prueba automatizada valida que una cuenta recién creada puede entrar con la misma contraseña, pero la contraseña de una cuenta local concreta no puede recuperarse del hash. Para restablecerla únicamente en el entorno local, usa **¿Olvidó su contraseña?** con `PASSWORD_RESET_DEV_MODE=true`: solicita el token para el correo de esa cuenta, cópialo en el formulario de confirmación y establece una nueva contraseña de al menos 12 caracteres. Este token solo se entrega a solicitudes desde la misma computadora y nunca en modo producción. No lo compartas; para producción debe configurarse un canal de entrega privado y real.

### Atención al cliente

La migración `database/11_customer_experience.sql` agrega consultas y opiniones asociadas a clientes de la empresa. En una instalación local de desarrollo, ejecuta `node --env-file=.env database/apply-local-migration.mjs 11_customer_experience.sql`; el comando solo admite `vyralex_dev` en localhost. En **CRM → Atención al cliente**, Administrador y Ventas pueden registrar consultas, actualizar su estado y registrar opiniones reales; Gerencia solo puede consultarlas. No se generan valoraciones de demostración. El asistente AG-05 no envía respuestas automáticamente.

### Integración n8n (en preparación)

La migración `database/10_automation_runs.sql` crea una bitácora de ejecuciones y evita prospectos duplicados por empresa/correo o empresa/teléfono. Antes de ejecutar el script en otra base, resuelve cualquier duplicado existente. Configura `N8N_COMPANY_ID` con el ID real de la empresa y `N8N_WEBHOOK_SECRET` con un secreto privado largo en `.env`; comparte ese secreto únicamente con las credenciales de n8n. Los endpoints `/api/automations/wf01/prospecto`, `/wf02/pendientes` y `/wf03/resumen` requieren el encabezado `x-vyralex-webhook-secret`. WF-01 recibe un identificador externo único, una campaña activa y los datos del prospecto; la operación es idempotente. Si el contacto ya existe, actualiza el prospecto único encontrado; si correo y teléfono corresponden a dos personas distintas, devuelve conflicto sin fusionarlas. WF-02 y WF-03 ofrecen datos reales filtrados por empresa, pero todavía no envían correos ni constituyen workflows activos. Los tres workflows deben importarse, configurarse y probarse en n8n antes de considerarlos completos.

WF-02 omite del listado las oportunidades con notificación ya registrada hoy; n8n deberá llamar `POST /api/automations/wf02/resultado` después del envío con `{ "oportunidadId": 1, "estado": "completada" }` (o `fallida` si el envío falla). WF-03 devuelve `ventas_semana`, `ingresos_semana_crc`, `actividad_semana` (ventas, interacciones, contenidos, consultas y opiniones), `destinatarios` de Gerencia y `ya_enviado`; n8n debe enviar solo si `actividad_semana > 0`, hay destinatarios y `ya_enviado` es falso. Después del envío n8n deberá llamar `POST /api/automations/wf03/resultado` con `{ "estado": "completada" }` o `fallida`. Los resultados se registran por oportunidad/día y empresa/semana, respectivamente. **Estos endpoints no envían mensajes por sí solos y el estado `completada` depende de que el workflow confirme una entrega real.**

Los tres JSON de n8n se encuentran en [n8n/](./n8n/) y su [guía de importación](./n8n/README.md) explica la configuración privada de Header Auth y SMTP. Se entregan inactivos; importar no equivale a activar ni verificar el envío.

### Campañas por pasos

Ejecuta `database/09_campaign_workflow.sql` en `vyralex_dev` antes de usar el nuevo asistente. En **Creative Studio → Campañas → Nueva campaña**, completa revisión inicial, objetivo, canal y formato, contenido, destino de publicación, revisión humana y activación. Los campos se guardan en PostgreSQL; editar un borrador revoca su aprobación anterior. El botón de activar cambia el estado interno a `activa`; **no publica automáticamente** en redes, correo ni sitios externos. La publicación externa requiere integrar y verificar cada proveedor por separado.

## Ejecución

```powershell
npm run dev
```

- Frontend: `http://localhost:5173`
- API: `http://localhost:3000`
- Salud de API: `http://localhost:3000/api/health`

## Pruebas

```powershell
npm test
npm run db:check
```

Las pruebas de API usan mocks de base de datos para validar reglas y permisos. `db:check` consulta en modo de solo lectura las 22 tablas requeridas usando la conexión privada de `.env`; no ejecuta migraciones ni modifica datos. Estas comprobaciones no sustituyen un recorrido integral con PostgreSQL, n8n y los proveedores configurados.

## Seguridad y alcance

La API utiliza Helmet, CSP restrictiva, CORS limitado al origen configurado, validación con Zod, rate limiting y autorización basada en rol y empresa. Las credenciales reales permanecen en el archivo privado `.env`, no en Git. Tras actualizar Zod, `npm audit --omit=dev` reporta **0 vulnerabilidades en dependencias de producción**; el árbol completo conserva 20 alertas moderadas en herramientas de desarrollo, principalmente Jest, que requieren revisión independiente antes de cambiar versiones mayores.

## Agentes de IA

El primer avance incluye ocho agentes identificados como AG-01 a AG-08. El acceso se filtra por rol y cada ejecucion se guarda en PostgreSQL como `borrador` para revision humana.

Proveedores compatibles:

- Ollama local con `llama3.2` para pruebas locales.
- Gemini mediante `GEMINI_API_KEY`.
- Groq mediante `GROQ_API_KEY`.
- OpenRouter mediante `OPENROUTER_API_KEY`.

Para probar los ocho agentes localmente con Ollama, configura en `.env` `AI_PROVIDER_AG01` hasta `AI_PROVIDER_AG08` con valor `ollama`. Si usas valores distintos de los predeterminados, configura `OLLAMA_URL` y `OLLAMA_MODEL`; las variables `AI_PROVIDER_URL` y `AI_PROVIDER_MODEL` corresponden al proveedor genérico, no a Ollama. Con Ollama ejecutándose, entra al panel, abre **Intelligence Universe**, selecciona un agente autorizado y ejecuta un contexto de al menos 10 caracteres. La salida debe guardarse como `borrador` y luego puede aprobarse o descartarse.

En la consola de cada agente puedes marcar **Incluir métricas agregadas reales de mi empresa**. La opción está apagada inicialmente y se reinicia al abrir otro agente. El backend consulta solo indicadores numéricos pertinentes al agente y filtrados por `empresa_id`; no selecciona nombres, correos, teléfonos ni comentarios. El texto que escribas libremente sí se envía al proveedor elegido, así que no incluyas información personal. La salida sigue siendo una propuesta que requiere revisión humana; las métricas agregadas no demuestran por sí solas causas, ROI ni resultados futuros.

Las llamadas de IA tienen tiempo límite: 20 s para proveedores externos y 90 s para Ollama local. AG-01 y AG-05 respondieron en una prueba directa con Ollama y datos de demostración, pero aún falta verificar los ocho agentes mediante la API con sus respectivos roles y el historial en PostgreSQL. Una respuesta lenta puede indicar que el equipo necesita un modelo local más ligero; no implica que el flujo completo esté probado.

```powershell
npm test
npm run build
```

Las claves externas son opcionales y nunca deben publicarse en `.env.example`.

Las variables sensibles se mantienen fuera de Git mediante `.gitignore`. La API valida entradas, limita solicitudes, verifica JWT y aplica permisos por rol. Antes de publicar el primer avance se deben ejecutar las comprobaciones locales de instalación, base de datos, frontend, backend y pruebas.
