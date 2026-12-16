import express from 'express';
import request from 'supertest';
import { jest, describe, test, expect } from '@jest/globals';

process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';
process.env.JWT_SECRET = 'test-secret-for-credential-flow';

const queryMock = jest.fn();
jest.unstable_mockModule('../src/config/db.js', () => ({ query: queryMock }));
jest.unstable_mockModule('../src/services/audit.js', () => ({ recordAudit: jest.fn() }));
jest.unstable_mockModule('../src/middlewares/auth.js', () => ({
  authenticate: (req, _res, next) => { req.user = { sub: 1, empresaId: 1, role: 'Administrador' }; next(); },
  allowRoles: (...roles) => (req, res, next) => roles.includes(req.user.role)
    ? next() : res.status(403).json({ ok: false })
}));

const usersRouter = (await import('../src/routes/users.js')).default;
const authRouter = (await import('../src/routes/auth.js')).default;
const app = express();
app.use(express.json());
app.use('/api/usuarios', usersRouter);
app.use('/api/auth', authRouter);

describe('new user credentials', () => {
  test('a user created by an administrator can log in with the same password', async () => {
    let created;
    queryMock.mockImplementation(async (sql, params) => {
      if (sql.includes('INSERT INTO usuarios')) {
        created = { id: 2, nombre: params[1], email: params[2], password_hash: params[3], empresa_id: params[0], rol: params[4], activo: true };
        return { rowCount: 1, rows: [{ id: created.id, nombre: created.nombre, email: created.email, activo: true }] };
      }
      if (sql.includes('FROM usuarios u JOIN roles r')) {
        return { rowCount: 1, rows: [created] };
      }
      if (sql.includes('INSERT INTO sesiones_jwt')) return { rowCount: 1, rows: [] };
      throw new Error(`Unexpected query: ${sql}`);
    });

    const password = 'clave-prueba-segura-2026';
    const registration = await request(app).post('/api/usuarios').send({
      nombre: 'Usuario de prueba', email: 'VENTAS@EXAMPLE.TEST', password, rol: 'Ventas'
    });
    expect(registration.status).toBe(201);
    expect(created.email).toBe('ventas@example.test');
    expect(created.password_hash).not.toBe(password);

    const login = await request(app).post('/api/auth/login').send({
      email: '  ventas@example.test  ', password
    });
    expect(login.status).toBe(200);
    expect(login.body.user.role).toBe('Ventas');
    expect(login.body.token).toEqual(expect.any(String));

    const wrongPassword = await request(app).post('/api/auth/login').send({
      email: 'ventas@example.test', password: 'otra-clave-incorrecta'
    });
    expect(wrongPassword.status).toBe(401);
  });
});
