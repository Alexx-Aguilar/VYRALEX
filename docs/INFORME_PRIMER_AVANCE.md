# VYRALEX — Informe del primer avance

## Alcance implementado

- Monorepo con `client/`, `server/` y `database/`.
- Frontend React/Vite con pantalla inicial, login y panel protegido.
- API Express con endpoint de salud.
- Autenticación JWT y hash de contraseñas con bcryptjs.
- Roles: Administrador, Marketing, Ventas y Gerencia.
- Validación de entradas con Zod y rate limiting.
- Rutas protegidas para campañas, prospectos, clientes y oportunidades.
- Esquema PostgreSQL y datos iniciales de demostración.
- README con instalación, ejecución y alcance real.

## Comprobaciones realizadas

| Comprobación | Resultado |
|---|---|
| `npm install` | Correcto; npm reportó advertencias de dependencias indirectas |
| `npm test` | Correcto: 1 suite y 1 prueba aprobadas |
| `npm run build` | Correcto: build de Vite generado |
| Revisión estática | Sin errores detectados |
| `.env` fuera de Git | Correcto |
| PostgreSQL | Servicio activo en el puerto 5432 |
| Conexión autenticada a PostgreSQL | Pendiente de restablecer contraseña de `postgres` |
| Creación de tablas y seed | Pendiente de conexión autenticada |

## Bloqueo actual

La contraseña del usuario local `postgres` no fue aceptada. Por seguridad, no se guarda ni se incluye ninguna contraseña en el repositorio. Es necesario restablecerla localmente y actualizar `DATABASE_URL` en `.env`.

## Funcionalidades todavía fuera de este avance

Ventas completas, integración BCCR, agentes de IA, automatizaciones n8n, dashboards avanzados y despliegue. No se presentan como terminadas.

## Archivos principales

- `README.md`
- `database/01_schema.sql`
- `database/02_seed.sql`
- `server/src/`
- `server/tests/health.test.js`
- `client/src/`
