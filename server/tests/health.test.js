import request from 'supertest';
import { jest, describe, test, expect } from '@jest/globals';

process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';
process.env.JWT_SECRET = 'test-secret-only';

jest.unstable_mockModule('../src/config/db.js', () => ({
  query: jest.fn().mockResolvedValue({ rows: [{ '?column?': 1 }] }),
  getPool: jest.fn()
}));

const { createApp } = await import('../src/app.js');

describe('health endpoint', () => {
  test('reports the API and database status', async () => {
    const response = await request(createApp()).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ ok: true, service: 'vyralex-api', database: 'connected' });
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['x-frame-options']).toBe('DENY');
    expect(response.headers['content-security-policy']).toContain("frame-ancestors 'none'");
  });
});

