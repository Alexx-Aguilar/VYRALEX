import request from 'supertest';
import { jest, describe, test, expect, beforeEach, afterAll } from '@jest/globals';

process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';
process.env.JWT_SECRET = 'test-secret';

const queryMock = jest.fn();
const clientQueryMock = jest.fn();
const releaseMock = jest.fn();
const getPoolMock = jest.fn(() => ({ connect: async () => ({ query: clientQueryMock, release: releaseMock }) }));
jest.unstable_mockModule('../src/config/db.js', () => ({ query: queryMock, getPool: getPoolMock }));
const { createApp } = await import('../src/app.js');

describe('n8n automation endpoints', () => {
  beforeEach(() => {
    queryMock.mockReset();
    clientQueryMock.mockReset();
    releaseMock.mockReset();
    process.env.N8N_COMPANY_ID = '1';
    process.env.N8N_WEBHOOK_SECRET = 'local-secret-for-tests';
  });
  afterAll(() => {
    delete process.env.N8N_COMPANY_ID;
    delete process.env.N8N_WEBHOOK_SECRET;
  });

  test('does not expose report data without the configured secret', async () => {
    const response = await request(createApp()).get('/api/automations/wf03/resumen');
    expect(response.status).toBe(401);
    expect(queryMock).not.toHaveBeenCalled();
  });

  test('refuses to operate without a configured company', async () => {
    delete process.env.N8N_COMPANY_ID;
    const response = await request(createApp()).get('/api/automations/wf03/resumen')
      .set('x-vyralex-webhook-secret', 'local-secret-for-tests');
    expect(response.status).toBe(503);
  });

  test('returns only aggregate data scoped to the configured company', async () => {
    queryMock.mockResolvedValue({ rows: [{ campanas_activas: 2, prospectos: 8, oportunidades: 3, ventas: 1, ingresos_crc: '50000' }] });
    const response = await request(createApp()).get('/api/automations/wf03/resumen')
      .set('x-vyralex-webhook-secret', 'local-secret-for-tests');
    expect(response.status).toBe(200);
    expect(response.body.data.ventas).toBe(1);
    expect(queryMock.mock.calls[0][1]).toEqual([1]);
    expect(queryMock.mock.calls[0][0]).toContain('AS actividad_semana');
    expect(queryMock.mock.calls[0][0]).toContain('AS ya_enviado');
  });

  test('excludes follow-ups already notified today', async () => {
    queryMock.mockResolvedValue({ rows: [{ id: 5, responsable_email: 'ventas@example.test' }] });
    const response = await request(createApp()).get('/api/automations/wf02/pendientes')
      .set('x-vyralex-webhook-secret', 'local-secret-for-tests');
    expect(response.status).toBe(200);
    expect(queryMock.mock.calls[0][0]).toContain("x.estado = 'completada'");
    expect(queryMock.mock.calls[0][1]).toEqual([1]);
  });

  test('records a follow-up result only for an opportunity in its company', async () => {
    queryMock.mockResolvedValueOnce({ rowCount: 0, rows: [] });
    const missing = await request(createApp()).post('/api/automations/wf02/resultado')
      .set('x-vyralex-webhook-secret', 'local-secret-for-tests')
      .send({ oportunidadId: 99, estado: 'completada' });
    expect(missing.status).toBe(409);
    expect(queryMock.mock.calls[0][1]).toEqual([1, 99, 'completada']);
  });

  test('records one weekly report result per company and week', async () => {
    queryMock.mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 7, estado: 'completada' }] })
      .mockResolvedValueOnce({ rowCount: 0, rows: [] });
    const first = await request(createApp()).post('/api/automations/wf03/resultado')
      .set('x-vyralex-webhook-secret', 'local-secret-for-tests')
      .send({ estado: 'completada' });
    const duplicate = await request(createApp()).post('/api/automations/wf03/resultado')
      .set('x-vyralex-webhook-secret', 'local-secret-for-tests')
      .send({ estado: 'completada' });
    expect(first.status).toBe(200);
    expect(duplicate.status).toBe(409);
    expect(queryMock.mock.calls[0][0]).toContain("date_trunc('week', CURRENT_DATE)");
    expect(queryMock.mock.calls[0][1]).toEqual([1, 'completada']);
  });

  test('validates leads before a database transaction', async () => {
    const response = await request(createApp()).post('/api/automations/wf01/prospecto')
      .set('x-vyralex-webhook-secret', 'local-secret-for-tests')
      .send({ claveExterna: 'submission-1', campanaId: 1, nombre: 'Cliente' });
    expect(response.status).toBe(422);
    expect(getPoolMock).not.toHaveBeenCalled();
  });

  test('creates a prospect once and records its execution', async () => {
    clientQueryMock.mockResolvedValueOnce({}).mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 4 }] })
      .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 7 }] })
      .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 12 }] })
      .mockResolvedValueOnce({}).mockResolvedValueOnce({});
    const response = await request(createApp()).post('/api/automations/wf01/prospecto')
      .set('x-vyralex-webhook-secret', 'local-secret-for-tests')
      .send({ claveExterna: 'submission-1', campanaId: 4, nombre: 'Cliente Real', email: 'cliente@example.test' });
    expect(response.status).toBe(201);
    expect(response.body.data.id).toBe(12);
    expect(clientQueryMock.mock.calls[1][1]).toEqual([1, 4]);
    expect(clientQueryMock.mock.calls[3][1][0]).toBe(1);
    expect(releaseMock).toHaveBeenCalled();
  });

  test('updates one existing prospect on a duplicate contact without creating another', async () => {
    clientQueryMock.mockResolvedValueOnce({}).mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 4 }] })
      .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 7 }] })
      .mockResolvedValueOnce({ rowCount: 0, rows: [] })
      .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 12 }] })
      .mockResolvedValueOnce({ rowCount: 1, rows: [] })
      .mockResolvedValueOnce({ rowCount: 1, rows: [] })
      .mockResolvedValueOnce({});
    const response = await request(createApp()).post('/api/automations/wf01/prospecto')
      .set('x-vyralex-webhook-secret', 'local-secret-for-tests')
      .send({ claveExterna: 'submission-2', campanaId: 4, nombre: 'Nombre actualizado', email: 'CLIENTE@example.test' });
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ duplicate: true, data: { id: 12 } });
    expect(clientQueryMock.mock.calls[4][1]).toEqual([1, 'cliente@example.test', null]);
    expect(clientQueryMock.mock.calls[5][1]).toEqual(['Nombre actualizado', 4, 'cliente@example.test', null, 1, 12]);
    expect(clientQueryMock.mock.calls[6][1]).toEqual(['duplicada', 12, 7]);
  });

  test('does not merge two different prospects matched by email and phone', async () => {
    clientQueryMock.mockResolvedValueOnce({}).mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 4 }] })
      .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 7 }] })
      .mockResolvedValueOnce({ rowCount: 0, rows: [] })
      .mockResolvedValueOnce({ rowCount: 2, rows: [{ id: 12 }, { id: 13 }] })
      .mockResolvedValueOnce({});
    const response = await request(createApp()).post('/api/automations/wf01/prospecto')
      .set('x-vyralex-webhook-secret', 'local-secret-for-tests')
      .send({ claveExterna: 'submission-3', campanaId: 4, nombre: 'Contacto', email: 'cliente@example.test', telefono: '88888888' });
    expect(response.status).toBe(409);
    expect(response.body.code).toBe('AMBIGUOUS_CONTACT');
    expect(clientQueryMock.mock.calls.some(([sql]) => sql.includes('UPDATE prospectos'))).toBe(false);
  });
});
