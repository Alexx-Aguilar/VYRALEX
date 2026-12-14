import express from 'express';
import request from 'supertest';
import { jest, describe, test, expect, beforeEach } from '@jest/globals';

process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';
process.env.JWT_SECRET = 'test-secret';

const queryMock = jest.fn();
const verifyMock = jest.fn();
jest.unstable_mockModule('../src/config/db.js', () => ({ query: queryMock }));
jest.unstable_mockModule('jsonwebtoken', () => ({ default: { verify: verifyMock } }));
const { authenticate, allowRoles } = await import('../src/middlewares/auth.js');

function app() {
  const instance = express();
  instance.get('/private', authenticate, allowRoles('Administrador'), (req, res) => res.json(req.user));
  return instance;
}

describe('database-backed session authorization', () => {
  beforeEach(() => { queryMock.mockReset(); verifyMock.mockReset(); });

  test('rejects tokens without a registered session identifier', async () => {
    verifyMock.mockReturnValue({ sub: 1, role: 'Administrador' });
    const response = await request(app()).get('/private').set('Authorization', 'Bearer token');
    expect(response.status).toBe(401);
    expect(queryMock).not.toHaveBeenCalled();
  });

  test('rejects revoked or inactive sessions', async () => {
    verifyMock.mockReturnValue({ sub: 1, jti: 'session-id' });
    queryMock.mockResolvedValue({ rowCount: 0, rows: [] });
    const response = await request(app()).get('/private').set('Authorization', 'Bearer token');
    expect(response.status).toBe(401);
    expect(response.body.code).toBe('SESSION_REVOKED');
  });

  test('uses the current database role and company, not JWT claims', async () => {
    verifyMock.mockReturnValue({ sub: 1, jti: 'session-id', role: 'Administrador', empresaId: 99 });
    queryMock.mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 1, nombre: 'Usuario', rol: 'Ventas', empresa_id: 2 }] });
    const denied = await request(app()).get('/private').set('Authorization', 'Bearer token');
    expect(denied.status).toBe(403);
    queryMock.mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 1, nombre: 'Usuario', rol: 'Administrador', empresa_id: 2 }] });
    const allowed = await request(app()).get('/private').set('Authorization', 'Bearer token');
    expect(allowed.status).toBe(200);
    expect(allowed.body.empresaId).toBe(2);
    expect(queryMock.mock.calls[1][1]).toEqual(['session-id', 1]);
  });
});
