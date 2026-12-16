import request from 'supertest';
import { jest, describe, test, expect, beforeEach } from '@jest/globals';

process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';
process.env.JWT_SECRET = 'test-secret';

const queryMock = jest.fn();
const verifyMock = jest.fn();
const runAgentProviderMock = jest.fn();
class MockAiProviderConfigurationError extends Error { constructor() { super('Proveedor no configurado'); this.code = 'AI_PROVIDER_NOT_CONFIGURED'; } }

jest.unstable_mockModule('../src/config/db.js', () => ({ query: queryMock, getPool: jest.fn() }));
jest.unstable_mockModule('jsonwebtoken', () => ({ default: { verify: verifyMock, sign: jest.fn() } }));
// These tests cover route-level role rules; middleware session checks are tested separately.
jest.unstable_mockModule('../src/middlewares/auth.js', () => ({
  authenticate: (req, _res, next) => { req.user = verifyMock(); next(); },
  allowRoles: (...roles) => (req, res, next) => roles.includes(req.user?.role)
    ? next() : res.status(403).json({ ok: false, code: 'FORBIDDEN' })
}));
jest.unstable_mockModule('../src/services/aiProvider.js', () => ({
  AiProviderConfigurationError: MockAiProviderConfigurationError,
  runAgentProvider: runAgentProviderMock
}));

const { createApp } = await import('../src/app.js');

describe('role authorization', () => {
  beforeEach(() => {
    queryMock.mockReset();
    verifyMock.mockReset();
    runAgentProviderMock.mockReset();
    runAgentProviderMock.mockRejectedValue(new MockAiProviderConfigurationError());
  });

  test('blocks a sales user from campaign management', async () => {
    verifyMock.mockReturnValue({ sub: 2, role: 'Ventas', empresaId: 1, name: 'Ventas Demo' });
    const response = await request(createApp()).post('/api/campanas').set('Authorization', 'Bearer valid-token').send({ nombre: 'Campaña', canalId: 1, presupuesto: 100, moneda: 'CRC' });
    expect(response.status).toBe(403);
    expect(queryMock).not.toHaveBeenCalled();
  });

  test('allows an administrator to read campaigns', async () => {
    verifyMock.mockReturnValue({ sub: 1, role: 'Administrador', empresaId: 1, name: 'Admin Demo' });
    queryMock.mockResolvedValue({ rows: [{ id: 1, nombre: 'Campaña Demo' }] });
    const response = await request(createApp()).get('/api/campanas').set('Authorization', 'Bearer valid-token');
    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
  });

  test('a new campaign is only a draft even if the client requests activation', async () => {
    verifyMock.mockReturnValue({ sub: 1, role: 'Marketing', empresaId: 1, name: 'Marketing Demo' });
    const rejected = await request(createApp()).post('/api/campanas').set('Authorization', 'Bearer valid-token')
      .send({ nombre: 'Campaña', canalId: 1, presupuesto: 100, moneda: 'CRC', estado: 'activa' });
    expect(rejected.status).toBe(422);
    expect(queryMock).not.toHaveBeenCalled();
    queryMock.mockResolvedValue({ rowCount: 1, rows: [{ id: 8, estado: 'borrador' }] });
    const created = await request(createApp()).post('/api/campanas').set('Authorization', 'Bearer valid-token')
      .send({ nombre: 'Campaña', canalId: 1, presupuesto: 100, moneda: 'CRC', objetivo: 'Captación' });
    expect(created.status).toBe(201);
    expect(queryMock.mock.calls[0][0]).toContain("'borrador'");
  });

  test('rejects incomplete campaign content on the server', async () => {
    verifyMock.mockReturnValue({ sub: 1, role: 'Marketing', empresaId: 1, name: 'Marketing Demo' });
    const response = await request(createApp()).post('/api/campanas').set('Authorization', 'Bearer valid-token')
      .send({ nombre: 'Campaña', canalId: 1, presupuesto: 100, moneda: 'CRC', cuerpo: 'Corto' });
    expect(response.status).toBe(422);
    expect(queryMock).not.toHaveBeenCalled();
  });

  test('activation requires a complete approved campaign for the same company', async () => {
    verifyMock.mockReturnValue({ sub: 1, role: 'Marketing', empresaId: 1, name: 'Marketing Demo' });
    queryMock.mockResolvedValueOnce({ rowCount: 0, rows: [] })
      .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 8, estado: 'borrador', aprobado_por: 1 }] })
      .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 8, estado: 'activa' }] });
    const premature = await request(createApp()).post('/api/campanas/8/aprobar').set('Authorization', 'Bearer valid-token');
    expect(premature.status).toBe(409);
    const approved = await request(createApp()).post('/api/campanas/8/aprobar').set('Authorization', 'Bearer valid-token');
    expect(approved.status).toBe(200);
    const activated = await request(createApp()).post('/api/campanas/8/activar').set('Authorization', 'Bearer valid-token');
    expect(activated.status).toBe(200);
    expect(queryMock.mock.calls[2][0]).toContain('aprobado_por IS NOT NULL');
    expect(queryMock.mock.calls[2][1]).toEqual([1, 8]);
  });

  test('editing a draft revokes its previous human approval', async () => {
    verifyMock.mockReturnValue({ sub: 1, role: 'Marketing', empresaId: 1, name: 'Marketing Demo' });
    queryMock.mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 8, estado: 'borrador', aprobado_por: 1 }] })
      .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 8, estado: 'borrador', aprobado_por: null }] });
    const response = await request(createApp()).put('/api/campanas/8').set('Authorization', 'Bearer valid-token')
      .send({ titular: 'Nuevo titular de campaña' });
    expect(response.status).toBe(200);
    expect(response.body.data.aprobado_por).toBeNull();
    expect(queryMock.mock.calls[1][0]).toContain('aprobado_por = NULL');
    expect(queryMock.mock.calls[1][1]).toEqual(['Nuevo titular de campaña', 1, 8]);
  });

  test('allows sales to advance an opportunity stage', async () => {
    verifyMock.mockReturnValue({ sub: 2, role: 'Ventas', empresaId: 1, name: 'Ventas Demo' });
    queryMock.mockResolvedValue({ rowCount: 1, rows: [{ id: 4, etapa_id: 2 }] });
    const response = await request(createApp()).patch('/api/oportunidades/4/etapa').set('Authorization', 'Bearer valid-token').send({ etapaId: 2 });
    expect(response.status).toBe(200);
    expect(response.body.data.etapa_id).toBe(2);
  });

  test('rejects an unknown stage without changing an opportunity', async () => {
    verifyMock.mockReturnValue({ sub: 2, role: 'Ventas', empresaId: 1 });
    queryMock.mockResolvedValueOnce({ rowCount: 0, rows: [] })
      .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 4 }] });
    const response = await request(createApp()).patch('/api/oportunidades/4/etapa')
      .set('Authorization', 'Bearer valid-token').send({ etapaId: 999 });
    expect(response.status).toBe(422);
    expect(response.body.code).toBe('INVALID_STAGE');
    expect(queryMock.mock.calls[0][0]).toContain('FROM etapas_comerciales e');
    expect(queryMock.mock.calls[0][1]).toEqual([999, '4', 1]);
  });

  test('does not create an opportunity with another company prospect', async () => {
    verifyMock.mockReturnValue({ sub: 2, role: 'Ventas', empresaId: 1, name: 'Ventas Demo' });
    queryMock.mockResolvedValue({ rowCount: 0, rows: [] });
    const response = await request(createApp()).post('/api/oportunidades').set('Authorization', 'Bearer valid-token')
      .send({ prospectoId: 99, etapaId: 1 });
    expect(response.status).toBe(422);
    expect(queryMock.mock.calls[0][0]).toContain('p.empresa_id = $1');
    expect(queryMock.mock.calls[0][1][0]).toBe(1);
  });

  test('updates prospect and client fields without a Zod refinement crash', async () => {
    verifyMock.mockReturnValue({ sub: 2, role: 'Ventas', empresaId: 1, name: 'Ventas Demo' });
    queryMock.mockResolvedValue({ rowCount: 1, rows: [{ id: 4, nombre: 'Nombre actualizado' }] });
    const prospect = await request(createApp()).put('/api/prospectos/4')
      .set('Authorization', 'Bearer valid-token').send({ nombre: 'Nombre actualizado' });
    const client = await request(createApp()).put('/api/clientes/4')
      .set('Authorization', 'Bearer valid-token').send({ nombre: 'Nombre actualizado' });
    expect(prospect.status).toBe(200);
    expect(client.status).toBe(200);
  });

  test('sales can edit a prospect while keeping at least one contact method', async () => {
    verifyMock.mockReturnValue({ sub: 2, role: 'Ventas', empresaId: 1 });
    queryMock.mockResolvedValueOnce({ rowCount: 1, rows: [{ email: 'antes@example.test', telefono: '88888888' }] })
      .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 4, nombre: 'Ana', email: null, telefono: '88888888' }] });
    const response = await request(createApp()).put('/api/prospectos/4')
      .set('Authorization', 'Bearer valid-token')
      .send({ nombre: 'Ana', email: null, telefono: '88888888', estado: 'contactado' });
    expect(response.status).toBe(200);
    expect(queryMock.mock.calls[0][1]).toEqual([1, '4']);
    expect(queryMock.mock.calls[1][0]).toContain('WHERE empresa_id =');
    expect(queryMock.mock.calls[1][1]).toContain(null);
  });

  test('rejects clearing every customer contact method', async () => {
    verifyMock.mockReturnValue({ sub: 2, role: 'Ventas', empresaId: 1 });
    queryMock.mockResolvedValue({ rowCount: 1, rows: [{ email: 'antes@example.test', telefono: null }] });
    const response = await request(createApp()).put('/api/clientes/4')
      .set('Authorization', 'Bearer valid-token').send({ email: null, telefono: null });
    expect(response.status).toBe(422);
    expect(queryMock).toHaveBeenCalledTimes(1);
  });

  test('read-only roles cannot edit CRM contacts', async () => {
    verifyMock.mockReturnValue({ sub: 3, role: 'Gerencia', empresaId: 1 });
    const response = await request(createApp()).put('/api/clientes/4')
      .set('Authorization', 'Bearer valid-token').send({ nombre: 'Cambio' });
    expect(response.status).toBe(403);
    expect(queryMock).not.toHaveBeenCalled();
  });

  test('Marketing creates a scheduled content item for its own company', async () => {
    verifyMock.mockReturnValue({ sub: 7, role: 'Marketing', empresaId: 2 });
    queryMock.mockResolvedValue({ rowCount: 1, rows: [{ id: 9, titulo: 'Artículo', estado: 'programado' }] });
    const response = await request(createApp()).post('/api/contenidos')
      .set('Authorization', 'Bearer valid-token')
      .send({ titulo: 'Artículo', estado: 'programado', fechaPlanificada: '2026-12-20', campanaId: 3 });
    expect(response.status).toBe(201);
    expect(queryMock.mock.calls[0][0]).toContain('c.empresa_id = $1');
    expect(queryMock.mock.calls[0][1]).toEqual([2, 3, 7, 'Artículo', null, null, 'programado', '2026-12-20']);
  });

  test('scheduled content requires a date and cannot attach to another company campaign', async () => {
    verifyMock.mockReturnValue({ sub: 7, role: 'Marketing', empresaId: 2 });
    const invalid = await request(createApp()).post('/api/contenidos')
      .set('Authorization', 'Bearer valid-token').send({ titulo: 'Artículo', estado: 'programado' });
    expect(invalid.status).toBe(422);
    expect(queryMock).not.toHaveBeenCalled();
    queryMock.mockResolvedValue({ rowCount: 0, rows: [] });
    const foreign = await request(createApp()).post('/api/contenidos')
      .set('Authorization', 'Bearer valid-token').send({ titulo: 'Artículo', estado: 'idea', campanaId: 99 });
    expect(foreign.status).toBe(422);
  });

  test('only Marketing can modify Content Atelier', async () => {
    verifyMock.mockReturnValue({ sub: 1, role: 'Gerencia', empresaId: 2 });
    const response = await request(createApp()).put('/api/contenidos/9')
      .set('Authorization', 'Bearer valid-token').send({ titulo: 'Cambio' });
    expect(response.status).toBe(403);
    expect(queryMock).not.toHaveBeenCalled();
  });

  test('a content update is limited to its company', async () => {
    verifyMock.mockReturnValue({ sub: 7, role: 'Marketing', empresaId: 2 });
    queryMock.mockResolvedValue({ rowCount: 0, rows: [] });
    const response = await request(createApp()).put('/api/contenidos/9')
      .set('Authorization', 'Bearer valid-token').send({ titulo: 'Cambio' });
    expect(response.status).toBe(404);
    expect(queryMock.mock.calls[0][1]).toEqual([2, 9]);
  });

  test('Marketing can move an idea to a dated editorial draft', async () => {
    verifyMock.mockReturnValue({ sub: 7, role: 'Marketing', empresaId: 2 });
    queryMock.mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 9, titulo: 'Idea', estado: 'idea', fecha_planificada: null, campana_id: null }] })
      .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 9, titulo: 'Idea', estado: 'programado', fecha_planificada: '2026-12-20' }] });
    const response = await request(createApp()).put('/api/contenidos/9')
      .set('Authorization', 'Bearer valid-token')
      .send({ estado: 'programado', fechaPlanificada: '2026-12-20' });
    expect(response.status).toBe(200);
    expect(queryMock.mock.calls[1][1]).toEqual(['Idea', null, null, 'programado', '2026-12-20', null, 2, 9]);
  });

  test('sales records a call linked to its own opportunity', async () => {
    verifyMock.mockReturnValue({ sub: 3, role: 'Ventas', empresaId: 2 });
    queryMock.mockResolvedValue({ rowCount: 1, rows: [{ id: 11, tipo: 'llamada' }] });
    const response = await request(createApp()).post('/api/interacciones')
      .set('Authorization', 'Bearer valid-token')
      .send({ oportunidadId: 4, tipo: 'llamada', detalle: 'Seguimiento de propuesta' });
    expect(response.status).toBe(201);
    expect(queryMock.mock.calls[0][0]).toContain('o.empresa_id = $1');
    expect(queryMock.mock.calls[0][1]).toEqual([2, 4, null, 3, 'llamada', 'Seguimiento de propuesta']);
  });

  test('interactions reject missing targets and references outside the company', async () => {
    verifyMock.mockReturnValue({ sub: 3, role: 'Ventas', empresaId: 2 });
    const invalid = await request(createApp()).post('/api/interacciones')
      .set('Authorization', 'Bearer valid-token').send({ tipo: 'correo', detalle: 'Mensaje comercial' });
    expect(invalid.status).toBe(422);
    expect(queryMock).not.toHaveBeenCalled();
    queryMock.mockResolvedValue({ rowCount: 0, rows: [] });
    const foreign = await request(createApp()).post('/api/interacciones')
      .set('Authorization', 'Bearer valid-token').send({ clienteId: 99, tipo: 'correo', detalle: 'Mensaje comercial' });
    expect(foreign.status).toBe(404);
  });

  test('Gerencia can read interactions but cannot change them', async () => {
    verifyMock.mockReturnValue({ sub: 4, role: 'Gerencia', empresaId: 2 });
    queryMock.mockResolvedValue({ rowCount: 1, rows: [{ id: 11, tipo: 'llamada' }] });
    const list = await request(createApp()).get('/api/interacciones').set('Authorization', 'Bearer valid-token');
    const update = await request(createApp()).put('/api/interacciones/11').set('Authorization', 'Bearer valid-token')
      .send({ clienteId: 3, tipo: 'reunion', detalle: 'Presentación comercial' });
    expect(list.status).toBe(200);
    expect(queryMock.mock.calls[0][1]).toEqual([2]);
    expect(update.status).toBe(403);
    expect(queryMock).toHaveBeenCalledTimes(1);
  });

  test('only an administrator can list company users', async () => {
    verifyMock.mockReturnValue({ sub: 3, role: 'Ventas', empresaId: 2 });
    const denied = await request(createApp()).get('/api/usuarios').set('Authorization', 'Bearer valid-token');
    expect(denied.status).toBe(403);
    expect(queryMock).not.toHaveBeenCalled();
    verifyMock.mockReturnValue({ sub: 1, role: 'Administrador', empresaId: 2 });
    queryMock.mockResolvedValue({ rows: [{ id: 1, nombre: 'Admin', rol: 'Administrador' }] });
    const allowed = await request(createApp()).get('/api/usuarios').set('Authorization', 'Bearer valid-token');
    expect(allowed.status).toBe(200);
    expect(queryMock.mock.calls[0][1]).toEqual([2]);
  });

  test('administrator creates a user with hashed password in the same company', async () => {
    verifyMock.mockReturnValue({ sub: 1, role: 'Administrador', empresaId: 2 });
    queryMock.mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 9, nombre: 'Ana', email: 'ana@example.test', activo: true }] })
      .mockResolvedValueOnce({ rowCount: 1, rows: [] });
    const response = await request(createApp()).post('/api/usuarios').set('Authorization', 'Bearer valid-token')
      .send({ nombre: 'Ana', email: 'ANA@example.test', password: 'ClaveFuerte123!', rol: 'Ventas' });
    expect(response.status).toBe(201);
    expect(response.body.data).not.toHaveProperty('password_hash');
    expect(queryMock.mock.calls[0][1][0]).toBe(2);
    expect(queryMock.mock.calls[0][1][2]).toBe('ana@example.test');
    expect(queryMock.mock.calls[0][1][3]).toMatch(/^\$2/);
    expect(queryMock.mock.calls[1][1][1]).toBe('usuario_creado');
  });

  test('administrator cannot change own role or modify a user in another company', async () => {
    verifyMock.mockReturnValue({ sub: 1, role: 'Administrador', empresaId: 2 });
    const self = await request(createApp()).patch('/api/usuarios/1').set('Authorization', 'Bearer valid-token')
      .send({ rol: 'Ventas' });
    expect(self.status).toBe(409);
    expect(queryMock).not.toHaveBeenCalled();
    queryMock.mockResolvedValueOnce({ rowCount: 0, rows: [] });
    const foreign = await request(createApp()).patch('/api/usuarios/99').set('Authorization', 'Bearer valid-token')
      .send({ activo: false });
    expect(foreign.status).toBe(404);
    expect(queryMock.mock.calls[0][1]).toEqual([null, false, 99, 2]);
  });

  test('own profile update stays within company and is audited', async () => {
    verifyMock.mockReturnValue({ sub: 3, role: 'Ventas', empresaId: 2 });
    queryMock.mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 3, nombre: 'Ana', email: 'ana@example.test', empresa_id: 2 }] })
      .mockResolvedValueOnce({ rowCount: 1, rows: [] });
    const response = await request(createApp()).put('/api/usuarios/me').set('Authorization', 'Bearer valid-token')
      .send({ nombre: 'Ana', email: 'ANA@example.test' });
    expect(response.status).toBe(200);
    expect(queryMock.mock.calls[0][1]).toEqual(['Ana', 'ana@example.test', 3, 2]);
    expect(queryMock.mock.calls[1][1][1]).toBe('perfil_actualizado');
  });

  test('rejects a prospect campaign outside the company', async () => {
    verifyMock.mockReturnValue({ sub: 2, role: 'Ventas', empresaId: 1, name: 'Ventas Demo' });
    queryMock.mockResolvedValueOnce({ rowCount: 0, rows: [] })
      .mockResolvedValueOnce({ rowCount: 0, rows: [] });
    const response = await request(createApp()).post('/api/prospectos')
      .set('Authorization', 'Bearer valid-token')
      .send({ campanaId: 99, nombre: 'Prospecto', email: 'prospecto@example.test' });
    expect(response.status).toBe(422);
    expect(queryMock.mock.calls[1][0]).toContain('c.empresa_id = $1');
  });

  test('returns dashboard summary for an authorized role', async () => {
    verifyMock.mockReturnValue({ sub: 1, role: 'Gerencia', empresaId: 1, name: 'Gerencia Demo' });
    queryMock
      .mockResolvedValueOnce({ rows: [{ total: 2 }] })
      .mockResolvedValueOnce({ rows: [{ total: 5 }] })
      .mockResolvedValueOnce({ rows: [{ total: 3 }] })
      .mockResolvedValueOnce({ rows: [{ total: 4 }] })
      .mockResolvedValueOnce({ rows: [{ total: '125000' }] });
    const response = await request(createApp()).get('/api/dashboard/summary').set('Authorization', 'Bearer valid-token');
    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({ campaigns: 2, prospects: 5, clients: 3, opportunities: 4, pipelineValue: '125000' });
  });

  test('shows overdue follow-ups only for the current company and responsible sales user', async () => {
    verifyMock.mockReturnValue({ sub: 2, role: 'Ventas', empresaId: 7 });
    queryMock.mockResolvedValue({ rows: [{ id: 12, proximo_seguimiento: '2026-12-10' }] });
    const response = await request(createApp()).get('/api/dashboard/notifications')
      .set('Authorization', 'Bearer valid-token');
    expect(response.status).toBe(200);
    expect(response.body.data[0]).toMatchObject({ id: 12, module: 'crm', subView: 'actividades' });
    expect(queryMock.mock.calls[0][0]).toContain('o.empresa_id = $1');
    expect(queryMock.mock.calls[0][0]).toContain('o.responsable_id = $2');
    expect(queryMock.mock.calls[0][1]).toEqual([7, 2, 'Ventas']);
  });

  test('does not expose sales follow-up alerts to Marketing', async () => {
    verifyMock.mockReturnValue({ sub: 3, role: 'Marketing', empresaId: 7 });
    const response = await request(createApp()).get('/api/dashboard/notifications')
      .set('Authorization', 'Bearer valid-token');
    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([]);
    expect(queryMock).not.toHaveBeenCalled();
  });

  test('reads only automation executions for the authenticated company', async () => {
    verifyMock.mockReturnValue({ sub: 1, role: 'Gerencia', empresaId: 2, name: 'Gerencia' });
    queryMock.mockResolvedValue({ rows: [{ id: 7, flujo_codigo: 'WF-01', estado: 'completada' }] });
    const response = await request(createApp()).get('/api/automations/ejecuciones')
      .set('Authorization', 'Bearer valid-token');
    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(queryMock.mock.calls[0][1]).toEqual([2]);
  });

  test('rejects invalid customer consultation before touching the database', async () => {
    verifyMock.mockReturnValue({ sub: 2, role: 'Ventas', empresaId: 1 });
    const response = await request(createApp()).post('/api/cx/consultas')
      .set('Authorization', 'Bearer valid-token').send({ clienteId: 3, asunto: 'No', prioridad: 'Alta' });
    expect(response.status).toBe(422);
    expect(queryMock).not.toHaveBeenCalled();
  });

  test('does not attach a consultation to another company customer', async () => {
    verifyMock.mockReturnValue({ sub: 2, role: 'Ventas', empresaId: 1 });
    queryMock.mockResolvedValue({ rowCount: 0, rows: [] });
    const response = await request(createApp()).post('/api/cx/consultas')
      .set('Authorization', 'Bearer valid-token')
      .send({ clienteId: 99, asunto: 'Consulta de soporte', prioridad: 'Media' });
    expect(response.status).toBe(404);
    expect(queryMock.mock.calls[0][0]).toContain('c.empresa_id = $1');
    expect(queryMock.mock.calls[0][1][0]).toBe(1);
  });

  test('updates only consultations owned by the current company', async () => {
    verifyMock.mockReturnValue({ sub: 2, role: 'Ventas', empresaId: 2 });
    queryMock.mockResolvedValue({ rowCount: 1, rows: [{ id: 3, estado: 'Resuelta' }] });
    const response = await request(createApp()).patch('/api/cx/consultas/3')
      .set('Authorization', 'Bearer valid-token').send({ estado: 'Resuelta' });
    expect(response.status).toBe(200);
    expect(queryMock.mock.calls[0][1]).toEqual(['Resuelta', 3, 2]);
  });

  test('validates opinions and lets management read only its company records', async () => {
    verifyMock.mockReturnValue({ sub: 1, role: 'Gerencia', empresaId: 2 });
    const denied = await request(createApp()).post('/api/cx/opiniones')
      .set('Authorization', 'Bearer valid-token')
      .send({ clienteId: 3, puntuacion: 5, comentario: 'Muy buena atención' });
    expect(denied.status).toBe(403);
    queryMock.mockResolvedValue({ rows: [{ id: 3, puntuacion: 5 }] });
    const read = await request(createApp()).get('/api/cx/opiniones')
      .set('Authorization', 'Bearer valid-token');
    expect(read.status).toBe(200);
    expect(queryMock.mock.calls[0][1]).toEqual([2]);
  });

  test('filters the agent catalog by role', async () => {
    verifyMock.mockReturnValue({ sub: 1, role: 'Marketing', empresaId: 1, name: 'Marketing Demo' });
    const response = await request(createApp()).get('/api/agentes').set('Authorization', 'Bearer valid-token');
    expect(response.status).toBe(200);
    expect(response.body.data.map((agent) => agent.code)).toEqual(['AG-01', 'AG-02', 'AG-03', 'AG-06']);
  });

  test('blocks a role from an unauthorized agent', async () => {
    verifyMock.mockReturnValue({ sub: 2, role: 'Ventas', empresaId: 1, name: 'Ventas Demo' });
    const response = await request(createApp()).get('/api/agentes/AG-08').set('Authorization', 'Bearer valid-token');
    expect(response.status).toBe(403);
    expect(response.body.code).toBe('FORBIDDEN');
  });

  test('limits administrator agent history to its own company', async () => {
    verifyMock.mockReturnValue({ sub: 1, role: 'Administrador', empresaId: 2 });
    queryMock.mockResolvedValue({ rows: [{ id: 8, agente_codigo: 'AG-08', estado: 'borrador' }] });
    const response = await request(createApp()).get('/api/agentes/ejecuciones')
      .set('Authorization', 'Bearer valid-token');
    expect(response.status).toBe(200);
    expect(queryMock.mock.calls[0][0]).toContain('JOIN usuarios u ON u.id = e.usuario_id');
    expect(queryMock.mock.calls[0][0]).toContain('u.empresa_id = $1');
    expect(queryMock.mock.calls[0][1]).toEqual([2, 1, 'Administrador']);
  });

  test('allows an administrator to review an agent execution', async () => {
    verifyMock.mockReturnValue({ sub: 1, role: 'Administrador', empresaId: 1, name: 'Admin Demo' });
    queryMock.mockResolvedValue({ rowCount: 1, rows: [{ id: 8, agente_codigo: 'AG-08', estado: 'aprobada' }] });
    const response = await request(createApp()).patch('/api/agentes/ejecuciones/8').set('Authorization', 'Bearer valid-token').send({ estado: 'aprobada' });
    expect(response.status).toBe(200);
    expect(response.body.data.estado).toBe('aprobada');
    expect(queryMock.mock.calls[0][0]).toContain('u.empresa_id = $6');
    expect(queryMock.mock.calls[0][1]).toEqual(['aprobada', null, 8, 1, 'Administrador', 1]);
  });

  test('cannot review another company agent execution', async () => {
    verifyMock.mockReturnValue({ sub: 1, role: 'Administrador', empresaId: 2 });
    queryMock.mockResolvedValue({ rowCount: 0, rows: [] });
    const response = await request(createApp()).patch('/api/agentes/ejecuciones/8')
      .set('Authorization', 'Bearer valid-token').send({ estado: 'aprobada' });
    expect(response.status).toBe(404);
    expect(queryMock.mock.calls[0][1]).toEqual(['aprobada', null, 8, 1, 'Administrador', 2]);
  });

  test('executes an authorized agent and persists a human-review draft', async () => {
    verifyMock.mockReturnValue({ sub: 1, role: 'Marketing', empresaId: 1, name: 'Marketing Demo' });
    runAgentProviderMock.mockResolvedValue({ provider: 'ollama', model: 'llama3.2', tokens: 18, output: { agent: 'AG-01', summary: 'Prioridades de campaña', recommendations: ['Revisar el canal'], risks: [], draft: null } });
    queryMock.mockResolvedValue({ rowCount: 1, rows: [{ id: 15, agente_codigo: 'AG-01', estado: 'borrador', salida_json: { summary: 'Prioridades de campaña' } }] });

    const response = await request(createApp()).post('/api/agentes/AG-01/ejecutar').set('Authorization', 'Bearer valid-token').send({ input: 'Analiza el rendimiento de una campaña digital.' });

    expect(response.status).toBe(201);
    expect(response.body.data.estado).toBe('borrador');
    expect(runAgentProviderMock).toHaveBeenCalledWith(expect.objectContaining({ agent: expect.objectContaining({ code: 'AG-01' }), input: 'Analiza el rendimiento de una campaña digital.' }));
    expect(queryMock).toHaveBeenCalledWith(expect.stringContaining('INSERT INTO ejecuciones_agentes_ia'), expect.any(Array));
  });

  test('sends only opted-in, company-scoped aggregate metrics to an authorized agent', async () => {
    verifyMock.mockReturnValue({ sub: 2, role: 'Ventas', empresaId: 7 });
    queryMock.mockResolvedValueOnce({ rows: [{ oportunidades_total: 3, seguimientos_vencidos: 1, oportunidades_ganadas: 0 }] })
      .mockResolvedValueOnce({ rows: [{ ventas_confirmadas: 0 }] })
      .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 20, estado: 'borrador' }] });
    runAgentProviderMock.mockResolvedValue({ provider: 'ollama', model: 'llama3.2', tokens: 12,
      output: { summary: 'Revisar seguimiento' } });

    const response = await request(createApp()).post('/api/agentes/AG-04/ejecutar')
      .set('Authorization', 'Bearer valid-token')
      .send({ input: 'Revisa el seguimiento comercial.', includeBusinessContext: true });

    expect(response.status).toBe(201);
    expect(queryMock.mock.calls[0][1]).toEqual([7]);
    expect(queryMock.mock.calls[1][1]).toEqual([7]);
    const providerInput = runAgentProviderMock.mock.calls[0][0].input;
    expect(providerInput).toContain('seguimientos_vencidos');
    expect(providerInput).not.toMatch(/email|telefono|nombre|comentario/i);
    expect(queryMock.mock.calls[2][1][2]).toBe('Revisa el seguimiento comercial.');
    expect(JSON.parse(queryMock.mock.calls[2][1][3]).businessContextUsed).toBe(true);
  });

  test('does not query business metrics for a forbidden agent', async () => {
    verifyMock.mockReturnValue({ sub: 1, role: 'Administrador', empresaId: 7 });
    const response = await request(createApp()).post('/api/agentes/AG-04/ejecutar')
      .set('Authorization', 'Bearer valid-token')
      .send({ input: 'Revisa el seguimiento comercial.', includeBusinessContext: true });
    expect(response.status).toBe(403);
    expect(queryMock).not.toHaveBeenCalled();
    expect(runAgentProviderMock).not.toHaveBeenCalled();
  });

  test('allows the execution owner to approve its own draft', async () => {
    verifyMock.mockReturnValue({ sub: 2, role: 'Ventas', empresaId: 1, name: 'Ventas Demo' });
    queryMock.mockResolvedValue({ rowCount: 1, rows: [{ id: 16, agente_codigo: 'AG-04', estado: 'aprobada' }] });

    const response = await request(createApp()).patch('/api/agentes/ejecuciones/16').set('Authorization', 'Bearer valid-token').send({ estado: 'aprobada' });

    expect(response.status).toBe(200);
    expect(response.body.data.estado).toBe('aprobada');
    expect(queryMock.mock.calls[0][1]).toEqual(['aprobada', null, 16, 2, 'Ventas', 1]);
  });

  test('rejects an invalid human review payload', async () => {
    verifyMock.mockReturnValue({ sub: 2, role: 'Ventas', empresaId: 1, name: 'Ventas Demo' });
    const response = await request(createApp()).patch('/api/agentes/ejecuciones/16').set('Authorization', 'Bearer valid-token').send({ estado: 'publicada', salidaJson: 'not-an-object' });
    expect(response.status).toBe(422);
    expect(response.body.code).toBe('VALIDATION_ERROR');
    expect(queryMock).not.toHaveBeenCalled();
  });

  test('records privacy consent and audit entry', async () => {
    verifyMock.mockReturnValue({ sub: 2, role: 'Ventas', empresaId: 1, name: 'Ventas Demo' });
    queryMock
      .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 21, tipo: 'privacidad', aceptado: true, version: '1.0' }] })
      .mockResolvedValueOnce({ rowCount: 1, rows: [] });
    const response = await request(createApp()).post('/api/privacy/consentimientos').set('Authorization', 'Bearer valid-token').send({ tipo: 'privacidad', aceptado: true, version: '1.0' });
    expect(response.status).toBe(201);
    expect(response.body.data.tipo).toBe('privacidad');
    expect(queryMock).toHaveBeenCalledTimes(2);
  });

  test('registers an account deletion request without deleting data immediately', async () => {
    verifyMock.mockReturnValue({ sub: 2, role: 'Ventas', empresaId: 1, name: 'Ventas Demo' });
    queryMock
      .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 22, estado: 'pendiente' }] })
      .mockResolvedValueOnce({ rowCount: 1, rows: [] });
    const response = await request(createApp()).post('/api/privacy/solicitud-eliminacion').set('Authorization', 'Bearer valid-token').send({ motivo: 'Solicitud del titular' });
    expect(response.status).toBe(202);
    expect(response.body.data.estado).toBe('pendiente');
    expect(queryMock.mock.calls[0][0]).toContain('INSERT INTO solicitudes_eliminacion_cuenta');
  });

  test('allows sales to register a sale for its company', async () => {
    verifyMock.mockReturnValue({ sub: 2, role: 'Ventas', empresaId: 1, name: 'Ventas Demo' });
    queryMock.mockResolvedValue({ rowCount: 1, rows: [{ id: 12, oportunidad_id: 4, monto: '50000', moneda: 'CRC' }] });
    const response = await request(createApp()).post('/api/ventas').set('Authorization', 'Bearer valid-token').send({ oportunidadId: 4, monto: 50000, moneda: 'CRC' });
    expect(response.status).toBe(201);
    expect(response.body.data.moneda).toBe('CRC');
  });

  test('rejects a sale unless the opportunity is won and the client belongs to the company', async () => {
    verifyMock.mockReturnValue({ sub: 2, role: 'Ventas', empresaId: 1, name: 'Ventas Demo' });
    queryMock.mockResolvedValue({ rowCount: 0, rows: [] });
    const response = await request(createApp()).post('/api/ventas').set('Authorization', 'Bearer valid-token')
      .send({ oportunidadId: 4, clienteId: 99, monto: 50000, moneda: 'CRC' });
    expect(response.status).toBe(422);
    expect(queryMock.mock.calls[0][0]).toContain("e.nombre = 'Ganado'");
    expect(queryMock.mock.calls[0][0]).toContain('c.empresa_id = $1');
  });

  test('requires exchange data for USD sales', async () => {
    verifyMock.mockReturnValue({ sub: 2, role: 'Ventas', empresaId: 1, name: 'Ventas Demo' });
    const response = await request(createApp()).post('/api/ventas').set('Authorization', 'Bearer valid-token').send({ oportunidadId: 4, monto: 500, moneda: 'USD' });
    expect(response.status).toBe(422);
    expect(response.body.code).toBe('VALIDATION_ERROR');
    expect(queryMock).not.toHaveBeenCalled();
  });

  test('does not simulate BCCR when credentials are absent', async () => {
    verifyMock.mockReturnValue({ sub: 2, role: 'Ventas', empresaId: 1, name: 'Ventas Demo' });
    delete process.env.BCCR_EMAIL;
    delete process.env.BCCR_TOKEN;
    const response = await request(createApp()).get('/api/bccr/tipo-cambio?fecha=2026-12-08').set('Authorization', 'Bearer valid-token');
    expect(response.status).toBe(503);
    expect(response.body.code).toBe('BCCR_NOT_CONFIGURED');
  });

  test('does not simulate an agent when the AI provider is absent', async () => {
    verifyMock.mockReturnValue({ sub: 1, role: 'Marketing', empresaId: 1, name: 'Marketing Demo' });
    delete process.env.AI_PROVIDER_URL;
    const response = await request(createApp()).post('/api/agentes/AG-01/ejecutar').set('Authorization', 'Bearer valid-token').send({ input: 'Analiza el rendimiento de una campaña digital.' });
    expect(response.status).toBe(503);
    expect(response.body.code).toBe('AI_PROVIDER_NOT_CONFIGURED');
    expect(queryMock.mock.calls[0][0]).toContain("'error'");
    expect(queryMock.mock.calls[0][1]).toEqual(['AG-01', 1, expect.any(Number), 'Proveedor de IA no configurado']);
  });

  test('records a provider failure without persisting the input or raw error', async () => {
    verifyMock.mockReturnValue({ sub: 1, role: 'Marketing', empresaId: 1 });
    runAgentProviderMock.mockRejectedValue(new Error('Fallo externo con información privada'));
    queryMock.mockResolvedValue({ rowCount: 1, rows: [{ id: 31 }] });
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    const response = await request(createApp()).post('/api/agentes/AG-01/ejecutar')
      .set('Authorization', 'Bearer valid-token')
      .send({ input: 'Contexto comercial privado de prueba.' });
    expect(log).toHaveBeenCalledWith(expect.objectContaining({ message: 'Error del proveedor de IA' }));
    log.mockRestore();
    expect(response.status).toBe(500);
    expect(queryMock.mock.calls[0][0]).toContain("'Solicitud fallida; contenido no almacenado'");
    expect(queryMock.mock.calls[0][1]).toEqual(['AG-01', 1, expect.any(Number), 'Error del proveedor de IA']);
  });

  test('records an AI timeout with a safe message', async () => {
    verifyMock.mockReturnValue({ sub: 1, role: 'Marketing', empresaId: 1 });
    runAgentProviderMock.mockRejectedValue(new DOMException('upstream details', 'TimeoutError'));
    queryMock.mockResolvedValue({ rowCount: 1, rows: [{ id: 32 }] });
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const response = await request(createApp()).post('/api/agentes/AG-01/ejecutar')
        .set('Authorization', 'Bearer valid-token')
        .send({ input: 'Contexto comercial privado de prueba.' });
      expect(response.status).toBe(500);
      expect(queryMock.mock.calls[0][1]).toEqual(['AG-01', 1, expect.any(Number), 'Tiempo de espera agotado']);
      expect(queryMock.mock.calls[0][0]).toContain("'Solicitud fallida; contenido no almacenado'");
    } finally {
      log.mockRestore();
    }
  });
});
