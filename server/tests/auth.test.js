import request from 'supertest';
import { jest, describe, test, expect, beforeEach } from '@jest/globals';

process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';
process.env.JWT_SECRET = 'test-secret';

const queryMock = jest.fn();
const compareMock = jest.fn();
const signMock = jest.fn();
const decodeMock = jest.fn();
const verifyMock = jest.fn();

jest.unstable_mockModule('../src/config/db.js', () => ({ query: queryMock, getPool: jest.fn() }));
jest.unstable_mockModule('bcryptjs', () => ({ default: { compare: compareMock } }));
jest.unstable_mockModule('jsonwebtoken', () => ({ default: { sign: signMock, decode: decodeMock, verify: verifyMock } }));

const { createApp } = await import('../src/app.js');

describe('authentication endpoint', () => {
  beforeEach(() => {
    queryMock.mockReset();
    compareMock.mockReset();
    signMock.mockReset();
    decodeMock.mockReset();
    verifyMock.mockReset();
  });

  test('rejects an invalid request body', async () => {
    const response = await request(createApp()).post('/api/auth/login').send({ email: 'not-an-email', password: 'short' });
    expect(response.status).toBe(422);
    expect(response.body.code).toBe('VALIDATION_ERROR');
  });

  test('validates password reset request and confirmation payloads', async () => {
    const requestResponse = await request(createApp()).post('/api/auth/password-reset/request').send({ email: 'invalid' });
    const confirmResponse = await request(createApp()).post('/api/auth/password-reset/confirm').send({ token: 'short', password: 'short' });
    expect(requestResponse.status).toBe(422);
    expect(confirmResponse.status).toBe(422);
    expect(queryMock).not.toHaveBeenCalled();
  });

  test('returns a JWT for valid credentials', async () => {
    queryMock
      .mockResolvedValueOnce({ rows: [{ id: 1, nombre: 'Demo', email: 'demo@example.com', password_hash: 'hash', empresa_id: 1, rol: 'Administrador' }] })
      .mockResolvedValueOnce({ rowCount: 1, rows: [] })
      .mockResolvedValueOnce({ rowCount: 1, rows: [] });
    compareMock.mockResolvedValue(true);
    signMock.mockReturnValue('test-token');
    decodeMock.mockReturnValue({ exp: 1893456000 });

    const response = await request(createApp()).post('/api/auth/login').send({ email: 'demo@example.com', password: 'password' });

    expect(response.status).toBe(200);
    expect(response.body.token).toBe('test-token');
    expect(response.body.user.role).toBe('Administrador');
    expect(signMock).toHaveBeenCalled();
  });

  test('rejects incorrect credentials', async () => {
    queryMock.mockResolvedValue({ rows: [{ id: 1, password_hash: 'hash', empresa_id: 1, rol: 'Administrador' }] });
    compareMock.mockResolvedValue(false);

    const response = await request(createApp()).post('/api/auth/login').send({ email: 'demo@example.com', password: 'wrongpass' });

    expect(response.status).toBe(401);
    expect(response.body.code).toBe('INVALID_CREDENTIALS');
  });

  test('revokes an authenticated session on logout', async () => {
    verifyMock.mockReturnValue({ sub: 1, role: 'Administrador', empresaId: 1, name: 'Demo', jti: '11111111-1111-1111-1111-111111111111' });
    queryMock
      .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 1, nombre: 'Demo', empresa_id: 1, rol: 'Administrador' }] })
      .mockResolvedValueOnce({ rowCount: 1, rows: [] })
      .mockResolvedValueOnce({ rowCount: 1, rows: [] });

    const response = await request(createApp()).post('/api/auth/logout').set('Authorization', 'Bearer valid-token');

    expect(response.status).toBe(204);
    expect(queryMock).toHaveBeenCalledWith(expect.stringContaining('UPDATE sesiones_jwt'), ['11111111-1111-1111-1111-111111111111', 1]);
  });
});
