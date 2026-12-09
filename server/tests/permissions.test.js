import request from 'supertest';
import { jest, describe, test, expect, beforeEach } from '@jest/globals';

process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';
process.env.JWT_SECRET = 'test-secret';

const queryMock = jest.fn();
const verifyMock = jest.fn();

jest.unstable_mockModule('../src/config/db.js', () => ({ query: queryMock }));
jest.unstable_mockModule('jsonwebtoken', () => ({ default: { verify: verifyMock, sign: jest.fn() } }));

const { createApp } = await import('../src/app.js');

describe('role authorization', () => {
  beforeEach(() => {
    queryMock.mockReset();
    verifyMock.mockReset();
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

  test('allows sales to advance an opportunity stage', async () => {
    verifyMock.mockReturnValue({ sub: 2, role: 'Ventas', empresaId: 1, name: 'Ventas Demo' });
    queryMock.mockResolvedValue({ rowCount: 1, rows: [{ id: 4, etapa_id: 2 }] });
    const response = await request(createApp()).patch('/api/oportunidades/4/etapa').set('Authorization', 'Bearer valid-token').send({ etapaId: 2 });
    expect(response.status).toBe(200);
    expect(response.body.data.etapa_id).toBe(2);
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

  test('allows an administrator to review an agent execution', async () => {
    verifyMock.mockReturnValue({ sub: 1, role: 'Administrador', empresaId: 1, name: 'Admin Demo' });
    queryMock.mockResolvedValue({ rowCount: 1, rows: [{ id: 8, agente_codigo: 'AG-08', estado: 'aprobada' }] });
    const response = await request(createApp()).patch('/api/agentes/ejecuciones/8').set('Authorization', 'Bearer valid-token').send({ estado: 'aprobada' });
    expect(response.status).toBe(200);
    expect(response.body.data.estado).toBe('aprobada');
  });

  test('allows sales to register a sale for its company', async () => {
    verifyMock.mockReturnValue({ sub: 2, role: 'Ventas', empresaId: 1, name: 'Ventas Demo' });
    queryMock.mockResolvedValue({ rowCount: 1, rows: [{ id: 12, oportunidad_id: 4, monto: '50000', moneda: 'CRC' }] });
    const response = await request(createApp()).post('/api/ventas').set('Authorization', 'Bearer valid-token').send({ oportunidadId: 4, monto: 50000, moneda: 'CRC' });
    expect(response.status).toBe(201);
    expect(response.body.data.moneda).toBe('CRC');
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
  });
});
